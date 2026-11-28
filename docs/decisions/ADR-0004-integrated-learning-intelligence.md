# ADR-0004: Integrated Learning Intelligence as the product's competitive identity

- **Status:** Accepted as product strategy; implementation remains phased and evidence-gated.
- **Date:** 2026-11-29
- **Scope:** EnglishCodeApp product direction and MVP
- **Owner approval:** This decision does not authorize paid services, plan upgrades, production changes, remote migrations, or new external providers.

## Context

EnglishCodeApp needs a differentiated position in a crowded language-learning market. Competing feature-by-feature on gamification, content volume, pronunciation AI, or social features would fragment a small team's effort and would be easy for competitors to copy.

The product direction already favors outcome-centered learning, bilingual English/Persian support, CEFR A1-C2 as a long-term scope, flexible Learn/Practice/Apply learner navigation, and evidence-based instructional design. The current architecture is a Cloudflare-first modular monolith with React/Vite, Workers/Hono, D1, and a reusable learning-core package.

The implementation baseline is not equivalent to the target product: the learning-core exercise validators validate content structure but do not mean every exercise type is supported by the backend attempt/grading API. A1 seed content is not a complete four-skill CEFR curriculum. The new evidence and adaptive decision models are not assumed to exist until implemented and tested.

## Decision

Adopt **Integrated Learning Intelligence** as the product's competitive identity, with **Evidence-Based Adaptive Learning** as the primary differentiator.

The product integrates three complementary capabilities:
1. Real-World Communication.
2. Psychology-Informed Learning.
3. Bilingual Cognitive Support.

All capabilities must serve one loop:

`Outcome → Activity → Observation → Evidence → Decision → Next Activity`

The product promise is to help learners understand what they can demonstrably do, what remains uncertain, and why a particular next activity is recommended.

## Product boundaries

- Learning Outcomes are the organizing unit for curriculum and assessment.
- Evidence must reference the exact outcome, content/activity version, attempt, timestamp, provenance, evaluator, and known limitations.
- Performance, retention, transfer, and mastery remain distinct.
- Mastery cannot be inferred from a single response, completion percentage, or self-assessment.
- Adaptive decisions in the MVP are deterministic, rule-based, versioned, explainable, and reversible.
- English remains the target language; Persian is optional, contextual scaffolding rather than mandatory line-by-line translation.
- Learn/Practice/Apply are learner-facing experience stages, not a rigid pedagogy that every activity must follow.
- No personality, intelligence, mental-health, or learning-style profiling.
- No manipulative engagement mechanics or public shaming.
- Backend remains authoritative for identity, authorization, publication, answer keys, grading, attempts, and progress.

## MVP decision

The MVP validates a narrow vertical slice rather than building a broad catalog.

Pilot contexts:
- A1: introducing oneself and exchanging personal information.
- A2: requesting information and repairing misunderstanding.
- B1: expressing an opinion, supporting it, and responding to a counter-view.

MVP includes versioned outcomes, typed activity contracts, bilingual canonical content, server-supported objective activities, text-based communicative production tasks without automated grading claims, evidence records, an explainable learner proficiency view, a small deterministic next-step policy, delayed recall, and a transfer task.

MVP excludes AI tutoring/grading, speech recognition, pronunciation scoring, audio capture/storage, paid services, payment, social feed, public leaderboards, and new Cloudflare products unless separately justified and approved.

## Architecture and data decision

- Reuse the existing modular monolith and learning-core boundaries.
- Inspect current D1 schema, migrations, API contracts, and attempt invariants before proposing schema changes.
- Prefer no migration for the first vertical slice if the existing model can represent the required data safely.
- If a migration is necessary, it must be forward-only, additive where possible, and tested in Local D1; applied migrations must never be rewritten.
- Use indexed, parameterized, bounded queries and D1 batch where transaction semantics permit.
- Keep answer keys and private grading data server-side.
- Do not add R2, Queues, KV, Durable Objects, Workers AI, a vector database, or an external analytics platform as MVP dependencies.
- Aggregate only the minimum analytics required for evaluation; define retention/deletion before collecting new learner event data.

## Free-first constraints

The strategy uses the documented Free limits as design constraints, not capacity guarantees. At the time of decision, Cloudflare documents Workers Free at 100,000 requests/day and 10 ms CPU per HTTP request; D1 Free at 5 million rows read/day, 100,000 rows written/day, 500 MB per database, 5 GB total account storage, and 50 queries per Worker invocation. D1 databases are single-threaded. Quotas and pricing must be rechecked before each milestone.

The application must:
- instrument Worker requests/CPU and D1 rows read/written/query duration;
- reduce scans through indexes and bounded pagination;
- batch related operations when safe;
- degrade optional features before core learning data;
- never automatically upgrade or silently use a paid fallback;
- fail safely when D1 quota is exhausted; no client-side fake progress;
- preserve idempotency and recoverability for important writes.

Official references:
- https://developers.cloudflare.com/workers/platform/limits/
- https://developers.cloudflare.com/d1/platform/limits/
- https://developers.cloudflare.com/d1/platform/pricing/
- https://developers.cloudflare.com/workers/platform/pricing/

## Measurement decision

The proposed North Star is **Verified Outcome Progress (VOP)**: the count of distinct outcomes for which the learner has met the versioned evidence requirements in the measurement window.

VOP is not course completion, login frequency, raw score, or self-reported confidence. It must be reported alongside insufficient-evidence and reassessment rates.

Supporting measures include delayed recall, transfer success, evidence coverage, feedback actionability, first valid evidence time, next-step comprehension, 7/28-day cohort retention, grading correctness, provenance completeness, quota utilization, and accessibility defects.

All numeric thresholds in the product strategy are provisional pilot hypotheses. No comparative efficacy or competitor superiority claim may be made until measured against a suitable baseline or comparison design.

## Consequences

### Positive
- Product differentiation is tied to learning value rather than a copyable interface feature.
- The learning model creates a coherent reason to connect curriculum, assessment, progress, and personalization.
- A narrow MVP can test the main hypothesis without paid infrastructure or AI dependencies.
- The product can grow from Telegram without making Telegram the owner of learning identity or state.

### Costs and risks
- Outcome and evidence modeling requires more upfront pedagogical and engineering rigor.
- Meaningful measurement takes longer than counting lesson completion.
- Human review may be needed for productive language tasks until a validated evaluation process exists.
- Poorly designed evidence rules could create false confidence or unfair proficiency labels.
- Free quotas limit throughput and require early instrumentation and conservative scope.

## Rejected alternatives

- **Gamification-first:** easily copied and weakly tied to demonstrated language capability.
- **AI tutor-first:** quality, privacy, provider dependency, and quota/cost are not yet justified.
- **Content-volume-first:** increases production and governance cost without proving learning transfer.
- **Pronunciation-specialist-first:** competes directly with established specialist products and narrows the product.
- **All-in-one feature expansion:** fragments resources and delays validation of the core differentiator.

## Rollout gates

1. Learning Science Foundation and Evidence Register.
2. Outcome taxonomy and pilot success criteria.
3. Evidence and assessment contracts.
4. One tested vertical slice using the existing backend attempt pipeline.
5. Three pilot lessons with delayed recall and transfer.
6. Controlled cohort measurement and quota review.
7. Expansion only when evidence supports it.

## Approval boundary

This ADR approves product direction and a documentation/implementation plan only. It does not approve a production deployment, remote migration, production data/configuration change, secret mutation, paid Cloudflare plan, paid provider, or billable fallback. Each such action requires separate explicit approval.
