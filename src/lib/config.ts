import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import type { Provider } from "./agent.js";

export interface RalphConfig {
  provider?: Provider;
  prd?: string;
  progress?: string;
  model?: string;
  sandbox?: boolean;
  permissionMode?: string;
  maxBudget?: number;
}

export async function loadConfig(): Promise<RalphConfig> {
  const configPath = resolve(process.cwd(), "ralph.config.json");
  try {
    const raw = await readFile(configPath, "utf-8");
    return JSON.parse(raw) as RalphConfig;
  } catch {
    return {};
  }
}

export function mergeConfig(
  config: RalphConfig,
  flags: Record<string, unknown>
): RalphConfig {
  return { ...config, ...stripUndefined(flags) };
}

function stripUndefined(obj: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) result[key] = value;
  }
  return result;
}
