import { access, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { Provider } from "./agent.js";
import { log } from "./logger.js";
import type { Prd, PrdRequirement } from "./prd.js";

function fail(message: string): never {
  throw new Error(message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isPriority(value: unknown): value is PrdRequirement["priority"] {
  return value === "high" || value === "medium" || value === "low";
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function validateRequirement(
  value: unknown,
  index: number
): asserts value is PrdRequirement {
  if (!isRecord(value)) {
    fail(`Requirement ${index + 1} must be an object`);
  }

  if (typeof value.id !== "string" || value.id.length === 0) {
    fail(`Requirement ${index + 1} is missing a valid id`);
  }

  if (typeof value.category !== "string" || value.category.length === 0) {
    fail(`Requirement ${value.id} is missing a valid category`);
  }

  if (!isPriority(value.priority)) {
    fail(`Requirement ${value.id} has invalid priority`);
  }

  if (typeof value.description !== "string") {
    fail(`Requirement ${value.id} is missing a valid description`);
  }

  if (typeof value.details !== "string") {
    fail(`Requirement ${value.id} is missing valid details`);
  }

  if (!isStringArray(value.stepsToVerify)) {
    fail(`Requirement ${value.id} has invalid stepsToVerify`);
  }

  if (!isStringArray(value.acceptanceCriteria)) {
    fail(`Requirement ${value.id} has invalid acceptanceCriteria`);
  }

  if (typeof value.passes !== "boolean") {
    fail(`Requirement ${value.id} has invalid passes flag`);
  }
}

export function parsePrd(raw: string, source = "prd.json"): Prd {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    fail(`Could not parse ${source} as JSON`);
  }

  if (!isRecord(parsed)) {
    fail(`${source} must contain a JSON object`);
  }

  if (typeof parsed.projectName !== "string" || parsed.projectName.length === 0) {
    fail(`${source} is missing projectName`);
  }

  if (!Array.isArray(parsed.requirements)) {
    fail(`${source} is missing requirements`);
  }

  parsed.requirements.forEach((requirement, index) =>
    validateRequirement(requirement, index)
  );

  return parsed as Prd;
}

export async function loadPrd(prdPath: string): Promise<Prd> {
  const absolutePath = resolve(process.cwd(), prdPath);
  const raw = await readFile(absolutePath, "utf-8");
  return parsePrd(raw, absolutePath);
}

export async function ensureReadableFile(
  filePath: string,
  label: string
): Promise<string> {
  const absolutePath = resolve(process.cwd(), filePath);
  try {
    await access(absolutePath);
  } catch {
    fail(`${label} not found: ${absolutePath}`);
  }
  return absolutePath;
}

export function parseIterations(value: number): number {
  if (!Number.isInteger(value) || value <= 0) {
    fail(`iterations must be a positive integer, received ${value}`);
  }
  return value;
}

export function parseMaxBudget(value: number | undefined): number | undefined {
  if (value === undefined) return undefined;
  if (!Number.isFinite(value) || value <= 0) {
    fail(`max budget must be a positive number, received ${value}`);
  }
  return value;
}

export function validateProvider(value: string | undefined): Provider {
  if (value === undefined || value === "claude") return "claude";
  if (value === "codex") return "codex";
  fail(`provider must be "claude" or "codex", received ${value}`);
}

export function validatePermissionMode(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  if (value.trim().length === 0) {
    fail("permission mode must not be empty");
  }
  return value;
}

export function exitWithValidationError(error: unknown): never {
  const message = error instanceof Error ? error.message : String(error);
  log.error(message);
  process.exit(1);
}
