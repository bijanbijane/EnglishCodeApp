PRAGMA foreign_keys = ON;

-- A lesson version can opt into requiring a published outcome mapping.
-- Legacy lesson versions remain unaffected by the default value.
ALTER TABLE lesson_versions
  ADD COLUMN outcome_mapping_required INTEGER NOT NULL DEFAULT 0
  CHECK (outcome_mapping_required IN (0, 1));

-- Composite parent keys make lesson/version ownership enforceable by SQLite,
-- rather than relying only on application queries.
CREATE UNIQUE INDEX IF NOT EXISTS idx_question_versions_id_lesson
  ON question_versions(id, lesson_version_id);

CREATE UNIQUE INDEX IF NOT EXISTS idx_lesson_attempts_id_version
  ON lesson_attempts(id, lesson_version_id);

CREATE TABLE IF NOT EXISTS learning_outcomes (
  outcome_id TEXT NOT NULL,
  version INTEGER NOT NULL CHECK (version > 0),
  status TEXT NOT NULL CHECK (status IN ('draft','reviewed','published','retired')),
  definition_json TEXT NOT NULL CHECK (json_valid(definition_json) AND json_type(definition_json) = 'object'),
  created_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  published_at TEXT,
  PRIMARY KEY (outcome_id, version),
  CHECK (status <> 'published' OR published_at IS NOT NULL),
  CHECK (status <> 'draft' OR published_at IS NULL)
);

CREATE INDEX IF NOT EXISTS idx_learning_outcomes_status
  ON learning_outcomes(status, outcome_id, version DESC);

CREATE TABLE IF NOT EXISTS outcome_task_mappings (
  mapping_id TEXT NOT NULL,
  version INTEGER NOT NULL CHECK (version > 0),
  outcome_id TEXT NOT NULL,
  outcome_version INTEGER NOT NULL CHECK (outcome_version > 0),
  lesson_version_id TEXT NOT NULL REFERENCES lesson_versions(id) ON DELETE RESTRICT,
  status TEXT NOT NULL CHECK (status IN ('draft','reviewed','published','retired')),
  supported_claim TEXT NOT NULL CHECK (length(trim(supported_claim)) BETWEEN 1 AND 500),
  excluded_claims_json TEXT NOT NULL
    CHECK (json_valid(excluded_claims_json) AND json_type(excluded_claims_json) = 'array' AND json_array_length(excluded_claims_json) > 0),
  created_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  published_at TEXT,
  PRIMARY KEY (mapping_id, version),
  FOREIGN KEY (outcome_id, outcome_version)
    REFERENCES learning_outcomes(outcome_id, version) ON DELETE RESTRICT,
  UNIQUE (mapping_id, version, lesson_version_id),
  UNIQUE (mapping_id, version, outcome_id, outcome_version),
  CHECK (status <> 'published' OR published_at IS NOT NULL),
  CHECK (status <> 'draft' OR published_at IS NULL)
);

CREATE INDEX IF NOT EXISTS idx_outcome_mappings_lesson_status
  ON outcome_task_mappings(lesson_version_id, status, mapping_id, version DESC);

CREATE INDEX IF NOT EXISTS idx_outcome_mappings_outcome
  ON outcome_task_mappings(outcome_id, outcome_version, status);

CREATE TABLE IF NOT EXISTS outcome_task_mapping_tasks (
  mapping_id TEXT NOT NULL,
  mapping_version INTEGER NOT NULL,
  lesson_version_id TEXT NOT NULL,
  question_version_id TEXT NOT NULL,
  task_type TEXT NOT NULL CHECK (task_type = 'multiple_choice'),
  evidence_type TEXT NOT NULL CHECK (evidence_type = 'selected_response'),
  success_criterion_ids_json TEXT NOT NULL
    CHECK (json_valid(success_criterion_ids_json) AND json_type(success_criterion_ids_json) = 'array' AND json_array_length(success_criterion_ids_json) > 0),
  PRIMARY KEY (mapping_id, mapping_version, question_version_id),
  FOREIGN KEY (mapping_id, mapping_version, lesson_version_id)
    REFERENCES outcome_task_mappings(mapping_id, version, lesson_version_id) ON DELETE RESTRICT,
  FOREIGN KEY (question_version_id, lesson_version_id)
    REFERENCES question_versions(id, lesson_version_id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_outcome_mapping_tasks_question
  ON outcome_task_mapping_tasks(question_version_id, lesson_version_id);

CREATE TABLE IF NOT EXISTS outcome_review_requests (
  review_request_id TEXT PRIMARY KEY,
  mapping_id TEXT NOT NULL,
  mapping_version INTEGER NOT NULL,
  outcome_id TEXT NOT NULL,
  outcome_version INTEGER NOT NULL,
  submitted_by_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  status TEXT NOT NULL CHECK (status IN ('pending','approved','rejected','published')),
  reviewer_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  submitted_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  decided_at TEXT,
  UNIQUE (mapping_id, mapping_version),
  FOREIGN KEY (mapping_id, mapping_version, outcome_id, outcome_version)
    REFERENCES outcome_task_mappings(mapping_id, version, outcome_id, outcome_version) ON DELETE RESTRICT,
  CHECK (
    (status = 'pending' AND reviewer_user_id IS NULL AND decided_at IS NULL)
    OR (status IN ('approved','rejected','published') AND decided_at IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_outcome_review_status_submitted
  ON outcome_review_requests(status, submitted_at DESC, review_request_id DESC);

CREATE TABLE IF NOT EXISTS outcome_review_events (
  event_id TEXT PRIMARY KEY,
  review_request_id TEXT NOT NULL REFERENCES outcome_review_requests(review_request_id) ON DELETE RESTRICT,
  actor_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('submitted','approved','rejected','published')),
  metadata_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(metadata_json) AND json_type(metadata_json) = 'object'),
  occurred_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_outcome_review_events_request_time
  ON outcome_review_events(review_request_id, occurred_at DESC, event_id DESC);

CREATE TABLE IF NOT EXISTS attempt_outcome_mappings (
  attempt_id TEXT NOT NULL,
  lesson_version_id TEXT NOT NULL,
  mapping_id TEXT NOT NULL,
  mapping_version INTEGER NOT NULL,
  outcome_id TEXT NOT NULL,
  outcome_version INTEGER NOT NULL,
  supported_claim TEXT NOT NULL,
  excluded_claims_json TEXT NOT NULL
    CHECK (json_valid(excluded_claims_json) AND json_type(excluded_claims_json) = 'array' AND json_array_length(excluded_claims_json) > 0),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (attempt_id, mapping_id, mapping_version),
  FOREIGN KEY (attempt_id, lesson_version_id)
    REFERENCES lesson_attempts(id, lesson_version_id) ON DELETE CASCADE,
  FOREIGN KEY (mapping_id, mapping_version, lesson_version_id)
    REFERENCES outcome_task_mappings(mapping_id, version, lesson_version_id) ON DELETE RESTRICT,
  FOREIGN KEY (mapping_id, mapping_version, outcome_id, outcome_version)
    REFERENCES outcome_task_mappings(mapping_id, version, outcome_id, outcome_version) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_attempt_outcome_mappings_attempt
  ON attempt_outcome_mappings(attempt_id, mapping_id, mapping_version);

-- A new outcome version must begin as a draft.
CREATE TRIGGER IF NOT EXISTS trg_learning_outcomes_insert_draft
BEFORE INSERT ON learning_outcomes
WHEN NEW.status <> 'draft'
BEGIN
  SELECT RAISE(ABORT, 'new learning outcomes must be created as drafts');
END;

CREATE TRIGGER IF NOT EXISTS trg_learning_outcomes_published_immutable
BEFORE UPDATE ON learning_outcomes
WHEN OLD.status = 'published'
 AND NOT (
   NEW.outcome_id IS OLD.outcome_id
   AND NEW.version IS OLD.version
   AND NEW.status IS OLD.status
   AND NEW.definition_json IS OLD.definition_json
   AND NEW.created_at IS OLD.created_at
   AND NEW.published_at IS OLD.published_at
   AND OLD.created_by_user_id IS NOT NULL
   AND NEW.created_by_user_id IS NULL
 )
BEGIN
  SELECT RAISE(ABORT, 'published learning outcomes are immutable');
END;

CREATE TRIGGER IF NOT EXISTS trg_learning_outcomes_published_no_delete
BEFORE DELETE ON learning_outcomes
WHEN OLD.status = 'published'
BEGIN
  SELECT RAISE(ABORT, 'published learning outcomes cannot be deleted');
END;

CREATE TRIGGER IF NOT EXISTS trg_outcome_mappings_insert_draft
BEFORE INSERT ON outcome_task_mappings
WHEN NEW.status <> 'draft'
BEGIN
  SELECT RAISE(ABORT, 'new outcome mappings must be created as drafts');
END;

CREATE TRIGGER IF NOT EXISTS trg_outcome_mappings_state_machine
BEFORE UPDATE OF status ON outcome_task_mappings
WHEN NOT (
  (OLD.status = 'draft' AND NEW.status IN ('reviewed','retired'))
  OR (OLD.status = 'reviewed' AND NEW.status IN ('published','retired'))
  OR (OLD.status = 'published' AND NEW.status = 'retired')
)
BEGIN
  SELECT RAISE(ABORT, 'invalid outcome mapping state transition');
END;

CREATE TRIGGER IF NOT EXISTS trg_outcome_mappings_publish_valid
BEFORE UPDATE OF status ON outcome_task_mappings
WHEN NEW.status = 'published'
 AND (
   NOT EXISTS (
     SELECT 1 FROM learning_outcomes o
     WHERE o.outcome_id = NEW.outcome_id
       AND o.version = NEW.outcome_version
       AND o.status IN ('reviewed','published')
   )
   OR NOT EXISTS (
     SELECT 1 FROM lesson_versions lv
     WHERE lv.id = NEW.lesson_version_id AND lv.status = 'published'
   )
   OR NOT EXISTS (
     SELECT 1 FROM outcome_task_mapping_tasks t
     WHERE t.mapping_id = NEW.mapping_id AND t.mapping_version = NEW.version
   )
 )
BEGIN
  SELECT RAISE(ABORT, 'outcome mapping is not ready for publication');
END;

CREATE TRIGGER IF NOT EXISTS trg_outcome_mappings_published_immutable
BEFORE UPDATE ON outcome_task_mappings
WHEN OLD.status = 'published'
 AND NOT (
   NEW.mapping_id IS OLD.mapping_id
   AND NEW.version IS OLD.version
   AND NEW.outcome_id IS OLD.outcome_id
   AND NEW.outcome_version IS OLD.outcome_version
   AND NEW.lesson_version_id IS OLD.lesson_version_id
   AND NEW.status IS OLD.status
   AND NEW.supported_claim IS OLD.supported_claim
   AND NEW.excluded_claims_json IS OLD.excluded_claims_json
   AND NEW.created_at IS OLD.created_at
   AND NEW.published_at IS OLD.published_at
   AND OLD.created_by_user_id IS NOT NULL
   AND NEW.created_by_user_id IS NULL
 )
BEGIN
  SELECT RAISE(ABORT, 'published outcome mappings are immutable');
END;

CREATE TRIGGER IF NOT EXISTS trg_outcome_mappings_published_no_delete
BEFORE DELETE ON outcome_task_mappings
WHEN OLD.status = 'published'
BEGIN
  SELECT RAISE(ABORT, 'published outcome mappings cannot be deleted');
END;

CREATE TRIGGER IF NOT EXISTS trg_outcome_mapping_tasks_no_insert_published
BEFORE INSERT ON outcome_task_mapping_tasks
WHEN EXISTS (
  SELECT 1 FROM outcome_task_mappings m
  WHERE m.mapping_id = NEW.mapping_id AND m.version = NEW.mapping_version AND m.status = 'published'
)
BEGIN
  SELECT RAISE(ABORT, 'cannot add tasks to a published outcome mapping');
END;

CREATE TRIGGER IF NOT EXISTS trg_outcome_mapping_tasks_no_update_published
BEFORE UPDATE ON outcome_task_mapping_tasks
WHEN EXISTS (
  SELECT 1 FROM outcome_task_mappings m
  WHERE m.mapping_id = OLD.mapping_id AND m.version = OLD.mapping_version AND m.status = 'published'
)
BEGIN
  SELECT RAISE(ABORT, 'published outcome mapping tasks are immutable');
END;

CREATE TRIGGER IF NOT EXISTS trg_outcome_mapping_tasks_no_delete_published
BEFORE DELETE ON outcome_task_mapping_tasks
WHEN EXISTS (
  SELECT 1 FROM outcome_task_mappings m
  WHERE m.mapping_id = OLD.mapping_id AND m.version = OLD.mapping_version AND m.status = 'published'
)
BEGIN
  SELECT RAISE(ABORT, 'published outcome mapping tasks cannot be deleted');
END;

CREATE TRIGGER IF NOT EXISTS trg_outcome_review_state_machine
BEFORE UPDATE OF status ON outcome_review_requests
WHEN NOT (
  (OLD.status = 'pending' AND NEW.status IN ('approved','rejected'))
  OR (OLD.status = 'approved' AND NEW.status = 'published')
)
BEGIN
  SELECT RAISE(ABORT, 'invalid outcome review state transition');
END;

CREATE TRIGGER IF NOT EXISTS trg_outcome_review_identity_immutable
BEFORE UPDATE OF mapping_id, mapping_version, outcome_id, outcome_version, submitted_by_user_id
ON outcome_review_requests
WHEN NEW.mapping_id IS NOT OLD.mapping_id
  OR NEW.mapping_version IS NOT OLD.mapping_version
  OR NEW.outcome_id IS NOT OLD.outcome_id
  OR NEW.outcome_version IS NOT OLD.outcome_version
  OR (NEW.submitted_by_user_id IS NOT OLD.submitted_by_user_id AND NEW.submitted_by_user_id IS NOT NULL)
BEGIN
  SELECT RAISE(ABORT, 'outcome review identity is immutable');
END;

CREATE TRIGGER IF NOT EXISTS trg_outcome_review_no_self_review
BEFORE UPDATE OF status ON outcome_review_requests
WHEN NEW.status IN ('approved','rejected')
 AND NEW.submitted_by_user_id IS NOT NULL
 AND NEW.submitted_by_user_id = NEW.reviewer_user_id
BEGIN
  SELECT RAISE(ABORT, 'outcome author cannot review own submission');
END;

CREATE TRIGGER IF NOT EXISTS trg_outcome_review_events_no_update
BEFORE UPDATE ON outcome_review_events
WHEN NOT (
  OLD.actor_user_id IS NOT NULL
  AND NEW.actor_user_id IS NULL
  AND NEW.event_id IS OLD.event_id
  AND NEW.review_request_id IS OLD.review_request_id
  AND NEW.event_type IS OLD.event_type
  AND NEW.metadata_json IS OLD.metadata_json
  AND NEW.occurred_at IS OLD.occurred_at
)
BEGIN
  SELECT RAISE(ABORT, 'outcome review events are immutable');
END;

CREATE TRIGGER IF NOT EXISTS trg_outcome_review_events_no_delete
BEFORE DELETE ON outcome_review_events
BEGIN
  SELECT RAISE(ABORT, 'outcome review events cannot be deleted');
END;

CREATE TRIGGER IF NOT EXISTS trg_attempt_outcome_mappings_no_update
BEFORE UPDATE ON attempt_outcome_mappings
BEGIN
  SELECT RAISE(ABORT, 'attempt outcome snapshots are immutable');
END;

CREATE TRIGGER IF NOT EXISTS trg_attempt_outcome_mappings_no_delete
BEFORE DELETE ON attempt_outcome_mappings
WHEN EXISTS (SELECT 1 FROM lesson_attempts WHERE id = OLD.attempt_id)
BEGIN
  SELECT RAISE(ABORT, 'attempt outcome snapshots cannot be deleted directly');
END;

-- Outcome definitions follow the same draft -> reviewed -> published lifecycle.
CREATE TRIGGER IF NOT EXISTS trg_learning_outcomes_state_machine
BEFORE UPDATE OF status ON learning_outcomes
WHEN NOT (
  (OLD.status = 'draft' AND NEW.status IN ('reviewed','retired'))
  OR (OLD.status = 'reviewed' AND NEW.status IN ('published','retired'))
  OR (OLD.status = 'published' AND NEW.status = 'retired')
)
BEGIN
  SELECT RAISE(ABORT, 'invalid learning outcome state transition');
END;

-- Allow idempotent INSERT OR IGNORE replays of already-present task rows while
-- still rejecting any new task attached to a published mapping.
DROP TRIGGER IF EXISTS trg_outcome_mapping_tasks_no_insert_published;

CREATE TRIGGER trg_outcome_mapping_tasks_no_insert_published
BEFORE INSERT ON outcome_task_mapping_tasks
WHEN EXISTS (
  SELECT 1 FROM outcome_task_mappings m
  WHERE m.mapping_id = NEW.mapping_id AND m.version = NEW.mapping_version AND m.status = 'published'
)
AND NOT EXISTS (
  SELECT 1 FROM outcome_task_mapping_tasks t
  WHERE t.mapping_id = NEW.mapping_id
    AND t.mapping_version = NEW.mapping_version
    AND t.question_version_id = NEW.question_version_id
)
BEGIN
  SELECT RAISE(ABORT, 'cannot add tasks to a published outcome mapping');
END;
