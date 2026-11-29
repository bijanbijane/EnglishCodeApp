import { describe, expect, it } from "vitest";
import { validateLessonLearningContent, type LessonLearningContent } from "../../../packages/learning-core/src/lesson-content";

const validContent: LessonLearningContent = {
  schemaVersion: 1,
  objective: "Identify an unclear reference and choose a polite clarification question.",
  successCriteria: [
    { id: "identify-gap", description: "Identify the unclear reference." },
    { id: "ask-focused-question", description: "Ask for the missing meaning." },
  ],
  targetLanguage: [
    { phrase: "Could you clarify ...?", function: "Ask for meaning.", example: "Could you clarify what you mean by it?" },
    { phrase: "Do you mean ...?", function: "Check two possible meanings.", example: "Do you mean the meeting or the lunch?" },
  ],
  stages: [
    { id: "context", type: "context", title: "Find the gap", instructions: "Read the unclear message.", learnerAction: "Name the unclear part.", expectedEvidence: "You can point to the missing information." },
    { id: "input", type: "input", title: "Read a model", instructions: "Read the short exchange.", example: "Which office do you mean?", learnerAction: "Match the question to the missing detail.", expectedEvidence: "You identify the requested detail." },
    { id: "noticing", type: "noticing", title: "Compare purposes", instructions: "Compare clarification with repetition.", learnerAction: "Choose the correct communicative purpose.", expectedEvidence: "You distinguish clarification from repetition." },
    { id: "guided-practice", type: "guided_practice", title: "Practise a question", instructions: "Build a focused question.", learnerAction: "Write one polite question.", expectedEvidence: "The question asks for the missing meaning." },
    { id: "independent-practice", type: "independent_practice", title: "Try a new context", instructions: "Write a new clarification question.", learnerAction: "Create a new example.", expectedEvidence: "You self-check the target criteria." },
  ],
};

describe("versioned lesson learning content contract", () => {
  it("accepts a complete instructional sequence", () => {
    expect(validateLessonLearningContent(validContent)).toEqual({ valid: true, errors: [] });
  });

  it("rejects a missing instructional stage", () => {
    expect(validateLessonLearningContent({
      ...validContent,
      stages: validContent.stages.slice(0, 4),
    }).valid).toBe(false);
  });

  it("rejects out-of-order stages", () => {
    expect(validateLessonLearningContent({
      ...validContent,
      stages: [validContent.stages[1], validContent.stages[0], ...validContent.stages.slice(2)],
    }).errors).toContain(
      "Learning stages must follow context, input, noticing, guided practice, independent practice, then optional reflection.",
    );
  });

  it("rejects duplicate criteria and duplicate target phrases", () => {
    const result = validateLessonLearningContent({
      ...validContent,
      successCriteria: [validContent.successCriteria[0], validContent.successCriteria[0]],
      targetLanguage: [validContent.targetLanguage[0], validContent.targetLanguage[0]],
    });
    expect(result.valid).toBe(false);
    expect(result.errors.some((error) => error.includes("Duplicate success criterion ID"))).toBe(true);
    expect(result.errors.some((error) => error.includes("Duplicate target-language phrase"))).toBe(true);
  });

  it("rejects unsupported schema versions and malformed fields", () => {
    const result = validateLessonLearningContent({
      ...validContent,
      schemaVersion: 2,
      objective: " ",
    });
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("Learning content schemaVersion must be 1.");
  });
});
