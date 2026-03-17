import pc from "picocolors";
import { log } from "../lib/logger.js";
import type { PrdRequirement } from "../lib/prd.js";
import { exitWithValidationError, loadPrd } from "../lib/validate.js";

function priorityColor(p: string): string {
  if (p === "high") return pc.red(p);
  if (p === "medium") return pc.yellow(p);
  return pc.dim(p);
}

function statusIcon(passes: boolean): string {
  return passes ? pc.green("✔") : pc.red("○");
}

export async function statusCommand(opts: { prd?: string }): Promise<void> {
  try {
    const prd = await loadPrd(opts.prd ?? "prd.json");

    const reqs = prd.requirements;
    const done = reqs.filter((r: PrdRequirement) => r.passes).length;
    const total = reqs.length;

    log.banner(`${prd.projectName} — PRD Status`);
    console.log();

    for (const req of reqs) {
      const icon = statusIcon(req.passes);
      const pri = priorityColor(req.priority);
      const id = pc.bold(req.id.padEnd(16));
      console.log(`  ${icon} ${id} ${pri.padEnd(20)} ${req.description}`);
    }

    console.log();
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    const color = pct === 100 ? pc.green : pct > 50 ? pc.yellow : pc.red;
    console.log(
      `  ${color(pc.bold(`${done}/${total}`))} complete (${color(`${pct}%`)})`
    );
    console.log();
  } catch (error) {
    exitWithValidationError(error);
  }
}
