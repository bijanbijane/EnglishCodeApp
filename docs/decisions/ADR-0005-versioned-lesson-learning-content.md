# ADR-0005: Versioned lesson learning content

- Status: Accepted
- Date: 2026-11-29
- Scope: learner-facing instructional content for published lessons

## Context

The A2 Requesting Clarification slice initially exposed a server-graded MCQ assessment but no structured instructional sequence before the assessment. Keeping teaching material only in the frontend would allow it to drift from the published lesson version and would make historical attempts ambiguous if lesson content changed.

The backend already pins every attempt to an immutable `lesson_version_id`. The product roadmap requires the Learn / Practice / Apply experience to remain outcome-first, and productive practice must not be represented as scored evidence until a suitable evaluator exists.

## Decision

Add `lesson_versions.learning_content_json` as a JSON object with a forward-only migration. The pure TypeScript `LessonLearningContent` contract validates:
- one measurable learning objective;
- unique, bounded success criteria;
- unique target-language phrases with communicative function and example;
- an ordered sequence of context, input, noticing, guided practice and independent practice, with optional reflection.

Authors may provide validated learning content when creating a draft lesson version. If omitted, the new version preserves the current published version's content. Reviewer details include the draft content. Publication freezes it with the lesson version.

Public lesson reads expose only validated content from the current published version. Authenticated attempt reads join through the exact pinned lesson version and return that same content, avoiding a race between a separate lesson read and attempt creation. The raw storage column is never exposed.

Guided/independent writing or speaking prompts remain explicitly unscored and are not persisted as performance evidence. Only the existing server-evaluated MCQ assessment contributes to the current selected-response evidence.

## Alternatives considered

1. **Frontend-only lesson guide:** rejected because content would not be versioned or tied to immutable attempts.
2. **Encode the sequence in the lesson description:** rejected because it is unstructured, difficult to validate, and unsuitable for accessible stage-by-stage rendering.
3. **Create a separate learning-content service/table:** rejected as unnecessary; the lesson version is already the immutable aggregate and owns the questions.
4. **Add productive-response grading now:** rejected because no approved evaluator, rubric, provenance, access-control and retention workflow exists.

## Consequences

- One new forward-only migration is required; existing lessons default to an empty object and retain current behavior.
- Learning content is validated at authoring and read boundaries; malformed published content fails closed.
- Attempts obtain the exact instructional content associated with their pinned lesson version.
- No delayed-recall scheduler, transfer-equivalence model, mastery engine, productive-response evaluator, or adaptive decision engine is introduced by this ADR.
- The A2 seed is a synthetic local development fixture. Its review metadata does not represent a human pedagogical approval or production-ready curriculum.
