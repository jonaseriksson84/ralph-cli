export interface PrdRequirement {
  id: string;
  category: string;
  priority: "high" | "medium" | "low";
  description: string;
  details: string;
  stepsToVerify: string[];
  acceptanceCriteria: string[];
  passes: boolean;
}

export interface Prd {
  projectName: string;
  version: string;
  createdAt: string;
  repository: string;
  requirements: PrdRequirement[];
  summary: {
    totalRequirements: number;
    byPriority: { high: number; medium: number; low: number };
  };
}

export function prdTemplate(name: string): Prd {
  const today = new Date().toISOString().split("T")[0];
  return {
    projectName: name,
    version: "1.0.0",
    createdAt: today,
    repository: "",
    requirements: [
      {
        id: "TASK-001",
        category: "Feature",
        priority: "high",
        description: "Example task — replace with your first requirement",
        details:
          "Describe what needs to be done in detail. Include context, constraints, and any technical specifics.",
        stepsToVerify: [
          "Step 1 to verify the task is complete",
          "Step 2 to verify the task is complete",
        ],
        acceptanceCriteria: [
          "Criterion 1 that must be met",
          "Criterion 2 that must be met",
        ],
        passes: false,
      },
    ],
    summary: {
      totalRequirements: 1,
      byPriority: { high: 1, medium: 0, low: 0 },
    },
  };
}
