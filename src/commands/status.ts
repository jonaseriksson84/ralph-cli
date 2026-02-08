import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import pc from "picocolors";
import { log } from "../lib/logger.js";
import type { Prd, PrdRequirement } from "../lib/prd.js";

function priorityColor(p: string): string {
  if (p === "high") return pc.red(p);
  if (p === "medium") return pc.yellow(p);
  return pc.dim(p);
}

function statusIcon(passes: boolean): string {
  return passes ? pc.green("✔") : pc.red("○");
}

export async function statusCommand(opts: { prd?: string }): Promise<void> {
  const prdPath = resolve(process.cwd(), opts.prd ?? "prd.json");

  let prd: Prd;
  try {
    const raw = await readFile(prdPath, "utf-8");
    prd = JSON.parse(raw) as Prd;
  } catch {
    log.error(`Could not read PRD at ${prdPath}`);
    process.exit(1);
  }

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
}
