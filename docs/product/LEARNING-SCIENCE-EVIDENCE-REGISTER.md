# Learning Science Evidence Register

**Version:** 0.1  
**Date:** 29 November 2026  
**Purpose:** Maintain a traceable ledger from research claims to product decisions.  
**Status:** Initial evidence scan; not a systematic review and not a completed evidence synthesis.

## 1. How to read this register

Evidence is assessed for the specific claim and intended application, not by journal prestige or study design label alone.

### Confidence labels

- **High (for the narrow claim):** multiple consistent syntheses or an authoritative descriptive standard directly supports the narrow statement. This does not imply high confidence in product-specific impact.
- **Moderate:** credible synthesis or framework supports the direction, but population, intervention, outcome, or context differs from our use.
- **Limited:** theoretical, indirect, heterogeneous, or insufficient evidence for the proposed product inference.
- **Not an efficacy claim:** descriptive standards or design frameworks that define constructs but do not test whether our intervention works.

A claim may be strong for memory retention in classroom settings and still be only moderate for a specific EnglishCodeApp activity.

## 2. Evidence ledger

| ID | Claim / source | Evidence type and scope | Finding relevant to design | Applicability and limitations | Confidence |
|---|---|---|---|---|---|
| LS-01 | Agarwal, Nunes & Blunt (2021), [Retrieval Practice Consistently Benefits Student Learning](https://doi.org/10.1007/s10648-021-09595-9) | Systematic review; 50 classroom experiments, 5,374 learners | Retrieval practice showed benefits across many classroom settings and outcome/test formats | Only 6% of experiments were conducted in non-WEIRD countries; not specific to adult Persian-speaking English learners or this app | High for classroom retrieval as a broad strategy; moderate for our target population |
| LS-02 | Kim & Webb (2022), [Effects of Spaced Practice on Second Language Learning](https://doi.org/10.1111/lang.12479) | L2 meta-analysis; 98 effect sizes, 48 experiments, N=3,411 | Spaced practice had a medium-to-large effect; longer spacing outperformed shorter spacing on delayed tests; equal and expanding schedules were statistically equivalent | Effects varied with target, sessions, practice/activity type, feedback timing, and retention interval; no universal schedule follows | High for the narrow L2 spacing claim; moderate for schedule selection |
| LS-03 | Ruitenburg et al. (2026), [Retrieval, Distributed and Interleaved Practice in Authentic Classrooms](https://doi.org/10.1007/s10648-026-10225-5) | Three-level meta-analysis; 233 effect sizes, 53 studies, N=7,303; published 2006–2024 | Mean effects: retrieval g=.37, spacing g=.20, interleaving g=.40; moderators varied by knowledge, test format, outcome, retention interval, and feedback | Primary/secondary classroom evidence, not language-app validation; substantial context dependence; interleaving benefit moderated by feedback | High for the reviewed classroom averages; moderate for EnglishCodeApp design transfer |
| LS-04 | Cepeda et al. (2006), [Distributed Practice in Verbal Recall Tasks](https://doi.org/10.1037/0033-2909.132.3.354) | Quantitative synthesis; 839 assessments across 317 experiments in 184 articles | Optimal spacing depends jointly on interstudy interval and intended retention interval | Broad verbal recall literature; not a ready-made algorithm for scheduling English practice | High for interval dependence; limited for a specific adaptive formula |
| LS-05 | Bryfonski & McKay (2019), [TBLT Implementation and Evaluation](https://doi.org/10.1177/1362168817744389) | Meta-analysis of 52 long-term TBLT implementation studies | Reported overall positive effect across varied L2 learning outcomes; task-based programs warrant serious consideration | Program-level implementations are heterogeneous; pooled effect must not be interpreted as expected effect size for a mobile app or one task | Moderate for TBLT as a program approach; limited for app-specific effect |
| LS-06 | Council of Europe (2020), [CEFR Companion Volume](https://book.coe.int/en/education-and-modern-languages/8150-common-european-framework-of-reference-for-languages-learning-teaching-assessment-companion-volume.html) and [descriptors](https://www.coe.int/en/web/common-european-framework-reference-languages/cefr-descriptors) | Authoritative framework and illustrative descriptors | Provides updated, action-oriented descriptors across reception, production, interaction, mediation, online interaction, and plurilingual/pluricultural competence | Descriptive reference, not a learning intervention or a score-conversion formula; local task mapping and validation remain necessary | Not an efficacy claim; authoritative for construct/curriculum reference |
| LS-07 | Council of Europe, [Mediation](https://www.coe.int/en/web/common-european-framework-reference-languages/mediation) | Official construct explanation | Mediation concerns creating/conveying meaning and enabling communication across linguistic/cultural barriers, often collaboratively | Supports domain taxonomy and future curriculum coverage; does not validate an app's mediation assessment | Not an efficacy claim; authoritative construct reference |
| LS-08 | Wang et al. (2024), [SDT-based Interventions in Education](https://doi.org/10.1016/j.lmot.2024.102015) | Systematic review of 36 interventions; meta-analysis using 137 effect sizes from 31 studies, N=9,433 | Findings support autonomy and competence; effects on relatedness were not consistently significant across designs | Educational interventions vary in provider, design, and context; does not justify psychological profiling or manipulative engagement design | Moderate for need-supportive design principles; limited for feature-level effects |
| LS-09 | van Gog, Paas & Sweller (2010), [Cognitive Load Theory](https://doi.org/10.1007/s10648-010-9145-4) | Review/special issue overview on CLT advances, worked examples, animations, measurement | Worked examples and sequencing between examples and problem solving are relevant to cognitive skill acquisition | Older overview and not language-specific; instructional effects depend on prior knowledge and task structure | Moderate for design rationale; limited for specific UI prescriptions |
| LS-10 | Cambridge University Press (2021), [Interactionist Approach to Corrective Feedback](https://doi.org/10.1017/9781108589789.003) | Scholarly handbook chapter | Reviews input-providing and output-prompting feedback and their proposed roles in L2 development | Chapter overview, not a single effect estimate; feedback type, timing, learner, task, and context matter | Moderate for theoretical design rationale; task-level validation required |

## 3. Product decisions linked to evidence

| Product decision | Evidence links | Decision | Guardrail |
|---|---|---|---|
| Include retrieval opportunities | LS-01, LS-02, LS-03 | Adopt | Match retrieval format to target; feedback and task conditions matter |
| Schedule delayed practice | LS-02, LS-04 | Adopt with evaluation | Do not hardcode a universal “optimal” interval |
| Use interleaving selectively | LS-03 | Conditional | Interleave related items after initial orientation; include explanatory feedback |
| Use authentic communicative tasks | LS-05, LS-06 | Adopt as curriculum principle | TBLT meta-analysis does not predict app-specific gains |
| Cover four CEFR communication modes | LS-06, LS-07 | Adopt as domain model | Current MVP supports only a narrow objective subset |
| Provide autonomy/competence support | LS-08 | Adopt as experience principle | No learner psychological/personality profiling |
| Use worked examples and fade support | LS-09 | Adopt cautiously | Check prior knowledge and avoid over-guidance |
| Design corrective feedback by target | LS-10 | Adopt for future task design | No generic feedback formula; validate task-specific effect |

## 4. Open evidence questions

1. Which retrieval formats best support communicative-function selection versus productive use for adult L2 learners?
2. What delayed interval is practical and informative for the A2 clarification task?
3. How can parallel MCQ forms be equated for difficulty, cueing, distractor quality, and target coverage?
4. What evidence is required before an objective recognition result can inform a broader proficiency profile?
5. Which accessibility and device constraints create construct-irrelevant variance in Telegram Mini App assessments?
6. How should the product report incomplete follow-up and missing evidence without penalizing learners?
7. What evaluator design, rubric, and inter-rater process are needed before scored writing/speaking/interaction?
8. Which outcomes and subgroups can be evaluated responsibly with the small pilot sample likely available initially?

## 5. Evidence review workflow

For every new source:
1. Record full citation, DOI/official URL, publication date, and source type.
2. Record population, context, intervention/exposure, comparator, outcomes, sample, and effect estimate where available.
3. Identify heterogeneity, risk of bias, publication bias, and geographic/population representation.
4. Rate directness to the exact product claim.
5. State the narrowest defensible claim and the inference that is explicitly prohibited.
6. Link the source to a product decision, or mark it as background only.
7. Revisit the entry when stronger or contradictory evidence appears.

This register is an initial curated scan, not a preregistered systematic review. Before a public efficacy claim, perform a scoped literature review and document search strategy, inclusion criteria, quality appraisal, and synthesis protocol.
