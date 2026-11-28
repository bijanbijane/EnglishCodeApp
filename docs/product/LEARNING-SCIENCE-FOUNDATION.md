# Learning Science Foundation

**Status:** Design foundation v0.1 — evidence-informed, not yet validated as a product intervention  
**Date:** 29 November 2026  
**Scope:** Instructional design, learning outcomes, assessment boundaries, and the first A2 vertical slice

> This document records what the product may reasonably design around. It does not claim that EnglishCodeApp has demonstrated learning gains, mastery, CEFR proficiency, or causal impact. Every product intervention remains a hypothesis until evaluated in the intended learner population and use context.

## 1. Product learning thesis

EnglishCodeApp is an **outcome-centered, evidence-based, adaptive learning platform**. Its instructional loop is:

`Learning Outcome → Activity → Observation → Evidence → Decision → Next Activity`

A learner should be able to understand:
- what they are trying to do;
- why a task is relevant to that outcome;
- what observable performance is being assessed;
- what the available evidence does and does not support;
- why the next activity is being recommended.

The platform must not convert activity completion, time-on-task, streaks, confidence, or one successful answer into claims of proficiency.

## 2. Design commitments

### 2.1 Outcome alignment before activity selection

1. Define a capability in terms of observable action in a meaningful context.
2. State success criteria before authoring the activity.
3. Select activity and evidence types that can actually observe those criteria.
4. Align instruction, practice, and assessment without making the final assessment a verbatim copy of practice.
5. Record the scope and limitations of every inference.

A lesson is not a sequence of attractive exercises with a CEFR label. It is a designed opportunity to develop and observe one or more capabilities.

### 2.2 Retrieval practice

Ask learners to retrieve previously encountered language or meaning rather than relying exclusively on rereading or recognition. Retrieval can be supported with cues, feedback, and graduated difficulty.

**Product implication:** use short, low-stakes retrieval opportunities after initial instruction and at later sessions. Start with the retrieval formats supported by the backend. Do not treat successful multiple-choice recognition as proof of spontaneous production.

### 2.3 Distributed practice and delayed recall

Distribute practice across time. The interval should be related to the intended retention horizon, prior performance, and practical opportunity to return. There is no evidence-based universal schedule that can be applied to every learner and every language item.

**Product implication:** record the actual delay between learning and reassessment. Distinguish immediate performance from delayed recall. Initially use a transparent, conservative schedule and evaluate it; do not label a fixed schedule “optimal” without testing.

### 2.4 Interleaving and discrimination

Mix related but confusable forms or communicative choices when the learner has enough initial understanding to compare them. Interleaving is not random mixing and should not be used to create unnecessary cognitive burden.

**Product implication:** use contrastive items where the learner must discriminate between communicative intentions, register, or form. Provide feedback that explains the relevant distinction. Measure whether the task elicits the intended discrimination.

### 2.5 Comprehensible input, noticing, and form–meaning mapping

Learners need meaningful exposure to language in context, with enough support to understand the communicative situation and notice relevant form–meaning relationships.

**Product implication:** present a clear context and concise model input before asking for a decision. Highlight only the language features relevant to the outcome. Avoid turning every lesson into decontextualized grammar explanation.

### 2.6 Output, interaction, and mediation

Language use includes reception, production, interaction, and mediation. Real interaction involves responding to another person's contribution; mediation includes helping construct or convey meaning across people, texts, languages, or contexts.

**Product implication:** the long-term curriculum should cover all four modes. However, the current A2 slice is restricted to an objective written-dialogue selection task because that is the assessment route currently supported. It cannot establish speaking ability, spontaneous writing, conversational fluency, or mediation competence.

### 2.7 Feedback

Feedback should be timely enough to support correction, specific to the success criterion, and actionable. It should distinguish the observed response from the interpretation of the response. Explanations should not disclose answer keys before the learner has made the relevant attempt.

**Product implication:** for objective tasks, report the selected response, whether it met the criterion, and a concise rationale. Avoid generic praise, unsupported diagnosis, and feedback that reveals private answer keys in public content responses.

### 2.8 Cognitive load and guided support

Manage avoidable complexity in instructions, layout, simultaneous information, and task demands. Worked examples and guided practice can support novices; support should be reduced as the learner becomes able to perform independently.

**Product implication:** show one clear communicative goal at a time, keep instructions concise, and progressively remove hints. Do not equate visual simplicity with low cognitive load or assume one layout works for every learner.

### 2.9 Autonomy, competence, and relatedness

Support learner choice where it does not undermine the learning goal, provide interpretable progress signals, and create respectful opportunities for social learning. Motivation frameworks guide experience design; they are not diagnostic tools for profiling an individual learner.

**Product implication:** offer bounded choices of context or practice route, explain why an activity is recommended, and avoid manipulative streak pressure, shame, or fabricated urgency. Do not infer personality, motivation type, or psychological traits from clickstream data.

### 2.10 CEFR as a descriptive reference, not a score generator

Use CEFR Companion Volume descriptors to inform curriculum coverage and task design. Treat CEFR levels as broad reference descriptions, not as a label that can be inferred from a handful of app questions.

**Product implication:** store course target, lesson target, and learner evidence profile separately. Map a task to specific descriptor-informed capabilities and contexts. Never convert an MCQ percentage into an A1–C2 certification claim.

## 3. Outcome and evidence architecture

### 3.1 Outcome definition

Each outcome should be versioned and contain:
- stable `outcomeId` and version;
- communication mode/domain and skill;
- CEFR descriptor references and intended target range;
- capability statement;
- observable actions;
- context and task conditions;
- explicit success criteria;
- prerequisites and related outcomes;
- required evidence types;
- known exclusions and inference limits.

Success criteria must describe observable performance, not internal states such as “understands well” or “knows the grammar.”

### 3.2 Evidence record

An evidence record should be traceable to:
- learner and authenticated owner context;
- outcome ID/version;
- content and activity version;
- attempt ID and idempotency identity;
- observation timestamp;
- task conditions and relevant form/version;
- raw response or protected response reference, subject to minimization;
- criterion-level evaluation and evaluator identity/type;
- provenance, uncertainty, and limitations.

Do not persist unnecessary personal data. Do not expose answer keys or private evaluation data through public content endpoints.

### 3.3 Evidence categories

| Category | What it can support | What it cannot establish alone |
|---|---|---|
| Selected response | Recognition or selection under the tested conditions | Spontaneous production, conversation, broad mastery |
| Constructed response | Performance against a defined prompt/rubric | General ability beyond prompt and rubric scope |
| Performance | Execution of a task under observed conditions | Stable retention without delayed evidence |
| Delayed recall | Retention after a recorded interval | Transfer to a new context by itself |
| Transfer | Applying a capability to a suitably new, aligned task | Broad generalization beyond sampled contexts |
| Peer interaction | Observable contribution within a particular interaction | Individual proficiency without attribution and rubric |
| Self-assessment | Learner reflection and metacognitive calibration | Independent proof of proficiency or mastery |

### 3.4 Keep four claims separate

- **Performance:** what happened in this task, under these conditions.
- **Retention:** whether relevant performance remains after a specified delay.
- **Transfer:** whether the capability is demonstrated in a new but aligned context.
- **Mastery:** a broader, criterion-based conclusion requiring multiple appropriate observations, contexts, occasions, and a defensible decision rule.

A product UI and data model must not collapse these claims into one percentage or badge.

## 4. Assessment validity and inference rules

1. Specify the construct before selecting the item format.
2. Avoid construct underrepresentation: an MCQ cannot measure all dimensions of a communicative capability.
3. Avoid construct-irrelevant variance: confusing instructions, inaccessible presentation, irrelevant vocabulary, or device constraints must not dominate the result.
4. Use parallel forms when comparing practice and delayed/transfer performance; forms must be aligned in target, difficulty, cueing, response demands, and scoring.
5. Define the qualifying criterion before inspecting cohort outcomes.
6. Preserve insufficient evidence as a valid state; do not force a mastery decision.
7. Report evidence coverage and missing follow-up separately from learner performance.
8. Do not use one cut score across unlike tasks without a validated linking method.
9. Keep evaluator reliability and rubric version visible for constructed/performance evidence.
10. Do not claim that an intervention caused improvement without an appropriate comparison design and analysis.

## 5. First vertical slice: A2 — Requesting Clarification

### Intended capability

In a written dialogue, the learner identifies or selects a contextually appropriate expression for requesting clarification when a message is unclear.

### Permitted inference

The slice may report evidence of **recognition/selection of clarification strategies in the sampled written-dialogue task conditions**.

It must not claim:
- spontaneous oral clarification;
- conversational repair under real-time pressure;
- independent written production;
- broad A2 proficiency;
- mastery of interaction or mediation.

### Instructional sequence

1. **Context:** a short, plausible written exchange with a specific communication breakdown.
2. **Input:** a model exchange that demonstrates an appropriate clarification move.
3. **Noticing:** identify the communicative purpose and the difference between clarification, repetition, confirmation, and unrelated responses.
4. **Guided practice:** objective items with controlled support and explanatory feedback.
5. **Practice:** new examples through the existing authenticated objective attempt pipeline.
6. **Delayed recall:** a parallel-form task after a recorded interval, without simply repeating the same item.
7. **Transfer probe:** a new communicative context and wording, matched to the target and difficulty; do not call it transfer unless equivalence is justified.
8. **Decision:** a versioned rule selects continue/practice/review/reassess based on criterion-level evidence and its limitations.

### Technical boundary

The learning-core package has validators for multiple exercise structures, but validation is not equivalent to backend submission, publication, or grading support. The first slice must use only the objective authoring, publication, attempt, and server-grading path confirmed by backend inspection. Do not implement free-text scoring, speaking assessment, or new exercise submission endpoints as part of this slice.

## 6. Adaptive decision policy

A learning decision must be explainable and reversible. Store:
- decision type: `continue | practice | review | remediate | reassess`;
- policy ID and version;
- evidence IDs considered;
- rationale tied to explicit criteria;
- uncertainty/insufficient-evidence state;
- decision timestamp.

The policy must not infer a stable learner trait from sparse performance. Conflicting, stale, or incomplete evidence should lower confidence and may trigger reassessment rather than a stronger claim.

## 7. Evaluation protocol before efficacy claims

Before setting numerical targets:
1. Freeze the outcome definition, success criterion, eligible population, and denominator.
2. Define the task forms, scoring key/rubric, accessibility requirements, and administration conditions.
3. Establish baseline performance and missing-data handling.
4. Predefine immediate, delayed, and transfer measurement points.
5. Specify the analysis plan, including uncertainty intervals and subgroup reporting where sample size and privacy permit.
6. Separate usability testing from learning-effectiveness evaluation.
7. Use a comparison design appropriate to the claim; avoid causal language for uncontrolled before/after observations.
8. Document deviations, attrition, and incomplete evidence.

Five to ten learners may reveal usability problems; that sample is not an efficacy trial. No numeric efficacy threshold is adopted in this document.

## 8. Explicit anti-patterns

Do not use:
- learning styles or fixed learner-type labels;
- left-brain/right-brain claims;
- dopamine explanations for ordinary engagement or habit;
- personality, health, or psychological profiling from learning telemetry;
- streaks or gamification as proxies for learning;
- raw completion or time-on-task as mastery;
- one MCQ score as CEFR placement or certification;
- an LLM-generated score as validated assessment without a defined evaluator, rubric, provenance, and validation;
- “personalized” recommendations that cannot explain the evidence and policy behind them.

## 9. Review and change control

This foundation is versioned. A change to an instructional claim should include:
- the claim being changed;
- new evidence and source quality;
- population/task/outcome applicability;
- implementation impact;
- risks and unresolved uncertainty;
- a decision record.

The Evidence Register in `docs/product/LEARNING-SCIENCE-EVIDENCE-REGISTER.md` is the traceable source ledger. A source being listed does not mean every finding is adopted as a product rule.

## 10. Core references

- Agarwal, Nunes & Blunt (2021), retrieval practice in authentic classrooms: https://doi.org/10.1007/s10648-021-09595-9
- Kim & Webb (2022), spaced practice in second-language learning: https://doi.org/10.1111/lang.12479
- Ruitenburg et al. (2026), retrieval, spacing, and interleaving in authentic classrooms: https://doi.org/10.1007/s10648-026-10225-5
- Cepeda et al. (2006), distributed practice meta-analysis: https://doi.org/10.1037/0033-2909.132.3.354
- Bryfonski & McKay (2019), TBLT implementation meta-analysis: https://doi.org/10.1177/1362168817744389
- Wang et al. (2024), SDT-based educational interventions meta-analysis: https://doi.org/10.1016/j.lmot.2024.102015
- Council of Europe (2020), CEFR Companion Volume: https://book.coe.int/en/education-and-modern-languages/8150-common-european-framework-of-reference-for-languages-learning-teaching-assessment-companion-volume.html
- Council of Europe, CEFR descriptors: https://www.coe.int/en/web/common-european-framework-reference-languages/cefr-descriptors
- Council of Europe, mediation: https://www.coe.int/en/web/common-european-framework-reference-languages/mediation
- van Gog, Paas & Sweller (2010), cognitive load theory and worked examples: https://doi.org/10.1007/s10648-010-9145-4
