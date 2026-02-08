import { writeFile, access } from "node:fs/promises";
import { resolve } from "node:path";
import { prdTemplate } from "../lib/prd.js";
import { claudeMdTemplate } from "../templates/claude-md.js";
import { log } from "../lib/logger.js";

async function fileExists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function writeIfMissing(
  path: string,
  content: string,
  label: string
): Promise<void> {
  if (await fileExists(path)) {
    log.warn(`${label} already exists, skipping`);
    return;
  }
  await writeFile(path, content, "utf-8");
  log.success(`Created ${label}`);
}

export async function initCommand(opts: { name?: string }): Promise<void> {
  const projectName = opts.name ?? "My Project";
  const cwd = process.cwd();

  log.banner(`Initializing Ralph in ${cwd}`);

  const prd = prdTemplate(projectName);
  await writeIfMissing(
    resolve(cwd, "prd.json"),
    JSON.stringify(prd, null, 2) + "\n",
    "prd.json"
  );

  await writeIfMissing(
    resolve(cwd, "progress.txt"),
    `# ${projectName} — Progress Log\n\n`,
    "progress.txt"
  );

  await writeIfMissing(
    resolve(cwd, "CLAUDE.md"),
    claudeMdTemplate(projectName),
    "CLAUDE.md"
  );

  log.info("Edit prd.json to add your requirements, then run: ralph run");
}
