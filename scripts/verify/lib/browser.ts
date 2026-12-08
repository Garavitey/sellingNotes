// Playwright helpers for UI checks. Uses the pre-installed Chromium locally; CI installs it with
// `npx playwright install --with-deps chromium`.
import { type Browser, type BrowserContextOptions, chromium, devices, type Page } from "playwright";
import type { Verifier } from "./harness";

export const IPHONE_13 = devices["iPhone 13"];
export const DESKTOP: BrowserContextOptions = { viewport: { width: 1440, height: 900 } };

let browser: Browser | undefined;

export async function launchBrowser(v: Verifier): Promise<Browser> {
  if (!browser) {
    browser = await chromium.launch();
    v.onCleanup(async () => {
      await browser?.close();
      browser = undefined;
    });
  }
  return browser;
}

export interface ConsoleProblem {
  kind: "console.error" | "pageerror";
  text: string;
  url: string;
}

export interface OpenedPage {
  page: Page;
  /** Console errors and uncaught exceptions, minus the ones `allow` excused. */
  problems: ConsoleProblem[];
  /** The excused ones, for the report. */
  excused: ConsoleProblem[];
  close(): Promise<void>;
}

/**
 * Opens a page in a fresh context and records console errors and uncaught exceptions.
 * `allow` can excuse specific problems (e.g. 404 prefetches of routes later steps build).
 */
export async function openPage(
  v: Verifier,
  url: string,
  options: BrowserContextOptions & { allow?: (p: ConsoleProblem) => boolean } = {},
): Promise<OpenedPage> {
  const { allow, ...contextOptions } = options;
  const b = await launchBrowser(v);
  const context = await b.newContext({ ...DESKTOP, ...contextOptions });
  const page = await context.newPage();
  const problems: ConsoleProblem[] = [];
  const excused: ConsoleProblem[] = [];
  const record = (p: ConsoleProblem) => (allow?.(p) ? excused : problems).push(p);
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      record({ kind: "console.error", text: msg.text(), url: msg.location().url });
    }
  });
  page.on("pageerror", (err) => record({ kind: "pageerror", text: err.message, url: page.url() }));
  const res = await page.goto(url, { waitUntil: "networkidle" });
  if (!res) throw new Error(`No response for ${url}`);
  if (res.status() !== 200) throw new Error(`${url} returned ${res.status()}`);
  return { page, problems, excused, close: () => context.close() };
}

/** Horizontal overflow: the document is wider than the viewport. Names the widest culprits. */
export async function horizontalOverflow(page: Page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const viewport = doc.clientWidth;
    const width = doc.scrollWidth;
    const culprits: string[] = [];
    if (width > viewport) {
      for (const el of Array.from(document.body.querySelectorAll<HTMLElement>("*"))) {
        const rect = el.getBoundingClientRect();
        if (rect.right > viewport + 1 && rect.width > 0) {
          culprits.push(
            `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}.${String(el.className).split(" ").slice(0, 3).join(".")} (right ${Math.round(rect.right)}px)`,
          );
          if (culprits.length >= 3) break;
        }
      }
    }
    return { viewport, width, culprits };
  });
}

// ---------- Colour maths for contrast checks ----------

export type Rgba = [number, number, number, number];

/**
 * Converts CSS colours in any syntax the browser understands (rgb, oklab, oklch, color(), ...)
 * to sRGB [r, g, b, a] (r,g,b 0..255, a 0..1), by painting them on a canvas.
 */
export function toRgba(page: Page, colors: string[]): Promise<Rgba[]> {
  return page.evaluate((list) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    return list.map((color) => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = "rgba(0, 0, 0, 0)";
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
      return [r!, g!, b!, a! / 255] as [number, number, number, number];
    });
  }, colors);
}

/** Composites `top` (which may be translucent) over an opaque `bottom`. */
export function over(top: Rgba, bottom: Rgba): Rgba {
  const [r, g, b, a] = top;
  const [br, bg, bb] = bottom;
  return [r * a + br * (1 - a), g * a + bg * (1 - a), b * a + bb * (1 - a), 1];
}

function luminance([r, g, b]: Rgba) {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** WCAG contrast ratio between two opaque colours, 1..21. */
export function contrast(a: Rgba, b: Rgba) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}
