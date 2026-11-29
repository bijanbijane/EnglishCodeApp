-- Versioned, learner-safe instructional content for a published lesson.
-- Existing lessons remain compatible and return learningContent=null.
ALTER TABLE lesson_versions
  ADD COLUMN learning_content_json TEXT NOT NULL DEFAULT '{}'
  CHECK (json_valid(learning_content_json) AND json_type(learning_content_json) = 'object');
