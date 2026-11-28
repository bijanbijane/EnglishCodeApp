import { describe, expect, it } from "vitest";
import { validateLearningOutcome, validateOutcomeGraph, validateOutcomeTaskMapping, type LearningOutcome, type OutcomeRelation, type OutcomeTaskMapping } from "../../../packages/learning-core/src/outcomes";

const validOutcome: LearningOutcome = {
  outcomeId: "a2.reception.clarification-selection",
  version: 1,
  status: "draft",
  primaryDomain: "reception",
  secondaryDomains: [],
  skills: ["reading"],
  cefrTargets: ["A2"],
  capability: "Select an appropriate clarification request in a short written exchange.",
  observableActions: ["Identify the unclear information", "Select a contextually appropriate clarification request"],
  contexts: [{ purpose: "Repair an information gap", audience: "A peer", medium: "Written dialogue" }],
  resourceDimensions: ["pragmatic", "strategic"],
  successCriteria: [{
    id: "criterion-1",
    description: "The selected expression requests clarification of the unclear information.",
    observableBehavior: "Selects the option that explicitly asks for the missing or unclear information.",
  }],
  evidenceRequirements: [{ type: "selected_response", minimumObservations: 1, timing: "immediate", required: true }],
  prerequisites: [],
  relatedOutcomes: [],
  inferenceLimits: ["Does not demonstrate spontaneous spoken interaction."],
};

describe("validateLearningOutcome", () => {
  it("accepts a complete, versioned A2 outcome", () => {
    expect(validateLearningOutcome(validOutcome)).toEqual({ valid: true, errors: [] });
  });
  it("rejects unknown controlled vocabulary values", () => {
    const result = validateLearningOutcome({ ...validOutcome, primaryDomain: "grammar" });
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("Primary outcome domain is not supported.");
  });
  it("requires observable success criteria", () => {
    const result = validateLearningOutcome({ ...validOutcome, successCriteria: [{ id: "criterion-1", description: "Good communication", observableBehavior: " " }] });
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("Success criterion 1 requires id, description, and observable behavior.");
  });
  it("rejects duplicate criterion identifiers", () => {
    const criterion = validOutcome.successCriteria[0];
    const result = validateLearningOutcome({ ...validOutcome, successCriteria: [criterion, criterion] });
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("Duplicate success criterion id: criterion-1.");
  });
  it("rejects self-referential prerequisites", () => {
    const result = validateLearningOutcome({ ...validOutcome, prerequisites: [validOutcome.outcomeId] });
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("An outcome cannot be its own prerequisite.");
  });
  it("rejects invalid evidence requirement cardinality", () => {
    const result = validateLearningOutcome({ ...validOutcome, evidenceRequirements: [{ type: "selected_response", minimumObservations: 0, timing: "immediate", required: true }] });
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("Evidence requirement 1 is invalid.");
  });
  it("rejects non-object input safely", () => {
    expect(validateLearningOutcome(null)).toEqual({ valid: false, errors: ["Outcome must be an object."] });
  });
});

describe("validateOutcomeGraph", () => {
  it("accepts a valid acyclic prerequisite graph and non-hierarchical relations", () => {
    const relations: OutcomeRelation[] = [
      { fromOutcomeId: "a1", toOutcomeId: "a2", type: "prerequisite", rationale: "Required capability." },
      { fromOutcomeId: "a2", toOutcomeId: "b1", type: "recommended_preparation", rationale: "Useful preparation." },
      { fromOutcomeId: "a1", toOutcomeId: "b1", type: "related_outcome", rationale: "Shared context." },
    ];
    expect(validateOutcomeGraph(["a1", "a2", "b1"], relations)).toEqual({ valid: true, errors: [] });
  });
  it("rejects prerequisite cycles", () => {
    const relations: OutcomeRelation[] = [
      { fromOutcomeId: "a", toOutcomeId: "b", type: "prerequisite", rationale: "A before B." },
      { fromOutcomeId: "b", toOutcomeId: "a", type: "prerequisite", rationale: "B before A." },
    ];
    const result = validateOutcomeGraph(["a", "b"], relations);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("Prerequisite relationships must be acyclic.");
  });
  it("rejects dangling and duplicate relations", () => {
    const relations: OutcomeRelation[] = [
      { fromOutcomeId: "a", toOutcomeId: "missing", type: "related_outcome", rationale: "Related." },
      { fromOutcomeId: "a", toOutcomeId: "b", type: "related_outcome", rationale: "Related." },
      { fromOutcomeId: "a", toOutcomeId: "b", type: "related_outcome", rationale: "Related." },
    ];
    const result = validateOutcomeGraph(["a", "b"], relations);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("Every outcome relation must reference outcomes in the supplied graph.");
    expect(result.errors).toContain("Duplicate outcome relation.");
  });
  it("rejects duplicate node identifiers", () => {
    const result = validateOutcomeGraph(["a", "a"], []);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("Outcome ids in the graph must be unique.");
  });
});


describe("validateOutcomeTaskMapping", () => {
  const validMapping: OutcomeTaskMapping = {
    mappingId: "a2-clarification-task-map",
    version: 1,
    outcomeId: validOutcome.outcomeId,
    outcomeVersion: validOutcome.version,
    lessonVersionId: "lesson-version-2026-01",
    tasks: [{
      questionVersionId: "question-version-clarification-01",
      taskType: "multiple_choice",
      evidenceType: "selected_response",
      successCriterionIds: ["criterion-1"],
    }],
    supportedClaim: "Selects an appropriate clarification expression in the mapped written-dialogue multiple-choice task.",
    excludedClaims: ["Does not demonstrate spontaneous spoken interaction.", "Does not establish general A2 proficiency."],
  };

  it("accepts a mapping pinned to exact outcome, lesson, question, and criterion versions", () => {
    expect(validateOutcomeTaskMapping(validMapping, validOutcome)).toEqual({ valid: true, errors: [] });
  });

  it("rejects an outcome version mismatch", () => {
    const result = validateOutcomeTaskMapping({ ...validMapping, outcomeVersion: 2 }, validOutcome);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("Mapping must reference the exact outcome id and version supplied for validation.");
  });

  it("rejects task types not supported by the current backend", () => {
    const result = validateOutcomeTaskMapping({
      ...validMapping,
      tasks: [{ ...validMapping.tasks[0], taskType: "free_response" }],
    }, validOutcome);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("Assessment task mapping 1 is invalid or unsupported.");
  });

  it("rejects unknown success criteria", () => {
    const result = validateOutcomeTaskMapping({
      ...validMapping,
      tasks: [{ ...validMapping.tasks[0], successCriterionIds: ["missing-criterion"] }],
    }, validOutcome);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("Assessment task mapping 1 references an unknown success criterion.");
  });

  it("rejects duplicate question-version references", () => {
    const task = validMapping.tasks[0];
    const result = validateOutcomeTaskMapping({
      ...validMapping,
      tasks: [task, { ...task, successCriterionIds: ["criterion-1"] }],
    }, validOutcome);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("Duplicate question version mapping: question-version-clarification-01.");
  });

  it("requires bounded claims and explicit exclusions", () => {
    const result = validateOutcomeTaskMapping({
      ...validMapping,
      supportedClaim: " ",
      excludedClaims: [],
    }, validOutcome);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("A bounded supported claim is required.");
    expect(result.errors).toContain("Excluded claims must be a non-empty array of unique, non-empty strings.");
  });
});
