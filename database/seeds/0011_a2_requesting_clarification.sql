-- Synthetic development fixture for the first A2 clarification-selection slice.
-- This seed is not a substitute for the live author/reviewer/admin workflow and
-- must not be treated as a validated CEFR assessment or production curriculum.
PRAGMA foreign_keys = ON;

INSERT OR IGNORE INTO courses
  (id,slug,title,description,source_language,target_language,status)
VALUES
  ('course-a2-communication','a2-communication','A2 Communication Skills',
   'Short written exchanges for understanding messages and choosing contextually appropriate clarification strategies.',
   'fa','en','published');

INSERT OR IGNORE INTO lessons
  (id,course_id,slug,title,description,level,position,version,status)
VALUES
  ('a2-clarification-01','course-a2-communication','requesting-clarification',
   'Requesting Clarification in Messages',
   'Identify an appropriate clarification request when a short written message is unclear. This objective task samples recognition and selection only.',
   'A2',1,1,'published');

INSERT OR IGNORE INTO questions
  (id,lesson_id,type,prompt,options_json,answer_key,explanation,position)
VALUES
  ('a2-clarification-01-q01','a2-clarification-01','multiple_choice',
   'A colleague messages: “Please send it after the meeting.” You are not sure what “it” refers to. What is the best reply?',
   '[{"id":"a","text":"Could you clarify what you mean by “it”?"},{"id":"b","text":"Could you repeat the whole message, please?"},{"id":"c","text":"Yes, I sent it yesterday."},{"id":"d","text":"The meeting starts at two."}]',
   'a','The message is readable, but the reference of “it” is unclear. Ask specifically what the person means.',1),
  ('a2-clarification-01-q02','a2-clarification-01','multiple_choice',
   'A friend writes: “Let’s move it to Friday.” You do not know which activity they mean. Which response asks for clarification?',
   '[{"id":"a","text":"Do you mean the appointment or the dinner?"},{"id":"b","text":"Can you say that again more slowly?"},{"id":"c","text":"Friday is a good day."},{"id":"d","text":"I moved it yesterday."}]',
   'a','Offering the two possible meanings checks the unclear reference. Repetition would be useful only if the words themselves were not heard or read clearly.',2),
  ('a2-clarification-01-q03','a2-clarification-01','multiple_choice',
   'A service desk message says: “Please take it to the other office.” You do not know which office is meant. Choose the most appropriate polite reply.',
   '[{"id":"a","text":"Could you tell me which office you mean?"},{"id":"b","text":"I agree with the office."},{"id":"c","text":"I have already taken it there."},{"id":"d","text":"Please speak louder."}]',
   'a','This polite question directly asks for the missing information and fits a service-desk exchange.',3),
  ('a2-clarification-01-q04','a2-clarification-01','multiple_choice',
   'A classmate writes: “Use the second one for the report.” You cannot tell which item is “the second one”. What should you ask?',
   '[{"id":"a","text":"Which item do you mean by “the second one”?"},{"id":"b","text":"Can you repeat your message?"},{"id":"c","text":"The report is finished."},{"id":"d","text":"I used the first one."}]',
   'a','The wording is visible, but its reference is unclear. Ask which item the writer means.',4);

INSERT OR IGNORE INTO lesson_versions
  (id,lesson_id,version,title,description,level,position,status,published_at,outcome_mapping_required)
VALUES
  ('a2-clarification-01:v1','a2-clarification-01',1,
   'Requesting Clarification in Messages',
   'Identify an appropriate clarification request when a short written message is unclear. This objective task samples recognition and selection only.',
   'A2',1,'draft',NULL,1);

INSERT OR IGNORE INTO question_versions
  (id,lesson_version_id,source_question_id,question_type,prompt,options_json,answer_key,explanation,weight,position)
SELECT q.id || ':v1','a2-clarification-01:v1',q.id,q.type,q.prompt,q.options_json,q.answer_key,
       COALESCE(q.explanation,''),1,q.position
FROM questions q
WHERE q.lesson_id='a2-clarification-01'
  AND NOT EXISTS (
    SELECT 1 FROM question_versions qv
    WHERE qv.lesson_version_id='a2-clarification-01:v1'
      AND qv.source_question_id=q.id
  );



UPDATE lesson_versions
SET status='published',published_at=CURRENT_TIMESTAMP
WHERE id='a2-clarification-01:v1'
  AND status='draft'
  AND (SELECT COUNT(*) FROM question_versions WHERE lesson_version_id='a2-clarification-01:v1')=4;

UPDATE lessons
SET current_published_version_id='a2-clarification-01:v1'
WHERE id='a2-clarification-01'
  AND EXISTS (
    SELECT 1 FROM lesson_versions
    WHERE id='a2-clarification-01:v1' AND status='published'
  );

INSERT OR IGNORE INTO learning_outcomes
  (outcome_id,version,status,definition_json,created_by_user_id,published_at)
VALUES
  ('a2.reception.clarification-selection',1,'draft',
   '{"outcomeId":"a2.reception.clarification-selection","version":1,"status":"draft","primaryDomain":"reception","secondaryDomains":[],"skills":["reading"],"cefrTargets":["A2"],"capability":"Given a short written exchange containing an unclear message, select an expression that appropriately requests clarification.","observableActions":["Identify the unclear reference or information gap in a short written exchange.","Select a contextually appropriate expression that asks for the missing clarification."],"contexts":[{"purpose":"Resolve a specific information gap or ambiguity in a written exchange.","audience":"A peer, colleague, or service contact in a familiar everyday context.","medium":"Short written dialogue or message.","setting":"A brief asynchronous exchange with one clearly identifiable ambiguity.","register":"Polite neutral language appropriate to the stated relationship.","constraints":["The message is visible and readable.","The task uses plausible distractors for repetition, confirmation, answering, and unrelated responses."]}],"resourceDimensions":["pragmatic","strategic"],"successCriteria":[{"id":"identify-information-gap","description":"The scenario contains a specific information gap or ambiguity.","observableBehavior":"The learner identifies the unclear reference or missing information in the message."},{"id":"request-clarification","description":"The selected option explicitly seeks clarification of the unclear part.","observableBehavior":"The learner selects a question or expression that asks what the unclear part means."},{"id":"context-appropriate-expression","description":"The selected option is appropriate to the relationship and register stated or implied by the scenario.","observableBehavior":"The learner selects a polite expression that fits the written exchange."},{"id":"distinguish-communicative-intent","description":"The item distinguishes clarification from repetition, confirmation, answering, and unrelated responses.","observableBehavior":"The learner selects clarification rather than asking for repetition, confirming, answering without resolving ambiguity, or changing topic."},{"id":"server-scored-response","description":"The learner''s result is evaluated by the server against the published, versioned answer key.","observableBehavior":"The backend records the selected option and derives correctness from the immutable attempt snapshot."}],"evidenceRequirements":[{"type":"selected_response","minimumObservations":1,"timing":"immediate","required":true,"notes":"The first slice records item-level observations from a server-graded written-dialogue MCQ only."}],"prerequisites":[],"relatedOutcomes":[],"inferenceLimits":["Recognition and selection under the sampled written-dialogue conditions only.","Does not establish spontaneous oral clarification or real-time conversational repair.","Does not establish independent writing production.","Does not establish broad A2 proficiency, retention, transfer, or mastery."]}',
   NULL,NULL);

INSERT OR IGNORE INTO outcome_task_mappings
  (mapping_id,version,outcome_id,outcome_version,lesson_version_id,status,supported_claim,excluded_claims_json,created_by_user_id,published_at)
VALUES
  ('a2-clarification-mcq',1,'a2.reception.clarification-selection',1,'a2-clarification-01:v1','draft',
   'The learner selected a contextually appropriate clarification expression in the sampled written-dialogue multiple-choice task.',
   '["spontaneous speaking","real-time conversational repair","independent writing production","broad A2 proficiency","retention","transfer","mastery"]',
   NULL,NULL);

INSERT OR IGNORE INTO outcome_task_mapping_tasks
  (mapping_id,mapping_version,lesson_version_id,question_version_id,task_type,evidence_type,success_criterion_ids_json)
VALUES
  ('a2-clarification-mcq',1,'a2-clarification-01:v1','a2-clarification-01-q01:v1','multiple_choice','selected_response',
   '["identify-information-gap","request-clarification","distinguish-communicative-intent"]'),
  ('a2-clarification-mcq',1,'a2-clarification-01:v1','a2-clarification-01-q02:v1','multiple_choice','selected_response',
   '["identify-information-gap","request-clarification","distinguish-communicative-intent"]'),
  ('a2-clarification-mcq',1,'a2-clarification-01:v1','a2-clarification-01-q03:v1','multiple_choice','selected_response',
   '["identify-information-gap","request-clarification","context-appropriate-expression","distinguish-communicative-intent"]'),
  ('a2-clarification-mcq',1,'a2-clarification-01:v1','a2-clarification-01-q04:v1','multiple_choice','selected_response',
   '["identify-information-gap","request-clarification","distinguish-communicative-intent"]');

-- This is a pre-reviewed synthetic seed fixture, not a human approval event.
-- Keep the fixture's provenance explicit; the live API enforces role separation.
INSERT OR IGNORE INTO outcome_review_requests
  (review_request_id,mapping_id,mapping_version,outcome_id,outcome_version,submitted_by_user_id,status,reviewer_user_id,decided_at)
VALUES
  ('a2-clarification-review-v1','a2-clarification-mcq',1,
   'a2.reception.clarification-selection',1,NULL,'pending',NULL,NULL);

INSERT OR IGNORE INTO outcome_review_events
  (event_id,review_request_id,actor_user_id,event_type,metadata_json)
VALUES
  ('a2-clarification-review-submitted','a2-clarification-review-v1',NULL,'submitted',
   '{"source":"synthetic_development_seed","human_review":"not_recorded"}');

UPDATE learning_outcomes
SET status='reviewed',
    definition_json=json_set(definition_json,'$.status','reviewed')
WHERE outcome_id='a2.reception.clarification-selection'
  AND version=1 AND status='draft';

UPDATE outcome_task_mappings
SET status='reviewed'
WHERE mapping_id='a2-clarification-mcq' AND version=1 AND status='draft';

UPDATE outcome_review_requests
SET status='approved',decided_at=CURRENT_TIMESTAMP
WHERE review_request_id='a2-clarification-review-v1' AND status='pending';

INSERT OR IGNORE INTO outcome_review_events
  (event_id,review_request_id,actor_user_id,event_type,metadata_json)
VALUES
  ('a2-clarification-review-approved','a2-clarification-review-v1',NULL,'approved',
   '{"source":"synthetic_development_seed","human_review":"not_recorded"}');

UPDATE learning_outcomes
SET status='published',
    definition_json=json_set(definition_json,'$.status','published'),
    published_at=CURRENT_TIMESTAMP
WHERE outcome_id='a2.reception.clarification-selection'
  AND version=1 AND status='reviewed';

UPDATE outcome_task_mappings
SET status='published',published_at=CURRENT_TIMESTAMP
WHERE mapping_id='a2-clarification-mcq' AND version=1 AND status='reviewed';

UPDATE outcome_review_requests
SET status='published'
WHERE review_request_id='a2-clarification-review-v1' AND status='approved';

INSERT OR IGNORE INTO outcome_review_events
  (event_id,review_request_id,actor_user_id,event_type,metadata_json)
VALUES
  ('a2-clarification-review-published','a2-clarification-review-v1',NULL,'published',
   '{"source":"synthetic_development_seed","human_review":"not_recorded"}');
