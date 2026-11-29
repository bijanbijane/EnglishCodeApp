-- Local synthetic fixture upgrade for an already-published A2 v1.
-- Published v1 and mapping v1 are preserved; new attempts use v2.
-- The reviewed/published status below is fixture data, not a record of human approval.

INSERT OR IGNORE INTO lesson_versions
  (id,lesson_id,version,title,description,level,position,status,created_at,published_at,created_by_user_id,outcome_mapping_required,learning_content_json)
SELECT
  'a2-clarification-01:v2', lesson_id, 2, title, description, level, position,
  'draft', CURRENT_TIMESTAMP, NULL, NULL, outcome_mapping_required, '{}'
FROM lesson_versions
WHERE id='a2-clarification-01:v1' AND status='published'
  AND NOT EXISTS (SELECT 1 FROM lesson_versions WHERE id='a2-clarification-01:v2');

INSERT OR IGNORE INTO question_versions
  (id,lesson_version_id,source_question_id,question_type,prompt,options_json,answer_key,explanation,weight,position)
SELECT
  replace(id, ':v1', ':v2'), 'a2-clarification-01:v2', source_question_id,
  question_type, prompt, options_json, answer_key, explanation, weight, position
FROM question_versions
WHERE lesson_version_id='a2-clarification-01:v1'
  AND EXISTS (
    SELECT 1 FROM lesson_versions
    WHERE id='a2-clarification-01:v2' AND status='draft'
  );

UPDATE lesson_versions
SET learning_content_json = '{
  "schemaVersion": 1,
  "objective": "Given a short written exchange with an unclear reference or missing detail, identify the information gap and choose a polite, context-appropriate clarification question.",
  "successCriteria": [
    {"id":"identify-information-gap","description":"Identify the exact word, reference, or detail that is unclear."},
    {"id":"request-clarification","description":"Ask a focused question that requests the missing meaning or information."},
    {"id":"context-appropriate-expression","description":"Choose a polite neutral expression that fits a familiar written exchange."},
    {"id":"distinguish-communicative-intent","description":"Distinguish clarification from repetition, confirmation, answering, and unrelated replies."}
  ],
  "targetLanguage": [
    {"phrase":"Could you clarify what you mean by ...?","function":"Ask for the meaning of an unclear word or reference.","example":"Could you clarify what you mean by the second file?"},
    {"phrase":"Do you mean ... or ...?","function":"Check which of two possible meanings the writer intends.","example":"Do you mean the morning meeting or the afternoon meeting?"},
    {"phrase":"Which ... are you referring to?","function":"Ask the writer to identify one item from a group.","example":"Which document are you referring to?"},
    {"phrase":"Could you tell me which ...?","function":"Ask politely for one missing detail.","example":"Could you tell me which office you mean?"}
  ],
  "stages": [
    {
      "id":"context",
      "type":"context",
      "title":"Find the information gap",
      "instructions":"Read this message: Please send it after the meeting. The words are clear, but the reference it is not. You need to ask what the writer means before you act.",
      "example":"Please send it after the meeting. / Could you clarify what you mean by it?",
      "learnerAction":"Name the unclear part and explain what information is missing.",
      "expectedEvidence":"You can point to the unclear reference rather than asking for the whole message again."
    },
    {
      "id":"input",
      "type":"input",
      "title":"Notice useful clarification questions",
      "instructions":"Read the short exchange. Sam: Please move it to Friday. Lee: Do you mean the appointment or the team lunch? Sam: The appointment. Lee asks about the unclear reference and offers two possible meanings.",
      "example":"A: Use the second one. / B: Which item are you referring to?",
      "learnerAction":"Read both examples and match each question to the information it requests.",
      "expectedEvidence":"You can identify how a focused question helps the writer give the missing detail."
    },
    {
      "id":"noticing",
      "type":"noticing",
      "title":"Clarification is not repetition",
      "instructions":"Use a clarification question when the words are visible or audible but the meaning is unclear. Ask for repetition when you did not hear or read the words. Use confirmation when you have a likely meaning and want to check it.",
      "example":"Unclear meaning: Which office do you mean? / Did not hear: Could you repeat that, please? / Check a likely meaning: Do you mean the main office?",
      "learnerAction":"For each situation, decide whether you need clarification, repetition, or confirmation.",
      "expectedEvidence":"You can distinguish the three communicative purposes."
    },
    {
      "id":"guided-practice",
      "type":"guided_practice",
      "title":"Build a focused, polite question",
      "instructions":"Choose the phrase that asks for the missing information. Keep the question short and name the unclear part when possible. Avoid answering before the ambiguity is resolved.",
      "example":"Message: Take it to the other office. / Useful question: Could you tell me which office you mean?",
      "learnerAction":"Say or write one question for an unclear reference and one question for a missing location.",
      "expectedEvidence":"Your questions identify the missing reference or detail and use a polite neutral form."
    },
    {
      "id":"independent-practice",
      "type":"independent_practice",
      "title":"Try a new message",
      "instructions":"Imagine a classmate writes: Use the second one for the report. You cannot tell which item is meant. Write a reply that asks for the exact missing information. Then create one new everyday message with an unclear reference and write a clarification question.",
      "example":"Which item do you mean by the second one?",
      "learnerAction":"Write two original clarification questions without copying the model sentence.",
      "expectedEvidence":"Use the checklist: identify the unclear part, ask a focused question, and keep a polite tone. This is unscored practice and is not stored as assessed writing evidence."
    },
    {
      "id":"reflection",
      "type":"reflection",
      "title":"Choose a phrase to remember",
      "instructions":"Choose one target expression that feels useful in your daily messages. Think of a real situation in which you could use it.",
      "example":"Could you clarify what you mean by ...?",
      "learnerAction":"Choose one phrase and complete it with a word or detail from your own life.",
      "expectedEvidence":"You can select a phrase for a realistic communication purpose. This reflection is not a mastery or retention measure."
    }
  ]
}'
WHERE id='a2-clarification-01:v2'
  AND status='draft'
  AND learning_content_json='{}';

UPDATE lesson_versions
SET status='published', published_at=CURRENT_TIMESTAMP
WHERE id='a2-clarification-01:v2'
  AND status='draft'
  AND learning_content_json <> '{}'
  AND EXISTS (
    SELECT 1 FROM question_versions
    WHERE lesson_version_id='a2-clarification-01:v2'
  );

INSERT OR IGNORE INTO outcome_task_mappings
  (mapping_id,version,outcome_id,outcome_version,lesson_version_id,status,supported_claim,excluded_claims_json,created_by_user_id,published_at)
SELECT
  mapping_id, 2, outcome_id, outcome_version, 'a2-clarification-01:v2',
  'draft', supported_claim, excluded_claims_json, created_by_user_id, NULL
FROM outcome_task_mappings
WHERE mapping_id='a2-clarification-mcq'
  AND version=1
  AND lesson_version_id='a2-clarification-01:v1'
  AND EXISTS (
    SELECT 1 FROM lesson_versions
    WHERE id='a2-clarification-01:v2' AND status='published'
  );

INSERT OR IGNORE INTO outcome_task_mapping_tasks
  (mapping_id,mapping_version,lesson_version_id,question_version_id,task_type,evidence_type,success_criterion_ids_json)
SELECT
  mapping_id, 2, 'a2-clarification-01:v2',
  replace(question_version_id, ':v1', ':v2'),
  task_type, evidence_type, success_criterion_ids_json
FROM outcome_task_mapping_tasks
WHERE mapping_id='a2-clarification-mcq'
  AND mapping_version=1
  AND lesson_version_id='a2-clarification-01:v1'
  AND EXISTS (
    SELECT 1 FROM outcome_task_mappings
    WHERE mapping_id='a2-clarification-mcq' AND version=2
  );

UPDATE outcome_task_mappings
SET status='reviewed'
WHERE mapping_id='a2-clarification-mcq'
  AND version=2
  AND status='draft'
  AND EXISTS (
    SELECT 1 FROM learning_outcomes
    WHERE outcome_id='a2.reception.clarification-selection'
      AND version=1 AND status='published'
  )
  AND EXISTS (
    SELECT 1 FROM outcome_task_mapping_tasks
    WHERE mapping_id='a2-clarification-mcq' AND mapping_version=2
  );

UPDATE outcome_task_mappings
SET status='published', published_at=CURRENT_TIMESTAMP
WHERE mapping_id='a2-clarification-mcq'
  AND version=2
  AND status='reviewed'
  AND EXISTS (
    SELECT 1 FROM lesson_versions
    WHERE id='a2-clarification-01:v2' AND status='published'
  )
  AND EXISTS (
    SELECT 1 FROM outcome_task_mapping_tasks
    WHERE mapping_id='a2-clarification-mcq' AND mapping_version=2
  );

UPDATE lessons
SET current_published_version_id='a2-clarification-01:v2', version=2
WHERE id='a2-clarification-01'
  AND status='published'
  AND current_published_version_id <> 'a2-clarification-01:v2'
  AND EXISTS (
    SELECT 1 FROM lesson_versions
    WHERE id='a2-clarification-01:v2' AND status='published'
  )
  AND EXISTS (
    SELECT 1 FROM outcome_task_mappings
    WHERE mapping_id='a2-clarification-mcq' AND version=2 AND status='published'
  );
