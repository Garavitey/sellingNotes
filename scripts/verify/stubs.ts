import { defineStep, type Criterion } from "./lib/harness";

/**
 * A step whose checks haven't been written yet. The criteria are in PLAN.md; the builder of
 * that step replaces the stub with real checks (see step2.ts and step3.ts for the pattern).
 * Running it directly prints "not implemented yet" and exits non-zero.
 */
export function stubStep(id: string, title: string, criteria: Criterion[] = []) {
  return defineStep({
    id,
    title,
    implemented: false,
    criteria,
    run: () => Promise.reject(new Error(`${id} is not implemented yet`)),
  });
}
