// Child processes for the verify runner: run a command to completion, or start a long-lived
// server that is always killed (with its whole process group) when the run ends.
import { type ChildProcess, spawn } from "node:child_process";
import { createWriteStream, mkdirSync } from "node:fs";
import net from "node:net";
import path from "node:path";

export interface RunOptions {
  cwd: string;
  env?: NodeJS.ProcessEnv;
  /** Append stdout and stderr to this file. */
  logFile?: string;
  timeoutMs?: number;
}

export interface RunResult {
  code: number | null;
  output: string;
}

const children = new Set<ChildProcess>();

/** Kills a child and everything it started (it runs in its own process group). */
async function killTree(child: ChildProcess, graceMs = 5000): Promise<void> {
  if (child.exitCode !== null || child.signalCode !== null || child.pid === undefined) return;
  const exited = new Promise<void>((resolve) => child.once("exit", () => resolve()));
  const signal = (sig: NodeJS.Signals) => {
    try {
      process.kill(-child.pid!, sig);
    } catch {
      // Already gone.
    }
  };
  signal("SIGTERM");
  const timer = setTimeout(() => signal("SIGKILL"), graceMs);
  await exited;
  clearTimeout(timer);
  // Grandchildren can outlive the leader (e.g. next start's worker): sweep the group once more.
  signal("SIGKILL");
}

/** Kills every process this runner started. Safe to call more than once. */
export async function killAll(): Promise<void> {
  await Promise.all([...children].map((child) => killTree(child)));
  children.clear();
}

let handlersInstalled = false;
/** Makes Ctrl+C, SIGTERM and crashes still clean up the servers. */
export function installCleanupHandlers() {
  if (handlersInstalled) return;
  handlersInstalled = true;
  for (const sig of ["SIGINT", "SIGTERM", "SIGHUP"] as const) {
    process.once(sig, () => {
      void killAll().finally(() => process.exit(130));
    });
  }
  process.once("exit", () => {
    // Last resort, synchronous: no awaiting in an exit handler.
    for (const child of children) {
      try {
        if (child.pid) process.kill(-child.pid, "SIGKILL");
      } catch {
        // Already gone.
      }
    }
  });
}

function logStream(logFile: string | undefined) {
  if (!logFile) return undefined;
  mkdirSync(path.dirname(logFile), { recursive: true });
  return createWriteStream(logFile, { flags: "a" });
}

function startChild(command: string, args: string[], options: RunOptions) {
  const child = spawn(command, args, {
    cwd: options.cwd,
    env: options.env ?? process.env,
    stdio: ["ignore", "pipe", "pipe"],
    detached: true, // own process group, so killTree reaches grandchildren
  });
  children.add(child);
  child.once("exit", () => children.delete(child));
  const log = logStream(options.logFile);
  log?.write(`\n$ ${command} ${args.join(" ")}  (cwd: ${options.cwd})\n`);
  let output = "";
  const onData = (chunk: Buffer) => {
    const text = chunk.toString();
    output += text;
    if (output.length > 200_000) output = output.slice(-100_000);
    log?.write(text);
  };
  child.stdout!.on("data", onData);
  child.stderr!.on("data", onData);
  return { child, getOutput: () => output, log };
}

/** Runs a command to completion. Never throws for a non-zero exit: check `code`. */
export async function run(
  command: string,
  args: string[],
  options: RunOptions,
): Promise<RunResult> {
  const { child, getOutput, log } = startChild(command, args, options);
  const timeoutMs = options.timeoutMs ?? 10 * 60_000;
  const timer = setTimeout(() => void killTree(child, 1000), timeoutMs);
  const code = await new Promise<number | null>((resolve) => {
    child.once("error", () => resolve(-1));
    child.once("exit", (c) => resolve(c));
  });
  clearTimeout(timer);
  log?.end();
  return { code, output: getOutput() };
}

/** Like `run`, but throws with the tail of the output on a non-zero exit. */
export async function runOrThrow(command: string, args: string[], options: RunOptions) {
  const result = await run(command, args, options);
  if (result.code !== 0) {
    throw new Error(
      `\`${command} ${args.join(" ")}\` exited with ${result.code}:\n${tail(result.output)}`,
    );
  }
  return result;
}

export function tail(text: string, lines = 25) {
  return text.trimEnd().split("\n").slice(-lines).join("\n");
}

export interface Server {
  url: string;
  port: number;
  output: () => string;
  stop: () => Promise<void>;
}

/** Starts a server and waits until `readyPath` answers (any status below 500). */
export async function startServer(
  command: string,
  args: string[],
  options: RunOptions & { port: number; readyPath: string; name: string },
): Promise<Server> {
  const { child, getOutput } = startChild(command, args, options);
  const url = `http://127.0.0.1:${options.port}`;
  const deadline = Date.now() + (options.timeoutMs ?? 60_000);
  let exited = false;
  child.once("exit", () => (exited = true));

  while (Date.now() < deadline) {
    if (exited) {
      throw new Error(`${options.name} exited before it was ready:\n${tail(getOutput())}`);
    }
    try {
      const res = await fetch(url + options.readyPath, { signal: AbortSignal.timeout(2000) });
      if (res.status < 500) {
        await res.body?.cancel();
        return { url, port: options.port, output: getOutput, stop: () => killTree(child) };
      }
    } catch {
      // Not listening yet.
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  await killTree(child);
  throw new Error(`${options.name} did not become ready in time:\n${tail(getOutput())}`);
}

/** A free TCP port on localhost, chosen by the OS. */
export function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      server.close(() => resolve(port));
    });
  });
}
