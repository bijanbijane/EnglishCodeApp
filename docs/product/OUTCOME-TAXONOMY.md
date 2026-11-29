# Outcome Taxonomy and Contract Design

**Version:** 0.1  
**Status:** Taxonomy proposed for pedagogical review; initial TypeScript domain contracts and validators are implemented in `packages/learning-core/src/outcomes.ts`  
**Scope:** CEFR-informed outcome classification, observable capabilities, evidence alignment, and pilot coverage

> This document defines the learning-domain vocabulary and the shape of an outcome specification. It does not assert that all domains, skills, assessment modes, or CEFR levels are currently implemented by the backend.

## 1. Taxonomy principles

1. **Capability first:** classify what a learner can do, not the exercise format or grammar topic.
2. **Observable:** every outcome names an action that can be observed under stated conditions.
3. **Context-bound:** a claim is limited to the task, audience, medium, register, and conditions sampled.
4. **Multidimensional:** communication domain, skill, language resources, context, and CEFR reference are separate dimensions.
5. **Evidence-aligned:** do not author an outcome unless the planned evidence can observe its success criteria.
6. **Versioned and revisable:** published outcome definitions are immutable; revisions create a new version.
7. **No false equivalence:** a CEFR target, a course label, a lesson target, a task score, and a learner profile are distinct objects.

## 2. Primary communication domains

| Domain | Scope | Representative observable actions | Typical evidence |
|---|---|---|---|
| Reception | Understanding spoken, written, and audiovisual input | identify stated information; infer a supported implication; distinguish a speaker/writer's communicative purpose | selected response; constructed response; listening/reading performance |
| Production | Creating spoken or written texts for a purpose and audience | describe; narrate; explain; argue; request; summarize | constructed response; performance; rubric-scored work |
| Interaction | Co-constructing meaning with another participant, including turn-taking and repair | initiate/respond; clarify; confirm understanding; negotiate meaning; sustain an exchange | interaction performance; peer interaction; attributable turn-level evidence |
| Mediation | Enabling access to meaning across people, texts, concepts, languages, or contexts | relay key information; explain/rephrase; synthesize viewpoints; facilitate collaborative understanding | constructed response; mediation performance; peer interaction |

These domains are not mutually exclusive at the level of real communication. A task may involve more than one domain, but each assessed outcome must identify one **primary domain** and may list secondary domain links. Do not double-count one observation as independent evidence for several outcomes without an explicit attribution rule.

## 3. Skill and activity dimensions

Skills describe the principal mode through which the capability is enacted. They are not activity templates.

- **Reception:** reading, listening, audiovisual comprehension.
- **Production:** writing, speaking, extended or short-form text production.
- **Interaction:** spoken interaction, written/online interaction, collaborative exchange.
- **Mediation:** mediating a text, mediating concepts, mediating communication.

A task may combine skills. Record the skill actually sampled rather than inferring adjacent skills. For example, selecting an appropriate response in a written dialogue samples reading-mediated recognition/selection; it does not directly sample spoken interaction.

## 4. Cross-cutting language and communication resources

These dimensions qualify an outcome; they do not replace its communication domain.

| Resource dimension | Examples |
|---|---|
| Lexical | vocabulary range, sense selection, collocation, formulaic expressions |
| Grammatical | morphosyntax, clause relations, tense/aspect, modality |
| Phonological / orthographic | intelligibility-related sound features, stress/intonation, spelling, punctuation |
| Sociolinguistic | register, politeness, social distance, audience-sensitive choices |
| Pragmatic | speech acts, communicative functions, implicature, repair, coherence |
| Discourse | cohesion, organization, genre, turn organization |
| Strategic | planning, monitoring, clarification, compensation, repair strategies |
| Digital / multimodal | online interaction conventions, interpretation of multimodal cues, accessible communication choices |

Do not treat these as isolated mastery scores unless a validated construct and scoring method exist. A task can be tagged with several resource dimensions, but success criteria must state which dimension is actually being observed.

## 5. CEFR relationship

Use CEFR Companion Volume descriptors as a **reference map** for capability and context design. Store descriptor references and paraphrased internal capability statements; do not reproduce large descriptor passages or assume that a level label itself proves task validity.

Keep these fields separate:

- course target level;
- lesson target range;
- outcome descriptor references;
- task difficulty and conditions;
- learner evidence profile;
- any externally validated proficiency result.

The taxonomy covers Pre-A1 through C2 as a curriculum planning horizon. This is not a claim that the present product contains validated coverage at every level. A task labelled A2 remains a local design target until reviewed and validated.

## 6. Outcome specification (proposed shape)

An outcome should be a stable, versioned domain object with at least:

| Field | Meaning / constraint |
|---|---|
| `outcomeId`, `version` | Stable identity and immutable version |
| `status` | draft, reviewed, published, retired; state transitions governed server-side |
| `primaryDomain` | reception, production, interaction, mediation |
| `secondaryDomains` | Optional related domains; never silently double-count evidence |
| `skills` | Controlled vocabulary from the taxonomy |
| `cefrReferences` | Descriptor identifiers/source/version, not a score conversion |
| `targetRange` | Intended curriculum range, distinct from learner proficiency |
| `capability` | Concise learner-facing statement of what the learner can do |
| `observableActions` | Verbs and observable behavior under stated conditions |
| `contexts` | Audience, purpose, medium, setting, register, and relevant constraints |
| `resourceDimensions` | Controlled cross-cutting tags |
| `successCriteria` | Criterion-level, observable, predeclared requirements |
| `evidenceRequirements` | Evidence types, task conditions, timing, and attribution |
| `prerequisites` | Explicit prerequisite outcome IDs and versions |
| `relatedOutcomes` | Non-hierarchical related capabilities |
| `inferenceLimits` | What the outcome evidence cannot establish |
| `reviewMetadata` | Pedagogical/language review decisions and publication provenance |

Controlled vocabularies should be implemented as TypeScript unions or validated registries. Avoid free-form strings for primary domain, skill, evidence type, status, and relation type. Learner-facing capability and context descriptions remain authored text.

## 7. Outcome graph relationships

Do not force outcomes into a single tree. Use typed edges:

- **Prerequisite:** evidence of outcome A is required before attempting B.
- **Recommended preparation:** A may help with B but is not a gate.
- **Related outcome:** capabilities share context or resources but neither implies the other.
- **Evidence dependency:** an assessment decision for B explicitly references evidence from A; this must be justified and versioned.

Graph edges must be directed only where the relation is inherently directional, version-aware, and cycle-checked for prerequisite relationships. A related-outcome edge is not a prerequisite. Do not infer prerequisite edges from CEFR ordering alone.

## 8. Evidence alignment matrix

| Evidence type | Primary use | Minimum metadata | Inference boundary |
|---|---|---|---|
| Selected response | Recognition / constrained selection | outcome version, item/form version, options, attempt, criterion, scoring policy | Cannot establish spontaneous production or interaction |
| Constructed response | Response to a defined prompt | prompt version, response, rubric version, evaluator, criterion results | Limited to prompt, rubric, and conditions |
| Performance | Execution of a task | task conditions, medium, rubric, evaluator, timestamp | One performance is not stable retention |
| Delayed recall | Retention after a recorded delay | initial exposure/attempt, elapsed interval, parallel form, scoring policy | Does not establish transfer alone |
| Transfer | Use in a new aligned context | source task, new context, equivalence rationale, form version, criterion | Does not establish broad generalization beyond sampled contexts |
| Peer interaction | Observable contribution to an exchange | participant attribution, interaction context, turn/task evidence, rubric | Group outcome cannot be assigned to each learner automatically |
| Self-assessment | Reflection and calibration | prompt/version, learner rating, timestamp | Not independent proof of proficiency |

Evidence records must identify the outcome version, content/activity version, attempt, observed time, evaluator/provenance, criterion result, and limitations. Raw responses should be minimized and protected. Public content APIs must not expose answer keys or private evaluation data.

## 9. Pilot outcome map

### Pilot A1 — Personal introduction

- **Primary domain:** Production (planned); Reception may be a separate linked outcome.
- **Capability:** provide basic personal information and a short self-introduction for a familiar audience and purpose.
- **Potential observable actions:** state name and relevant personal details; answer predictable follow-up questions; produce a comprehensible short introduction.
- **Resource dimensions:** lexical, grammatical, discourse, pragmatic.
- **Evidence boundary:** current objective MCQ pipeline cannot demonstrate independent speaking or writing. This pilot requires a future constructed/performance evaluation path for those claims.

### Pilot A2 — Requesting clarification

- **Primary domain for the first slice:** Reception, with pragmatic/strategic resource tags.
- **Capability:** identify an appropriate clarification move when a message in a written exchange is unclear.
- **Observable actions:** distinguish a clarification request from repetition, confirmation, an unrelated answer, or a response that ignores the breakdown; select the contextually appropriate expression.
- **Context:** short written dialogue, a defined information gap or ambiguity, and plausible distractors.
- **Evidence currently feasible:** selected response through the authenticated objective attempt pipeline, with server-side grading and immutable attempt snapshot.
- **Evidence planned but not yet product-validated:** delayed recall and transfer probes using aligned parallel forms. Transfer requires a genuinely new communicative context and an explicit equivalence rationale.
- **Inference limit:** recognition/selection under sampled written-dialogue conditions only. No claim about spontaneous speaking, live conversational repair, writing production, broad A2 proficiency, or mastery.

### Pilot B1 — Expressing and supporting an opinion

- **Primary domain:** Production; Interaction is a separate linked outcome when the learner responds to another viewpoint.
- **Capability:** state a position, support it with relevant reasons/examples, and respond appropriately to a counter-view in a defined context.
- **Potential observable actions:** formulate a clear claim; provide relevant support; acknowledge or respond to a counterargument; organize a coherent short contribution.
- **Resource dimensions:** discourse, pragmatic, lexical, grammatical.
- **Evidence boundary:** selected-response items may assess recognition of argument structure, but cannot establish independent argument production or interaction. Those require rubric-governed constructed/performance evidence.

These pilot contexts test taxonomy coverage; they do not imply that all three are in the first MVP.

## 10. First A2 outcome contract (human-readable)

**Provisional ID:** `a2.reception.clarification-selection`  
**Version:** `0.1-draft`  
**Primary domain:** Reception  
**Skill:** Reading  
**Cross-cutting resources:** Pragmatic function; clarification/repair strategy  
**Target reference:** A2-informed, pending descriptor mapping and pedagogical review

**Capability:** Given a short written exchange containing an unclear message, select an expression that appropriately requests clarification.

**Success criteria (criterion-level):**
1. The scenario contains a specific information gap or ambiguity.
2. The selected option explicitly seeks clarification of the unclear part.
3. The selected option is appropriate to the relationship/register stated or implied by the scenario.
4. The item distinguishes clarification from repetition, confirmation, answering, and unrelated responses.
5. The learner's result is evaluated by the server against the published, versioned answer key.

**Evidence sequence:** initial objective attempt → delayed parallel-form attempt after a recorded interval → transfer probe with new context and justified task alignment.

**Decision boundary:** report each observation separately. Do not infer broad proficiency or mastery from this sequence without a separately specified and validated decision rule.

## 11. Implementation status and acceptance criteria

Pure TypeScript contracts exist for outcome identity/version/status, domain and skill vocabularies, CEFR targets, contexts, observable success criteria, evidence requirements, inference limits, and typed graph relations. Runtime validation covers controlled vocabularies, criterion uniqueness, evidence requirement shape, graph references, duplicate edges, and prerequisite acyclicity. `OutcomeTaskMapping` pins an exact outcome version to lesson/question version identifiers, supported MCQ/selected-response evidence, success-criterion IDs, and explicit supported/excluded claims.

The first backend integration slice is implemented locally on `main`: migration `0017_outcome_evidence_backend.sql` adds versioned outcome/mapping persistence, review/publication records, exact lesson/question ownership constraints, attempt mapping snapshots, and immutability triggers. Role-protected author/reviewer/admin routes implement the lifecycle; the learner attempt pipeline snapshots published mappings and derives item-level observations from server-graded answers. Migration `0018_versioned_lesson_learning_content.sql` adds immutable instructional content to each lesson version; the A2 Requesting Clarification v2 seed adds a staged learner sequence while preserving v1. The A2 seed is a synthetic development fixture whose review metadata is not evidence of human pedagogical approval. Its runtime outcome version is an internal persistence version, not a completed CEFR descriptor mapping or validation claim.

This first slice supports only selected-response evidence from short written-dialogue MCQs. Delayed recall, parallel-form equivalence, transfer, spontaneous speaking, independent writing, adaptive decisions, and broad proficiency/mastery claims remain unimplemented. The taxonomy's descriptor mapping, pedagogical review, and acceptance checklist below remain open.

The following review and implementation acceptance criteria remain:

- [ ] Domain, skill, resource, evidence, status, and graph-relation vocabularies are reviewed and frozen.
- [ ] Each pilot outcome has observable actions and criterion-level success criteria.
- [ ] CEFR descriptor references are checked against the selected official edition and mapped without score conversion.
- [ ] The A2 task blueprint is reviewed for construct representation, distractor quality, accessibility, and language/register appropriateness.
- [ ] Delayed and transfer forms have a documented alignment/equivalence rationale before use.
- [ ] Backend capability audit is accepted; unsupported evidence types remain unscored.
- [x] A concrete persistence gap was demonstrated; migration `0017_outcome_evidence_backend.sql` is forward-only and has only been applied to isolated local databases.
