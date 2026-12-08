// verify:step3: design system and layout, checked in Chromium against `next start`.
import { existsSync, statSync } from "node:fs";
import type { JSHandle, Page } from "playwright";
import { ProductListResponse, StoreSettingsResponse } from "@sellingnotes/shared";
import { formatPrice } from "../../apps/web/lib/format";
import {
  buildApi,
  buildWeb,
  expectTestsPass,
  openSqlite,
  prepareVerifyDb,
  startApi,
  startWeb,
} from "./lib/apps";
import {
  type ConsoleProblem,
  contrast,
  DESKTOP,
  horizontalOverflow,
  IPHONE_13,
  openPage,
  over,
  toRgba,
} from "./lib/browser";
import { assert, assertEqual, defineStep, fail } from "./lib/harness";
import { WEB_DIR } from "./lib/paths";
import { freePort } from "./lib/proc";

const criteria = [
  { id: "S3-01", title: "/ returns 200 and shows the store and products the API serves, in order" },
  { id: "S3-02", title: "/styleguide returns 200 and shows every named component, light and dark" },
  { id: "S3-03", title: "No console errors or uncaught exceptions on / and /styleguide" },
  { id: "S3-04", title: "No horizontal overflow on iPhone 13 (/, /styleguide; light and dark)" },
  {
    id: "S3-05",
    title: "Dark mode follows the system, the header switch toggles it and it persists",
  },
  {
    id: "S3-06",
    title: "Tab focus visibly adds an outline or ring on every header link and control",
  },
  { id: "S3-07", title: "Reduced motion turns the cover settle animation off" },
  {
    id: "S3-08",
    title: "The header's Log in link keeps its outline border (buttonVariants merges)",
  },
  { id: "S3-09", title: "Dark mode: page edges under covers contrast ≥ 3:1 with the page" },
  { id: "S3-10", title: "NoteCover draws only with theme tokens from globals.css" },
  { id: "S3-11", title: "formatPrice/formatFileSize edge cases (rounding, negatives, 99, 100000)" },
  { id: "S3-12", title: "Screenshots: / and /styleguide, desktop and mobile, light and dark" },
];

const PAGES = ["/", "/styleguide"] as const;

/**
 * Routes that Steps 5a and 5b build. Until then `<Link>` prefetches of them 404, and the
 * browser logs "Failed to load resource ... 404". Those, and only those, are excused.
 */
const FUTURE_ROUTES = /^\/(library|login|register|cart|checkout|admin|products)(\/|$)/;

function isFutureRoutePrefetch(p: ConsoleProblem) {
  if (p.kind !== "console.error" || !/status of 404/.test(p.text)) return false;
  try {
    return FUTURE_ROUTES.test(new URL(p.url).pathname);
  } catch {
    return false;
  }
}

/** Component name → selector. Every one must be on /styleguide. */
const COMPONENTS: [string, string][] = [
  ["Header", "[data-slot=site-header]"],
  ["Footer", "[data-slot=site-footer]"],
  ["MarginRow", "[data-slot=margin-row]"],
  ["PageHeading", "[data-slot=page-heading]"],
  ["ProductCard", "[data-slot=product-card]"],
  ["PriceTag", "[data-slot=price-tag]"],
  ["NoteCover", "[data-slot=note-cover]"],
  ["EmptyState", "[data-slot=empty-state]"],
  ["StatusBadge (Published)", "[data-status=PUBLISHED]"],
  ["StatusBadge (Draft)", "[data-status=DRAFT]"],
  ["Button", "[data-slot=button]"],
  ["Input", "[data-slot=input]"],
  ["Textarea", "[data-slot=textarea]"],
  ["Label", "[data-slot=label]"],
  ["Switch", "[data-slot=switch]"],
  ["Badge", "[data-slot=badge]"],
  ["Table", "[data-slot=table]"],
  ["Skeleton", "[data-slot=skeleton]"],
  ["Separator", "[data-slot=separator]"],
  ["ThemeToggle", "button[aria-label='Switch light or dark mode']"],
  ["CartLink", "a[href='/cart']"],
  ["Dialog", "[data-slot=dialog-trigger]"],
  ["DropdownMenu", "[data-slot=dropdown-menu-trigger]"],
];
/** Shown once and themed by the page (they open in a portal), not in the light/dark panels. */
const PAGE_THEMED = new Set([
  "Dialog",
  "DropdownMenu",
  "ThemeToggle",
  "Header",
  "Footer",
  "MarginRow",
]);

interface FocusStyle {
  outline: string;
  outlineColor: string;
  shadow: string;
}

/** An element's outline and box-shadow, read after two frames so transitions have finished. */
async function settledFocusStyle(page: Page, handle: JSHandle<HTMLElement>): Promise<FocusStyle> {
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  await page.waitForTimeout(50);
  return handle.evaluate((el) => {
    const cs = getComputedStyle(el);
    return {
      outline:
        cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0
          ? `${cs.outlineWidth} ${cs.outlineStyle} ${cs.outlineColor}`
          : "none",
      outlineColor: cs.outlineColor,
      shadow: cs.boxShadow,
    };
  });
}

async function animationSeconds(page: Page) {
  return page.$$eval("[data-slot=note-cover-sheet].animate-stack-settle", (els) =>
    els.map((el) => {
      const d = getComputedStyle(el).animationDuration;
      return d.endsWith("ms") ? parseFloat(d) / 1000 : parseFloat(d);
    }),
  );
}

interface HomeData {
  source: string;
  storeName: string;
  tagline: string;
  products: { slug: string; title: string; priceCents: number; currency: string }[];
}

/**
 * What `/` must show: `GET /api/store` and `GET /api/products` once Step 4a has built them.
 * Before that those routes 404, so the same data is read from the verify DB with the
 * contract's rule (published only, newest first).
 */
async function expectedHome(apiUrl: string, dbFile: string): Promise<HomeData> {
  const [storeRes, productsRes] = await Promise.all([
    fetch(`${apiUrl}/api/store`),
    fetch(`${apiUrl}/api/products`),
  ]);
  if (storeRes.ok && productsRes.ok) {
    const { store } = StoreSettingsResponse.parse(await storeRes.json());
    const { products } = ProductListResponse.parse(await productsRes.json());
    return { source: "GET /api/store and /api/products", ...store, products };
  }
  await Promise.all([storeRes.body?.cancel(), productsRes.body?.cancel()]);
  const sqlite = await openSqlite(dbFile);
  try {
    const [store] = sqlite.all("SELECT storeName, tagline FROM StoreSettings");
    if (!store) fail("the verify DB has no store settings");
    const products = sqlite
      .all(
        "SELECT slug, title, priceCents, currency FROM Product WHERE status = 'PUBLISHED' ORDER BY createdAt DESC",
      )
      .map((p) => ({
        slug: String(p.slug),
        title: String(p.title),
        priceCents: Number(p.priceCents),
        currency: String(p.currency),
      }));
    return {
      source: `the seeded verify DB (GET /api/store → ${storeRes.status}, /api/products → ${productsRes.status}: not built until Step 4a)`,
      storeName: String(store.storeName),
      tagline: String(store.tagline),
      products,
    };
  } finally {
    sqlite.close();
  }
}

export default defineStep({
  id: "step3",
  title: "Design system and layout (web)",
  implemented: true,
  criteria,
  async run(v) {
    // The real API on a seeded verify DB, so `/` can be compared with what it serves, both
    // before Step 5a (mock data that mirrors the seed) and after (the page calls the API).
    await buildApi(v);
    const dbFile = await prepareVerifyDb(v);
    const webPort = await freePort();
    const api = await startApi(v, { dbFile, webOrigin: `http://127.0.0.1:${webPort}` });
    await buildWeb(v, { apiUrl: api.url, showStyleguide: true });
    const web = await startWeb(v, { port: webPort, apiUrl: api.url, showStyleguide: true });
    v.note(`API: \`node apps/api/dist/index.js\` (production) on ${api.url}, fresh verify DB.`);
    v.note(
      `Web: \`next start\` on ${web.url}, built with NEXT_PUBLIC_API_URL=${api.url} and SHOW_STYLEGUIDE=1.`,
    );
    v.note(
      "Console exception: 404s from `<Link>` prefetches of routes Steps 5a/5b build " +
        "(/library, /login, /register, /cart, /checkout, /admin, /products/*) are excused. " +
        "Any other console error fails S3-03.",
    );

    await v.check("S3-01", async () => {
      const expected = await expectedHome(api.url, dbFile);
      const { page, close } = await openPage(v, web.url + "/", { colorScheme: "light" });
      try {
        assertEqual(await page.locator("h1").first().innerText(), expected.storeName, "h1");
        const body = await page.locator("main").innerText();
        assert(body.includes(expected.tagline), `tagline "${expected.tagline}" missing`);
        const cards = page.locator("main [data-slot=product-card]");
        assertEqual(await cards.count(), expected.products.length, "product cards");
        for (const [i, p] of expected.products.entries()) {
          const card = cards.nth(i);
          assertEqual(await card.getAttribute("href"), `/products/${p.slug}`, `card ${i} link`);
          const text = await card.innerText();
          assert(text.includes(p.title), `card ${i} lacks title "${p.title}"`);
          const price = await card.locator("[data-slot=price-tag]").innerText();
          assertEqual(price.trim(), formatPrice(p.priceCents, p.currency), `${p.slug} price`);
        }
        assert(
          (await page.locator("main [data-slot=margin-row]").count()) >= 2,
          "no MarginRow layout",
        );
        return `matches ${expected.source}: "${expected.storeName}", tagline, ${expected.products.length} cards in order with title, link and price`;
      } finally {
        await close();
      }
    });

    await v.check("S3-02", async () => {
      const { page, close } = await openPage(v, web.url + "/styleguide", { colorScheme: "light" });
      try {
        const missing: string[] = [];
        const oneMode: string[] = [];
        for (const [name, selector] of COMPONENTS) {
          const total = await page.locator(selector).count();
          if (total === 0) {
            missing.push(name);
            continue;
          }
          if (PAGE_THEMED.has(name)) continue;
          const light = await page.locator(`main .light ${selector}`).count();
          const dark = await page.locator(`main .dark ${selector}`).count();
          if (light === 0 || dark === 0) oneMode.push(`${name} (light ${light}, dark ${dark})`);
        }
        if (missing.length > 0) fail(`missing on /styleguide: ${missing.join(", ")}`);
        if (oneMode.length > 0) fail(`not shown in both modes: ${oneMode.join(", ")}`);

        // The portal components really open.
        await page.locator("[data-slot=dialog-trigger]").first().click();
        await page
          .locator("[data-slot=dialog-content]")
          .waitFor({ state: "visible", timeout: 5000 });
        await page.keyboard.press("Escape");
        await page.locator("[data-slot=dropdown-menu-trigger]").first().click();
        await page
          .locator("[data-slot=dropdown-menu-content]")
          .waitFor({ state: "visible", timeout: 5000 });
        await page.keyboard.press("Escape");
        return `${COMPONENTS.length} components found (${COMPONENTS.length - PAGE_THEMED.size} in both light and dark panels); dialog and menu open`;
      } finally {
        await close();
      }
    });

    await v.check("S3-03", async () => {
      const problems: string[] = [];
      const excused = new Set<string>();
      for (const path of PAGES) {
        for (const [label, options] of [
          ["desktop light", { ...DESKTOP, colorScheme: "light" as const }],
          ["desktop dark", { ...DESKTOP, colorScheme: "dark" as const }],
          ["iPhone 13", { ...IPHONE_13, colorScheme: "light" as const }],
        ] as const) {
          const opened = await openPage(v, web.url + path, {
            ...options,
            allow: isFutureRoutePrefetch,
          });
          // Scroll to the end so lazy content and prefetches fire.
          await opened.page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
          await opened.page.waitForTimeout(500);
          for (const p of opened.problems) problems.push(`${path} (${label}) ${p.kind}: ${p.text}`);
          for (const p of opened.excused) excused.add(new URL(p.url).pathname);
          await opened.close();
        }
      }
      if (problems.length > 0) fail(problems.slice(0, 5).join("\n"));
      return `0 errors on 2 pages × 3 contexts${excused.size ? `; excused prefetch 404s: ${[...excused].join(", ")}` : ""}`;
    });

    await v.check("S3-04", async () => {
      const out: string[] = [];
      for (const path of PAGES) {
        for (const colorScheme of ["light", "dark"] as const) {
          const { page, close } = await openPage(v, web.url + path, { ...IPHONE_13, colorScheme });
          const o = await horizontalOverflow(page);
          await close();
          if (o.width > o.viewport) {
            fail(
              `${path} (${colorScheme}) is ${o.width}px wide in a ${o.viewport}px viewport: ${o.culprits.join(", ")}`,
            );
          }
          out.push(`${path} ${colorScheme} ${o.width}/${o.viewport}px`);
        }
      }
      return out.join(", ");
    });

    await v.check("S3-05", async () => {
      const bg = (page: Page) =>
        page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      const htmlClass = (page: Page) => page.evaluate(() => document.documentElement.className);

      const system = await openPage(v, web.url + "/", { colorScheme: "dark" });
      assert(
        (await htmlClass(system.page)).split(" ").includes("dark"),
        "system dark → no .dark on <html>",
      );
      const systemDarkBg = await bg(system.page);
      await system.close();

      const { page, close } = await openPage(v, web.url + "/", { colorScheme: "light" });
      try {
        assert(
          !(await htmlClass(page)).split(" ").includes("dark"),
          "light system → .dark on <html>",
        );
        const lightBg = await bg(page);
        await page
          .locator("[data-slot=site-header] button[aria-label='Switch light or dark mode']")
          .click();
        await page.waitForFunction(() => document.documentElement.classList.contains("dark"));
        const darkBg = await bg(page);
        assert(lightBg !== darkBg, `background stayed ${lightBg} after switching`);
        assertEqual(darkBg, systemDarkBg, "switched dark background matches system dark");
        await page.reload({ waitUntil: "networkidle" });
        assert(
          await page.evaluate(() => document.documentElement.classList.contains("dark")),
          "dark mode lost on reload",
        );
        await page
          .locator("[data-slot=site-header] button[aria-label='Switch light or dark mode']")
          .click();
        await page.waitForFunction(() => !document.documentElement.classList.contains("dark"));
        assertEqual(await bg(page), lightBg, "background after switching back");
        return `system dark honoured; switch: ${lightBg} → ${darkBg}, kept after reload, and back`;
      } finally {
        await close();
      }
    });

    await v.check("S3-06", async () => {
      // Reduced motion, so `transition-all` doesn't leave a ring half-drawn when it is measured.
      const { page, close } = await openPage(v, web.url + "/", {
        colorScheme: "light",
        reducedMotion: "reduce",
      });
      try {
        await page.mouse.move(0, 0);
        const seen: string[] = [];
        const invisible: string[] = [];
        for (let i = 0; i < 20; i++) {
          await page.keyboard.press("Tab");
          const handle = await page.evaluateHandle(() => document.activeElement as HTMLElement);
          const label = await handle.evaluate((el) =>
            el?.closest("[data-slot=site-header]")
              ? (el.getAttribute("aria-label") || el.innerText || el.tagName).trim().split("\n")[0]!
              : null,
          );
          // Measure the element as Tab left it, then the same element unfocused, then focus it
          // again so the next Tab continues from it. Each read waits for styles to settle.
          const info = label
            ? {
                label,
                focused: await settledFocusStyle(page, handle),
                unfocused: await (async () => {
                  await handle.evaluate((el) => el.blur());
                  const style = await settledFocusStyle(page, handle);
                  await handle.evaluate((el) => el.focus());
                  return style;
                })(),
              }
            : null;
          await handle.dispose();
          if (!info) {
            if (seen.length > 0) break; // left the header
            continue; // the skip link, before the header
          }
          seen.push(info.label);
          const { focused, unfocused } = info;
          const outlineShows =
            focused.outline !== "none" &&
            focused.outline !== unfocused.outline &&
            (await toRgba(page, [focused.outlineColor]))[0]![3] > 0;
          const ringColors =
            focused.shadow.match(/(?:rgba?|oklab|oklch|lab|lch|color)\([^)]*\)/g) ?? [];
          const ringShows =
            focused.shadow !== "none" &&
            focused.shadow !== unfocused.shadow &&
            (await toRgba(page, ringColors)).some((c) => c[3] > 0);
          if (!outlineShows && !ringShows) {
            invisible.push(
              `${info.label} (outline ${unfocused.outline} → ${focused.outline}; shadow ${unfocused.shadow} → ${focused.shadow})`,
            );
          }
        }
        assert(
          seen.length >= 5,
          `only ${seen.length} focus stops in the header: ${seen.join(", ")}`,
        );
        if (invisible.length > 0) fail(`focus doesn't visibly change: ${invisible.join("; ")}`);
        return `focus adds a visible outline or ring on all ${seen.length} header stops: ${seen.join(", ")}`;
      } finally {
        await close();
      }
    });

    await v.check("S3-07", async () => {
      const normal = await openPage(v, web.url + "/", { reducedMotion: "no-preference" });
      const moving = await animationSeconds(normal.page);
      await normal.close();
      const reduced = await openPage(v, web.url + "/", { reducedMotion: "reduce" });
      const still = await animationSeconds(reduced.page);
      await reduced.close();
      assert(moving.length > 0, "no animated cover sheets on / (control)");
      assert(
        Math.min(...moving) >= 0.3,
        `control: animation is only ${Math.min(...moving)}s without the preference`,
      );
      assertEqual(still.length, moving.length, "sheet count");
      const longest = Math.max(...still);
      assert(longest <= 0.001, `with reduced motion an animation still runs for ${longest}s`);
      return `${moving.length} sheets: ${moving[0]}s normally, ≤ ${longest}s with prefers-reduced-motion`;
    });

    await v.check("S3-08", async () => {
      const out: string[] = [];
      for (const colorScheme of ["light", "dark"] as const) {
        const { page, close } = await openPage(v, web.url + "/", { colorScheme });
        const style = await page
          .locator("[data-slot=site-header] a[href='/login']")
          .evaluate((el) => {
            const cs = getComputedStyle(el);
            return { color: cs.borderTopColor, width: cs.borderTopWidth, cls: el.className };
          });
        const [rgba] = await toRgba(page, [style.color]);
        await close();
        assert(parseFloat(style.width) >= 1, `${colorScheme}: border width ${style.width}`);
        assert(rgba![3] > 0, `${colorScheme}: border is transparent (${style.color})`);
        assert(
          !style.cls.split(" ").includes("border-transparent"),
          `${colorScheme}: class list still has border-transparent`,
        );
        out.push(`${colorScheme} ${style.color}`);
      }
      const tests = await expectTestsPass(v, WEB_DIR, "components/ui/button.test.ts", [
        "buttonVariants > merges conflicting classes itself, so a bare <Link> keeps the outline border",
        "buttonVariants > keeps the transparent border for variants that don't set one",
        "buttonVariants > lets className override the size classes",
      ]);
      return `Log in border: ${out.join(", ")}; ${tests}`;
    });

    await v.check("S3-09", async () => {
      const { page, close } = await openPage(v, web.url + "/", { colorScheme: "dark" });
      try {
        const colors = await page.evaluate(() => {
          const sheet = document.querySelector("main [data-slot=note-cover-sheet]");
          if (!sheet) return null;
          const cs = getComputedStyle(sheet);
          return {
            page: getComputedStyle(document.body).backgroundColor,
            edge: cs.borderTopColor,
            sheet: cs.backgroundColor,
          };
        });
        if (!colors) fail("no cover sheets on /");
        const [pageColor, edgeColor, sheetColor] = await toRgba(page, [
          colors.page,
          colors.edge,
          colors.sheet,
        ]);
        const pageRgb = over(pageColor!, [0, 0, 0, 1]);
        const edge = contrast(over(edgeColor!, pageRgb), pageRgb);
        const sheet = contrast(over(sheetColor!, pageRgb), pageRgb);
        assert(
          edge >= 3,
          `edge ${colors.edge} on page ${colors.page} is only ${edge.toFixed(2)}:1`,
        );
        return `edge ${edge.toFixed(2)}:1, sheet ${sheet.toFixed(2)}:1 against ${colors.page}`;
      } finally {
        await close();
      }
    });

    await v.check("S3-10", () =>
      expectTestsPass(v, WEB_DIR, "components/site/note-cover.test.ts", [
        "NoteCover colours > uses no raw colours",
        "NoteCover colours > only uses cover and stack tokens that globals.css defines",
        "NoteCover colours > gives the page stack its own token in both modes",
      ]),
    );

    await v.check("S3-11", () =>
      expectTestsPass(v, WEB_DIR, "lib/format.test.ts", [
        "formatPrice > formats amounts just under and over a rupee boundary",
        "formatPrice > rejects negative amounts",
        "formatFileSize > rounds fractional bytes",
        "formatFileSize > moves to the next unit when rounding reaches 1024",
      ]),
    );

    await v.check("S3-12", async () => {
      const files: string[] = [];
      for (const path of PAGES) {
        for (const [device, options] of [
          ["desktop", DESKTOP],
          ["mobile", IPHONE_13],
        ] as const) {
          for (const colorScheme of ["light", "dark"] as const) {
            const { page, close } = await openPage(v, web.url + path, {
              ...options,
              colorScheme,
              reducedMotion: "reduce",
            });
            const name = `${path === "/" ? "home" : path.slice(1)}-${device}-${colorScheme}.png`;
            await page.screenshot({ path: v.artifact(name), fullPage: true });
            await close();
            const file = v.artifact(name);
            assert(existsSync(file) && statSync(file).size > 10_000, `${name} is missing or empty`);
            files.push(name);
          }
        }
      }
      return `${files.length} screenshots in verify-artifacts/step3: ${files.join(", ")}`;
    });
  },
});
