import path from "node:path";
import { fileURLToPath } from "node:url";

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
export const API_DIR = path.join(REPO_ROOT, "apps/api");
export const WEB_DIR = path.join(REPO_ROOT, "apps/web");
export const SHARED_DIR = path.join(REPO_ROOT, "packages/shared");
export const PLAN_FILE = path.join(REPO_ROOT, "PLAN.md");
