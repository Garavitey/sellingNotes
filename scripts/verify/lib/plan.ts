// Reads the build steps and their acceptance criteria out of PLAN.md.
import { readFileSync } from "node:fs";
import { PLAN_FILE } from "./paths";

export interface PlanStep {
  /** `step2`, `step4a`, ... */
  id: string;
  ticked: boolean;
  /** Criterion IDs listed under the step, e.g. `S2-01`, in order. */
  criteria: string[];
}

export function readPlan(file = PLAN_FILE): PlanStep[] {
  const text = readFileSync(file, "utf8");
  const heading = /^### \[( |x)\] Step (\w+):/gm;
  const matches = [...text.matchAll(heading)];
  return matches.map((m, i) => {
    const start = m.index;
    const end = i + 1 < matches.length ? matches[i + 1]!.index : text.indexOf("\n## ", start);
    const section = text.slice(start, end === -1 ? undefined : end);
    const criteria = [...section.matchAll(/^\s*- \*\*(S\d+[A-Z]?-\d+)\*\*/gm)].map((c) => c[1]!);
    return { id: `step${m[2]!.toLowerCase()}`, ticked: m[1] === "x", criteria };
  });
}
