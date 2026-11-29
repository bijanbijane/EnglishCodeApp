# Learning Product and Content Architecture

**Status:** Accepted product direction; phase 1 architecture specification.  
**Baseline:** `main` at `d66bf36e0b6102c0315ffe2415ec2ab927aa5ab7`.  
**Scope:** A1–C2, bilingual Persian/English experience, flexible three-phase lessons, text/image/audio media.  
**Implementation status:** This document specifies the target. It does not claim that the proposed generalized lesson schema, bilingual renderer, or media player has been implemented.

## 1. Product decisions

The following owner decisions are normative for product design:

| Concern | Decision |
|---|---|
| CEFR coverage | A1, A2, B1, B2, C1 and C2 are first-class product levels |
| Learner-facing languages | Bilingual Persian + English |
| Target language | English |
| Lesson experience | Three flexible top-level phases: Learn, Practice, Apply |
| Media | Text, images and audio are supported by the content model |
| Runtime | Preserve the existing Cloudflare Workers + Hono + D1 modular monolith |
| Cost | Free-first; no paid service, quota increase or paid fallback without explicit owner approval |

The existing `PRE_A1` type may remain supported for compatibility or a later product decision, but it is not part of the initial user-facing level scope.

## 2. Learning product hierarchy

Use the following logical hierarchy:

```text
Program
  └── CEFR Level
       └── Course
            └── Module
                 └── Unit
                      └── Lesson
                           ├── Learning outcomes
                           ├── Learn phase
                           ├── Practice phase
                           ├── Apply phase
                           └── Completion / mastery policy
```

Definitions:

- **Program:** A coherent learning pathway, e.g. General English.
- **Level:** A CEFR band (A1–C2); level is an outcome/complexity constraint, not a grammar topic.
- **Course:** A teachable package at one level or an explicitly declared level range.
- **Module:** A broad thematic or functional grouping within a course.
- **Unit:** A smaller sequence that develops a related set of outcomes.
- **Lesson:** The smallest independently launchable learning experience.
- **Learning outcome:** An observable learner capability, preferably expressed as a CEFR-informed can-do statement.
- **Activity:** A single learner interaction or content event inside a phase.

This is a logical catalog model, not a mandate to create one database table per noun. The current database has courses, stable lessons, immutable lesson versions and versioned questions. Before implementation, map each logical concept to the current schema and add tables only where a real query, ownership or lifecycle requirement justifies them.

## 3. CEFR and skill model

### 3.1 Levels

Support A1, A2, B1, B2, C1 and C2 throughout authoring, validation, catalog filters, analytics and progress. Do not hard-code a six-level assumption into database column widths, frontend route names or lesson IDs.

CEFR describes communicative ability. It is not a fixed grammar syllabus or a license to assign a level to a word based only on a vendor dataset. Each lesson must state its intended level and provide evidence for that alignment.

### 3.2 Skills and communicative modes

The learner-facing navigation may present the familiar four skills:

- Reading
- Listening
- Writing
- Speaking

The underlying content model must be more precise and support CEFR communicative modes:

- Reception: reading and listening
- Production: spoken and written production
- Interaction: spoken and written interaction
- Mediation: relaying, explaining, summarising or facilitating understanding

A lesson may address multiple skills. Store skill/mode tags on outcomes and activities rather than assigning exactly one skill to every lesson. Vocabulary and grammar are cross-cutting knowledge areas and should be linked to outcomes and activities, not treated as substitutes for the four skills.

## 4. Three-phase lesson experience

Every learner-facing lesson is organized into three top-level phases. The phases are stable product navigation; the activities inside them are flexible.

### 4.1 Learn

Purpose: establish context, provide comprehensible input and help the learner notice useful language.

Typical activities:

- communicative context and learning goal
- bilingual explanation or concise instruction
- dialogue, reading passage or audio input
- vocabulary and grammar in context
- examples, images, transcript and pronunciation support
- noticing questions and guided discovery

### 4.2 Practice

Purpose: build accuracy, fluency and retrieval through supported attempts.

Typical activities:

- multiple choice, gap fill, matching and ordering
- controlled transformation and error spotting
- listening/reading comprehension checks
- scaffolded writing or speaking
- hints and targeted feedback
- retrieval practice and spaced review

### 4.3 Apply

Purpose: transfer learning to a meaningful task and collect evidence of the stated outcome.

Typical activities:

- real-world reading/listening task
- short message, paragraph or form
- spoken response, role-play or dialogue
- integrated task combining skills
- rubric-based evaluation where objective grading is not valid
- mastery check and next-step recommendation

A phase may contain zero or more activities of supported types, subject to lesson publication rules. An individual lesson may emphasize one skill or integrate several. Do not force every activity type into every lesson.

### 4.4 Preserve the existing eight-stage instructional design

The existing `packages/learning-core/src/lesson-design.ts` contract defines:

1. Context
2. Input
3. Noticing
4. Guided Practice
5. Production
6. Feedback
7. Spaced Recall
8. Assessment

Do not discard this instructional sequence. Map it into the three-phase learner experience:

| Existing instructional stage | Default phase |
|---|---|
| Context | Learn |
| Input | Learn |
| Noticing | Learn |
| Guided Practice | Practice |
| Feedback | Practice, and may recur after Apply |
| Spaced Recall | Practice, scheduled across sessions |
| Production | Apply |
| Assessment | Apply |

The mapping is a default, not a rigid one-to-one constraint. Feedback and spaced recall can recur; activities can be repeated or omitted when the lesson objective does not need them. Phase order remains Learn → Practice → Apply, while the activity sequence inside each phase is authored explicitly and validated against pedagogical rules.

The current eight-stage validator remains the legacy contract until a separately tested versioned lesson-blueprint contract replaces or extends it. Do not silently weaken its existing tests.

## 5. Bilingual content contract

English is the target language. Persian is the initial support/instruction language. The model must not assume that only these two languages will ever exist.

### 5.1 Localized content

For authored learner-facing text, use a locale-keyed structure (conceptually):

```json
{
  "en": "What do you do every morning?",
  "fa": "هر روز صبح چه کار می‌کنی؟"
}
```

Rules:

- English target-language content is required wherever the learner must read, hear, produce or respond to English.
- Persian support text is optional per field and per activity; do not require a translation for every English stimulus.
- Instructions may be bilingual; the product should allow English-only immersion as an explicit lesson setting later.
- Do not store English and Persian as unrelated duplicate lesson records.
- Keep answer keys and accepted-answer rules separate from learner-visible localized text.
- Preserve directionality at render time: Persian RTL, English LTR, mixed text isolated to prevent bidirectional layout corruption.
- Translation status/provenance should be reviewable. Machine-generated translation must never be marked human-reviewed automatically.
- Locale keys should use stable language tags (e.g. `en`, `fa`) and remain extensible.

### 5.2 Language policy by CEFR level

Bilingual support is a product capability, not a requirement to translate every sentence equally at every level. The authoring contract should support an instructional-language policy per course/lesson, such as bilingual support, reduced Persian scaffolding, or English immersion. Initial defaults can be Persian-supported for A1/A2; any gradual reduction at higher levels must be a curriculum decision, not an implicit UI heuristic.

## 6. Activity and exercise model

The activity registry should be discriminated and extensible. Initial activity families:

| Family | Example types | Primary response/evidence |
|---|---|---|
| Explanation/input | text, dialogue, example, image, audio | Viewed/heard content |
| Vocabulary | flashcard, lexical set, phrase-in-context | Recall/selection/production |
| Grammar | guided discovery, transformation, error spotting | Structured or text response |
| Objective practice | multiple choice, gap fill, reorder, matching | Deterministic answer |
| Reading | passage + comprehension tasks | Objective or short text response |
| Listening | audio stimulus + transcript policy + comprehension tasks | Objective or short text response |
| Writing | short answer, message, paragraph, guided composition | Text response and rubric |
| Speaking | prompt, role-play, dialogue, spoken response | Structured evidence; human rating initially if needed |
| Review | retrieval set, spaced recall | Repeated retrieval evidence |

Existing `packages/learning-core/src/exercises.ts` already defines seven exercise kinds: multiple-choice, gap-fill, reorder, transformation, error-spotting, matching and flashcard. Reuse and extend these contracts rather than creating a parallel exercise taxonomy.

The current authoring API only accepts multiple-choice question versions. Generalized activities and response modes are a future implementation slice; do not claim that the seven pure TypeScript validators are already supported by the backend attempt API.

Every activity must declare:

- stable activity ID and type
- phase and explicit order
- relevant outcome IDs and skill/mode tags
- learner-visible prompt/instructions
- localized fields where applicable
- stimulus/media references where applicable
- response mode and validation rules
- scoring/feedback policy
- accessibility metadata and completion evidence

Authoring payloads may contain private answer-bearing fields. Candidate/public DTOs must be built from explicit allowlisted fields and must never serialize raw authoring rows.

## 7. Media architecture

The content model supports text, images and audio from the start.

Media metadata should be modeled separately from lesson prose and should include, as applicable:

- stable media ID
- media kind (image/audio)
- MIME type and byte size
- duration for audio
- locale and content description
- transcript/captions for audio when available
- alt text for images
- source, author, attribution and license
- checksum/version and publication state
- storage locator/asset key

Rules:

- Never store binary media in D1.
- Do not introduce R2 as an active dependency in this phase. The current baseline does not use R2.
- Keep the storage adapter replaceable. A later approved implementation may use private R2 objects or another explicitly approved delivery path after quota, access control, lifecycle and cost review.
- Avoid arbitrary client-supplied media URLs. Media references must resolve through published content and server-controlled access rules.
- Do not require third-party runtime APIs for core lesson playback.
- Audio must have a transcript or an explicit reason why one is pedagogically inappropriate; images need useful alt text.
- Media assets and their rights/provenance must be auditable. Free access is not equivalent to redistribution permission.

## 8. Assessment, feedback and progress invariants

Reuse the current backend learning domain where it fits.

- Backend remains authoritative for attempt ownership, answer validation, grading, score calculation and progress.
- Attempts pin immutable lesson/content and assessment-policy versions.
- Published content and its assessment keys are immutable.
- Public/candidate reads omit answer keys, hidden explanations and private scoring rules.
- Productive writing/speaking must not be forced into fake multiple-choice answers.
- Objective items may be deterministically graded by the backend.
- Writing/speaking may initially use explicit rubrics and authorized human review; no AI grading or speech recognition is assumed.
- Same-answer retries remain idempotent; conflicting duplicate submissions remain conflicts.
- Progress is derived from server-confirmed completion/evidence, not client-side percentages.
- Lesson completion and course mastery are distinct. A single MCQ score must not imply CEFR certification or mastery of a skill.
- Spaced recall scheduling must be persisted server-side if it becomes a learner feature; frontend timers alone are not authoritative.

The existing assessment architecture proposal for cumulative four-skill assessments remains separate from ordinary lesson activities. Do not overload lesson attempts to represent a multi-section cumulative exam.

## 9. Content governance

Retain the current workflow:

```text
Author draft → Submit for review → Reviewer decision → Admin publication
```

Publication gates should validate:

- level and outcome metadata
- bilingual field validity and locale correctness
- phase order and activity sequence
- supported activity and response types
- objective/skill coverage declarations
- answer-key correctness and consistency
- media references, accessibility text and rights metadata
- content source/provenance and human review status
- estimated duration and learner-facing instructions

Only published versions are learner-visible. Published versions remain immutable; edits create a new draft version. Reviewers cannot approve their own submissions. Role checks and publication authority remain server-side.

## 10. Target logical content contract (not yet a database schema)

The future content blueprint should conceptually contain:

```text
LessonBlueprint
  identity: id, slug, version
  metadata: localized title/summary, CEFR level, estimated duration
  outcomes: [can-do statement, skill/mode, evidence]
  languagePolicy: target language, support locales, immersion policy
  phases:
    - Learn: [ordered activities]
    - Practice: [ordered activities]
    - Apply: [ordered activities]
  completionPolicy: required evidence, attempts, mastery rules
  provenance: source, license, attribution, editorial review
```

This is a domain contract proposal. It must be translated into strict TypeScript types and validators first, then mapped to D1. Do not store the whole model as one opaque JSON column if it prevents safe publication, querying, indexing, access control, version pinning or efficient learner reads. Use JSON only for bounded polymorphic payloads whose shape is validated by a versioned schema.

## 11. Implementation sequence after phase 1

1. **Phase 1 — Architecture specification:** document product hierarchy, CEFR/skills, three-phase mapping, bilingual policy, activity families, media metadata, governance and security. No schema migration or runtime feature is required.
2. **Phase 2 — Domain contracts:** versioned TypeScript lesson/activity/media/localization contracts; validators; fixtures; compatibility tests with current eight-stage blueprints and seven exercise validators.
3. **Phase 3 — Persistence and API:** map contracts to current tables, add only justified forward-only D1 migrations, extend draft/review/publish and candidate-safe DTOs, preserve attempt snapshots and server grading.
4. **Phase 4 — Learner UI:** phase-based lesson player, bilingual rendering and accessible text/image/audio blocks; responsive RTL/LTR behavior.
5. **Phase 5 — Authoring UI:** structured editor, activity ordering, localization review, media metadata, preview and publication validation.
6. **Phase 6 — Three pilot lessons:** one vocabulary/lexical lesson, one grammar lesson and one integrated skill lesson; validate the full learner and author/reviewer/publisher paths before scaling content.

## 12. Phase 1 acceptance criteria

- [x] Owner decisions recorded: A1–C2, Persian/English, flexible three-phase lessons, text/image/audio.
- [x] Existing implementation inspected; current learning-core and content governance identified.
- [x] Three learner-facing phases mapped to the existing eight instructional stages without deleting the legacy contract.
- [x] Skill, localization, activity and media responsibilities documented.
- [x] Server-authoritative grading, immutable publication, provenance and Free-first constraints retained.
- [ ] Domain contracts, runtime behavior, UI and database migrations are intentionally not part of phase 1; they require their own implementation and tests.

## 13. Explicit non-goals

This phase does not create lesson content, import third-party course data, add R2/Queues/KV/AI dependencies, implement speech recognition, introduce automated writing/speaking grading, certify CEFR proficiency, rewrite the current schema, or deploy any environment.
