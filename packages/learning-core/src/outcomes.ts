import type { CefrLevel } from "./types";

export const OUTCOME_DOMAINS = ["reception", "production", "interaction", "mediation"] as const;
export type OutcomeDomain = (typeof OUTCOME_DOMAINS)[number];

export const OUTCOME_SKILLS = [
  "reading",
  "listening",
  "audiovisual",
  "writing",
  "speaking",
  "spoken-interaction",
  "written-interaction",
  "mediating-text",
  "mediating-concepts",
  "mediating-communication",
] as const;
export type OutcomeSkill = (typeof OUTCOME_SKILLS)[number];

export const OUTCOME_RESOURCE_DIMENSIONS = [
  "lexical",
  "grammatical",
  "phonological",
  "orthographic",
  "sociolinguistic",
  "pragmatic",
  "discourse",
  "strategic",
  "digital-multimodal",
] as const;
export type OutcomeResourceDimension = (typeof OUTCOME_RESOURCE_DIMENSIONS)[number];

export const EVIDENCE_TYPES = [
  "selected_response",
  "constructed_response",
  "performance",
  "delayed_recall",
  "transfer",
  "peer_interaction",
  "self_assessment",
] as const;
export type EvidenceType = (typeof EVIDENCE_TYPES)[number];

export const OUTCOME_RELATION_TYPES = [
  "prerequisite",
  "recommended_preparation",
  "related_outcome",
  "evidence_dependency",
] as const;
export type OutcomeRelationType = (typeof OUTCOME_RELATION_TYPES)[number];

export const OUTCOME_STATUSES = ["draft", "reviewed", "published", "retired"] as const;
export type OutcomeStatus = (typeof OUTCOME_STATUSES)[number];

export interface OutcomeContext {
  purpose: string;
  audience: string;
  medium: string;
  setting?: string;
  register?: string;
  constraints?: string[];
}

export interface OutcomeSuccessCriterion {
  id: string;
  description: string;
  observableBehavior: string;
}

export interface EvidenceRequirement {
  type: EvidenceType;
  minimumObservations: number;
  timing: "immediate" | "delayed" | "new_context";
  required: boolean;
  notes?: string;
}

export interface LearningOutcome {
  outcomeId: string;
  version: number;
  status: OutcomeStatus;
  primaryDomain: OutcomeDomain;
  secondaryDomains: OutcomeDomain[];
  skills: OutcomeSkill[];
  cefrTargets: CefrLevel[];
  capability: string;
  observableActions: string[];
  contexts: OutcomeContext[];
  resourceDimensions: OutcomeResourceDimension[];
  successCriteria: OutcomeSuccessCriterion[];
  evidenceRequirements: EvidenceRequirement[];
  prerequisites: string[];
  relatedOutcomes: string[];
  inferenceLimits: string[];
}

export interface OutcomeRelation {
  fromOutcomeId: string;
  toOutcomeId: string;
  type: OutcomeRelationType;
  rationale: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

const CEFR_LEVELS = new Set<CefrLevel>(["PRE_A1", "A1", "A2", "B1", "B2", "C1", "C2"]);
const DOMAIN_SET = new Set<string>(OUTCOME_DOMAINS);
const SKILL_SET = new Set<string>(OUTCOME_SKILLS);
const RESOURCE_SET = new Set<string>(OUTCOME_RESOURCE_DIMENSIONS);
const EVIDENCE_SET = new Set<string>(EVIDENCE_TYPES);
const RELATION_SET = new Set<string>(OUTCOME_RELATION_TYPES);
const STATUS_SET = new Set<string>(OUTCOME_STATUSES);
const EVIDENCE_TIMINGS = new Set(["immediate", "delayed", "new_context"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isUniqueTextArray(value: unknown): value is string[] {
  return Array.isArray(value) &&
    value.every(hasText) &&
    new Set(value).size === value.length;
}

function isEnumArray<T extends string>(value: unknown, allowed: Set<string>, allowEmpty = false): value is T[] {
  return Array.isArray(value) &&
    (allowEmpty || value.length > 0) &&
    value.every((item) => typeof item === "string" && allowed.has(item)) &&
    new Set(value).size === value.length;
}

/** Validate one versioned outcome definition. This is domain validation, not evidence of learner proficiency. */
export function validateLearningOutcome(input: unknown): ValidationResult {
  const errors: string[] = [];
  if (!isRecord(input)) return { valid: false, errors: ["Outcome must be an object."] };

  if (!hasText(input.outcomeId)) errors.push("Outcome id is required.");
  if (!Number.isInteger(input.version) || (input.version as number) < 1) {
    errors.push("Outcome version must be a positive integer.");
  }
  if (!STATUS_SET.has(String(input.status))) errors.push("Outcome status is not supported.");
  if (!DOMAIN_SET.has(String(input.primaryDomain))) errors.push("Primary outcome domain is not supported.");
  if (!isEnumArray<OutcomeDomain>(input.secondaryDomains, DOMAIN_SET, true)) {
    errors.push("Secondary domains must be an array of unique supported domains.");
  }
  if (!isEnumArray<OutcomeSkill>(input.skills, SKILL_SET)) {
    errors.push("Skills must be a non-empty array of unique supported skills.");
  }
  if (!isEnumArray<CefrLevel>(input.cefrTargets, CEFR_LEVELS)) {
    errors.push("CEFR targets must be a non-empty array of unique supported levels.");
  }
  if (!hasText(input.capability)) errors.push("A learner capability statement is required.");
  if (!isUniqueTextArray(input.observableActions) || input.observableActions.length === 0) {
    errors.push("Observable actions must be a non-empty array of unique, non-empty strings.");
  }
  if (!Array.isArray(input.contexts) || input.contexts.length === 0) {
    errors.push("At least one context is required.");
  } else {
    input.contexts.forEach((context, index) => {
      if (!isRecord(context) || !hasText(context.purpose) || !hasText(context.audience) || !hasText(context.medium)) {
        errors.push(`Context ${index + 1} requires purpose, audience, and medium.`);
      }
    });
  }
  if (!isEnumArray<OutcomeResourceDimension>(input.resourceDimensions, RESOURCE_SET, true)) {
    errors.push("Resource dimensions must be an array of unique supported values.");
  }
  if (!Array.isArray(input.successCriteria) || input.successCriteria.length === 0) {
    errors.push("At least one success criterion is required.");
  } else {
    const criterionIds = new Set<string>();
    input.successCriteria.forEach((criterion, index) => {
      if (!isRecord(criterion) || !hasText(criterion.id) || !hasText(criterion.description) || !hasText(criterion.observableBehavior)) {
        errors.push(`Success criterion ${index + 1} requires id, description, and observable behavior.`);
      } else if (criterionIds.has(criterion.id)) {
        errors.push(`Duplicate success criterion id: ${criterion.id}.`);
      } else {
        criterionIds.add(criterion.id);
      }
    });
  }
  if (!Array.isArray(input.evidenceRequirements) || input.evidenceRequirements.length === 0) {
    errors.push("At least one evidence requirement is required.");
  } else {
    input.evidenceRequirements.forEach((requirement, index) => {
      if (!isRecord(requirement) ||
        !EVIDENCE_SET.has(String(requirement.type)) ||
        !Number.isInteger(requirement.minimumObservations) ||
        (requirement.minimumObservations as number) < 1 ||
        !EVIDENCE_TIMINGS.has(String(requirement.timing)) ||
        typeof requirement.required !== "boolean") {
        errors.push(`Evidence requirement ${index + 1} is invalid.`);
      }
    });
  }
  for (const field of ["prerequisites", "relatedOutcomes", "inferenceLimits"] as const) {
    if (!isUniqueTextArray(input[field])) {
      errors.push(`${field} must be an array of unique, non-empty strings (an empty array is allowed).`);
    }
  }
  if (Array.isArray(input.prerequisites) && hasText(input.outcomeId) && input.prerequisites.includes(input.outcomeId)) {
    errors.push("An outcome cannot be its own prerequisite.");
  }
  if (Array.isArray(input.relatedOutcomes) && hasText(input.outcomeId) && input.relatedOutcomes.includes(input.outcomeId)) {
    errors.push("An outcome cannot be related to itself.");
  }

  return { valid: errors.length === 0, errors };
}

/** Validate graph edges and reject cycles in prerequisite relationships. */
export function validateOutcomeGraph(
  outcomeIds: readonly string[],
  relations: readonly OutcomeRelation[],
): ValidationResult {
  const errors: string[] = [];
  const knownIds = new Set(outcomeIds);
  if (knownIds.size !== outcomeIds.length) errors.push("Outcome ids in the graph must be unique.");

  const edgeKeys = new Set<string>();
  const prerequisiteAdjacency = new Map<string, string[]>();
  for (const relation of relations) {
    if (!knownIds.has(relation.fromOutcomeId) || !knownIds.has(relation.toOutcomeId)) {
      errors.push("Every outcome relation must reference outcomes in the supplied graph.");
      continue;
    }
    if (relation.fromOutcomeId === relation.toOutcomeId) {
      errors.push("An outcome relation cannot point to itself.");
      continue;
    }
    if (!RELATION_SET.has(relation.type) || !hasText(relation.rationale)) {
      errors.push("Every outcome relation requires a supported type and a rationale.");
      continue;
    }
    const key = `${relation.fromOutcomeId}|${relation.toOutcomeId}|${relation.type}`;
    if (edgeKeys.has(key)) {
      errors.push("Duplicate outcome relation.");
      continue;
    }
    edgeKeys.add(key);
    if (relation.type === "prerequisite") {
      const dependencies = prerequisiteAdjacency.get(relation.toOutcomeId) ?? [];
      dependencies.push(relation.fromOutcomeId);
      prerequisiteAdjacency.set(relation.toOutcomeId, dependencies);
    }
  }

  const visiting = new Set<string>();
  const visited = new Set<string>();
  const hasCycle = (node: string): boolean => {
    if (visiting.has(node)) return true;
    if (visited.has(node)) return false;
    visiting.add(node);
    for (const dependency of prerequisiteAdjacency.get(node) ?? []) {
      if (hasCycle(dependency)) return true;
    }
    visiting.delete(node);
    visited.add(node);
    return false;
  };

  for (const id of knownIds) {
    if (hasCycle(id)) {
      errors.push("Prerequisite relationships must be acyclic.");
      break;
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Binds one versioned learning outcome to immutable, versioned assessment content.
 * This is authoring/domain metadata only; persistence and attempt attribution are
 * backend responsibilities. The current backend supports multiple-choice tasks only.
 */
export interface OutcomeTaskMapping {
  mappingId: string;
  version: number;
  outcomeId: string;
  outcomeVersion: number;
  lessonVersionId: string;
  tasks: OutcomeTaskReference[];
  supportedClaim: string;
  excludedClaims: string[];
}

export interface OutcomeTaskReference {
  questionVersionId: string;
  taskType: "multiple_choice";
  evidenceType: "selected_response";
  successCriterionIds: string[];
}

/**
 * Validates mapping metadata against the exact outcome version it references.
 * It cannot prove that the referenced question version belongs to the lesson;
 * the backend must enforce that with a scoped database lookup before publication.
 */
export function validateOutcomeTaskMapping(
  input: unknown,
  outcome: LearningOutcome,
): ValidationResult {
  const errors: string[] = [];
  if (!isRecord(input)) return { valid: false, errors: ["Outcome task mapping must be an object."] };

  if (!hasText(input.mappingId)) errors.push("Mapping id is required.");
  if (!Number.isInteger(input.version) || (input.version as number) < 1) {
    errors.push("Mapping version must be a positive integer.");
  }
  if (input.outcomeId !== outcome.outcomeId || input.outcomeVersion !== outcome.version) {
    errors.push("Mapping must reference the exact outcome id and version supplied for validation.");
  }
  if (!hasText(input.lessonVersionId)) errors.push("A lesson version id is required.");
  if (!Array.isArray(input.tasks) || input.tasks.length === 0) {
    errors.push("At least one versioned assessment task is required.");
  } else {
    const questionVersionIds = new Set<string>();
    const knownCriterionIds = new Set(outcome.successCriteria.map((criterion) => criterion.id));
    input.tasks.forEach((task, index) => {
      if (!isRecord(task) ||
        !hasText(task.questionVersionId) ||
        task.taskType !== "multiple_choice" ||
        task.evidenceType !== "selected_response" ||
        !isUniqueTextArray(task.successCriterionIds) ||
        task.successCriterionIds.length === 0) {
        errors.push(`Assessment task mapping ${index + 1} is invalid or unsupported.`);
        return;
      }
      if (questionVersionIds.has(task.questionVersionId)) {
        errors.push(`Duplicate question version mapping: ${task.questionVersionId}.`);
      }
      questionVersionIds.add(task.questionVersionId);
      if (task.successCriterionIds.some((criterionId) => !knownCriterionIds.has(criterionId))) {
        errors.push(`Assessment task mapping ${index + 1} references an unknown success criterion.`);
      }
    });
  }
  if (!hasText(input.supportedClaim)) errors.push("A bounded supported claim is required.");
  if (!isUniqueTextArray(input.excludedClaims) || input.excludedClaims.length === 0) {
    errors.push("Excluded claims must be a non-empty array of unique, non-empty strings.");
  }

  return { valid: errors.length === 0, errors };
}
