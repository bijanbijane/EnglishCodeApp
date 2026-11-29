export const LESSON_CONTENT_STAGE_TYPES = [
  "context",
  "input",
  "noticing",
  "guided_practice",
  "independent_practice",
  "reflection",
] as const;

export type LessonContentStageType = (typeof LESSON_CONTENT_STAGE_TYPES)[number];

export interface LessonLearningContent {
  schemaVersion: 1;
  objective: string;
  successCriteria: Array<{
    id: string;
    description: string;
  }>;
  targetLanguage: Array<{
    phrase: string;
    function: string;
    example: string;
  }>;
  stages: Array<{
    id: string;
    type: LessonContentStageType;
    title: string;
    instructions: string;
    example?: string;
    learnerAction: string;
    expectedEvidence: string;
  }>;
}

export interface LessonLearningContentValidation {
  valid: boolean;
  errors: string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function nonEmptyString(value: unknown, maxLength: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= maxLength;
}

export function validateLessonLearningContent(
  value: unknown,
): LessonLearningContentValidation {
  const errors: string[] = [];
  if (!isRecord(value)) return { valid: false, errors: ["Learning content must be an object."] };
  if (value.schemaVersion !== 1) errors.push("Learning content schemaVersion must be 1.");
  if (!nonEmptyString(value.objective, 500)) errors.push("A learning objective of at most 500 characters is required.");

  const criteria = value.successCriteria;
  if (!Array.isArray(criteria) || criteria.length < 2 || criteria.length > 8) {
    errors.push("Learning content requires between 2 and 8 success criteria.");
  } else {
    const ids = new Set<string>();
    for (const [index, item] of criteria.entries()) {
      if (!isRecord(item) || !/^[a-z0-9][a-z0-9-]{1,63}$/.test(String(item.id ?? "")) ||
          !nonEmptyString(item.description, 300)) {
        errors.push(`Success criterion ${index + 1} is invalid.`);
        continue;
      }
      if (ids.has(item.id as string)) errors.push(`Duplicate success criterion ID: ${item.id}.`);
      ids.add(item.id as string);
    }
  }

  const targetLanguage = value.targetLanguage;
  if (!Array.isArray(targetLanguage) || targetLanguage.length < 2 || targetLanguage.length > 10) {
    errors.push("Learning content requires between 2 and 10 target-language items.");
  } else {
    const phrases = new Set<string>();
    for (const [index, item] of targetLanguage.entries()) {
      if (!isRecord(item) || !nonEmptyString(item.phrase, 120) ||
          !nonEmptyString(item.function, 200) || !nonEmptyString(item.example, 300)) {
        errors.push(`Target-language item ${index + 1} is invalid.`);
        continue;
      }
      const key = item.phrase.trim().toLocaleLowerCase("en");
      if (phrases.has(key)) errors.push(`Duplicate target-language phrase: ${item.phrase}.`);
      phrases.add(key);
    }
  }

  const stages = value.stages;
  const expectedTypes = [
    "context", "input", "noticing", "guided_practice", "independent_practice",
  ];
  if (!Array.isArray(stages) || stages.length < 5 || stages.length > 6) {
    errors.push("Learning content requires five core stages and an optional reflection stage.");
  } else {
    const ids = new Set<string>();
    for (const [index, item] of stages.entries()) {
      if (!isRecord(item) || !/^[a-z0-9][a-z0-9-]{1,63}$/.test(String(item.id ?? "")) ||
          !LESSON_CONTENT_STAGE_TYPES.includes(item.type as LessonContentStageType) ||
          !nonEmptyString(item.title, 100) ||
          !nonEmptyString(item.instructions, 1500) ||
          !nonEmptyString(item.learnerAction, 500) ||
          !nonEmptyString(item.expectedEvidence, 500) ||
          (item.example !== undefined && !nonEmptyString(item.example, 500))) {
        errors.push(`Learning stage ${index + 1} is invalid.`);
        continue;
      }
      if (ids.has(item.id as string)) errors.push(`Duplicate learning stage ID: ${item.id}.`);
      ids.add(item.id as string);
    }
    const actualTypes = stages.map((stage) => isRecord(stage) ? stage.type : null);
    if (expectedTypes.some((type, index) => actualTypes[index] !== type) ||
        (stages.length === 6 && actualTypes[5] !== "reflection")) {
      errors.push("Learning stages must follow context, input, noticing, guided practice, independent practice, then optional reflection.");
    }
  }

  return { valid: errors.length === 0, errors };
}
