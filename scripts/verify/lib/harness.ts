// The verify harness: a step declares its acceptance criteria up front, then proves each one
// with `v.check(id, fn)`. Any criterion that was declared but never checked is a FAIL, so a
// step can't pass by skipping work. Results go to the terminal and to verify-artifacts/<step>.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { REPO_ROOT } from "./paths";
import { readPlan } from "./plan";
import { killAll } from "./proc";

export type Status = "PASS" | "FAIL";

export interface Criterion {
  id: string;
  title: string;
}

export interface Result extends Criterion {
  status: Status;
  detail: string;
  ms: number;
}

/** Thrown by `fail()`: an expected check failure, reported without a stack trace. */
export class CheckFailure extends Error {}

export function fail(message: string): never {
  throw new CheckFailure(message);
}

export function assert(condition: unknown, message: string): asserts condition {
  if (!condition) fail(message);
}

export function assertEqual<T>(actual: T, expected: T, what: string) {
  if (actual !== expected) {
    fail(`${what}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

export interface StepDefinition {
  /** `step2`, `step4a`, ... Matches the PLAN.md heading "Step 2", "Step 4a". */
  id: string;
  title: string;
  /** False for steps whose verify checks haven't been written yet. */
  implemented: boolean;
  criteria: Criterion[];
  run(v: Verifier): Promise<void>;
}

export function defineStep(step: StepDefinition): StepDefinition {
  return step;
}

export class Verifier {
  readonly results = new Map<string, Result>();
  readonly artifactsDir: string;
  /** Extra lines for the report, e.g. documented exceptions. */
  readonly notes: string[] = [];
  private readonly cleanups: (() => Promise<void> | void)[] = [];

  constructor(readonly step: StepDefinition) {
    this.artifactsDir = path.join(REPO_ROOT, "verify-artifacts", step.id);
    rmSync(this.artifactsDir, { recursive: true, force: true });
    mkdirSync(this.artifactsDir, { recursive: true });
  }

  artifact(name: string) {
    return path.join(this.artifactsDir, name);
  }

  /** Runs once the step ends, pass or fail (in reverse order of registration). */
  onCleanup(fn: () => Promise<void> | void) {
    this.cleanups.push(fn);
  }

  note(line: string) {
    this.notes.push(line);
  }

  /** Proves criterion `id`. A thrown error marks it FAIL with the error's message. */
  async check(id: string, fn: () => Promise<string | void> | string | void): Promise<boolean> {
    const criterion = this.step.criteria.find((c) => c.id === id);
    if (!criterion) throw new Error(`${id} is not declared in ${this.step.id}'s criteria`);
    if (this.results.has(id)) throw new Error(`${id} is checked twice`);

    const started = Date.now();
    process.stdout.write(`  ${id.padEnd(8)} ${criterion.title} ... `);
    let result: Result;
    try {
      const detail = (await fn()) ?? "";
      result = { ...criterion, status: "PASS", detail, ms: Date.now() - started };
    } catch (err) {
      const detail =
        err instanceof CheckFailure
          ? err.message
          : err instanceof Error
            ? `${err.name}: ${err.message}`
            : String(err);
      result = { ...criterion, status: "FAIL", detail, ms: Date.now() - started };
    }
    this.results.set(id, result);
    console.log(result.status === "PASS" ? "PASS" : `FAIL\n           ${indent(result.detail)}`);
    return result.status === "PASS";
  }

  /** Marks every criterion that has no result yet as FAIL with `reason`. */
  failRemaining(reason: string) {
    for (const c of this.step.criteria) {
      if (!this.results.has(c.id)) {
        this.results.set(c.id, { ...c, status: "FAIL", detail: reason, ms: 0 });
      }
    }
  }

  async cleanup() {
    for (const fn of this.cleanups.reverse()) {
      try {
        await fn();
      } catch (err) {
        console.error(`cleanup failed: ${String(err)}`);
      }
    }
    this.cleanups.length = 0;
  }

  ordered(): Result[] {
    return this.step.criteria.map((c) => this.results.get(c.id)!);
  }

  get passed() {
    return this.ordered().every((r) => r.status === "PASS");
  }
}

function indent(text: string) {
  return text.split("\n").join("\n           ");
}

/** The criterion every step gets for free: PLAN.md and the verify script list the same IDs. */
const PLAN_SYNC: Criterion = {
  id: "PLAN",
  title: "PLAN.md lists exactly the criteria this script checks",
};

function checkPlanSync(step: StepDefinition) {
  const planned = readPlan().find((p) => p.id === step.id);
  if (!planned) fail(`PLAN.md has no "Step ${step.id.slice(4)}" heading`);
  const scripted = step.criteria.map((c) => c.id);
  const missing = planned.criteria.filter((id) => !scripted.includes(id));
  const extra = scripted.filter((id) => !planned.criteria.includes(id));
  const problems = [
    missing.length > 0 && `in PLAN.md but not checked: ${missing.join(", ")}`,
    extra.length > 0 && `checked but not in PLAN.md: ${extra.join(", ")}`,
  ].filter(Boolean);
  if (problems.length > 0) fail(problems.join("; "));
  return `${scripted.length} criteria match PLAN.md`;
}

/** Only the PLAN row, for steps whose checks are still a stub. */
export function planSyncOnly(step: StepDefinition): { ok: boolean; detail: string } {
  try {
    return { ok: true, detail: checkPlanSync(step) };
  } catch (err) {
    return { ok: false, detail: err instanceof Error ? err.message : String(err) };
  }
}

/** Runs one step: setup, checks, cleanup, table, report. Returns whether it passed. */
export async function runStep(definition: StepDefinition): Promise<boolean> {
  const step = { ...definition, criteria: [PLAN_SYNC, ...definition.criteria] };
  console.log(`\n=== verify:${step.id}: ${step.title} ===`);
  const v = new Verifier(step);
  const started = Date.now();
  try {
    await v.check(PLAN_SYNC.id, () => checkPlanSync(definition));
    await step.run(v);
    v.failRemaining("Not checked: the step's run() never reached this criterion");
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.log(`\n  setup error: ${message}`);
    v.failRemaining(`Not run: setup failed: ${firstLine(message)}`);
    v.note(`Setup error:\n\n\`\`\`\n${message}\n\`\`\``);
  } finally {
    await v.cleanup();
    await killAll();
  }

  const results = v.ordered();
  printTable(step, results);
  writeReport(v, results, Date.now() - started);
  const ok = v.passed;
  console.log(
    `\nverify:${step.id} ${ok ? "PASSED" : "FAILED"}. Report: ${path.relative(REPO_ROOT, v.artifact("report.md"))}`,
  );
  return ok;
}

function firstLine(text: string) {
  return text.split("\n")[0] ?? "";
}

function printTable(step: StepDefinition, results: Result[]) {
  const idWidth = Math.max(8, ...results.map((r) => r.id.length));
  const titleWidth = Math.min(78, Math.max(9, ...results.map((r) => r.title.length)));
  const line = `+-${"-".repeat(idWidth)}-+-${"-".repeat(6)}-+-${"-".repeat(titleWidth)}-+`;
  console.log(`\n${step.id} results`);
  console.log(line);
  console.log(`| ${"ID".padEnd(idWidth)} | ${"Result"} | ${"Criterion".padEnd(titleWidth)} |`);
  console.log(line);
  for (const r of results) {
    const title = r.title.length > titleWidth ? r.title.slice(0, titleWidth - 1) + "…" : r.title;
    console.log(
      `| ${r.id.padEnd(idWidth)} | ${r.status.padEnd(6)} | ${title.padEnd(titleWidth)} |`,
    );
  }
  console.log(line);
  const failed = results.filter((r) => r.status === "FAIL").length;
  console.log(`${results.length - failed} passed, ${failed} failed`);
}

function mdCell(text: string) {
  return text.replace(/\|/g, "\\|").replace(/\n/g, "<br>");
}

function writeReport(v: Verifier, results: Result[], ms: number) {
  const failed = results.filter((r) => r.status === "FAIL");
  const lines = [
    `# verify:${v.step.id}: ${v.step.title}`,
    "",
    `**${failed.length === 0 ? "PASS" : "FAIL"}**: ${results.length - failed.length}/${results.length} criteria passed in ${(ms / 1000).toFixed(1)}s.`,
    "",
    `Run at ${new Date().toISOString()} on commit \`${gitHead()}\`.`,
    "",
    "| ID | Result | Criterion | Evidence |",
    "| --- | --- | --- | --- |",
    ...results.map(
      (r) => `| ${r.id} | ${r.status} | ${mdCell(r.title)} | ${mdCell(r.detail || "-")} |`,
    ),
  ];
  if (v.notes.length > 0) lines.push("", "## Notes", "", ...v.notes.map((n) => `- ${n}`));
  writeFileSync(v.artifact("report.md"), lines.join("\n") + "\n");
}

function gitHead() {
  try {
    const head = readFileSync(path.join(REPO_ROOT, ".git/HEAD"), "utf8").trim();
    if (!head.startsWith("ref: ")) return head.slice(0, 12);
    const ref = head.slice(5);
    try {
      return `${readFileSync(path.join(REPO_ROOT, ".git", ref), "utf8")
        .trim()
        .slice(0, 12)} (${ref.replace("refs/heads/", "")})`;
    } catch {
      return ref;
    }
  } catch {
    return "unknown";
  }
}
