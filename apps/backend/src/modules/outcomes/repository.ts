import type { D1Database } from "@cloudflare/workers-types";

export type OutcomeEvidenceRow = {
  outcomeId: string;
  outcomeVersion: number;
  mappingId: string;
  mappingVersion: number;
  questionId: string;
  questionVersionId: string;
  criterionId: string;
  isCorrect: boolean;
  observedAt: string;
  supportedClaim: string | null;
  excludedClaims: string[];
};

type OutcomeEvidenceDbRow = {
  outcome_id: string;
  outcome_version: number;
  mapping_id: string;
  mapping_version: number;
  question_id: string;
  question_version_id: string;
  criterion_id: string;
  is_correct: number;
  answered_at: string;
  supported_claim: string;
  excluded_claims_json: string;
};

export async function listAttemptOutcomeEvidence(
  db: D1Database,
  attemptId: string,
  userId: string,
): Promise<OutcomeEvidenceRow[]> {
  const sql = [
    "SELECT",
    "  snapshot.outcome_id, snapshot.outcome_version,",
    "  snapshot.mapping_id, snapshot.mapping_version,",
    "  question.question_id, task.question_version_id,",
    "  criterion.value AS criterion_id, answer.is_correct, answer.answered_at,",
    "  snapshot.supported_claim, snapshot.excluded_claims_json",
    "FROM lesson_attempts attempt",
    "JOIN attempt_outcome_mappings snapshot",
    "  ON snapshot.attempt_id = attempt.id",
    " AND snapshot.lesson_version_id = attempt.lesson_version_id",
    "JOIN outcome_task_mapping_tasks task",
    "  ON task.mapping_id = snapshot.mapping_id",
    " AND task.mapping_version = snapshot.mapping_version",
    " AND task.lesson_version_id = snapshot.lesson_version_id",
    "JOIN attempt_questions question",
    "  ON question.attempt_id = attempt.id",
    " AND question.question_version_id = task.question_version_id",
    "JOIN attempt_answers answer",
    "  ON answer.attempt_id = question.attempt_id",
    " AND answer.question_id = question.question_id",
    "JOIN json_each(task.success_criterion_ids_json) criterion",
    "WHERE attempt.id = ?",
    "  AND attempt.user_id = ?",
    "  AND attempt.status = 'completed'",
    "  AND task.lesson_version_id = attempt.lesson_version_id",
    "ORDER BY answer.answered_at ASC, task.question_version_id ASC, criterion.key ASC",
  ].join("\n");
  const result = await db.prepare(sql).bind(attemptId, userId).all<OutcomeEvidenceDbRow>();

  return result.results.map((row) => {
    let excludedClaims: unknown;
    try {
      excludedClaims = JSON.parse(row.excluded_claims_json);
    } catch {
      throw new Error("Published outcome mapping claims are invalid.");
    }
    if (!Array.isArray(excludedClaims) ||
        !excludedClaims.every((claim) => typeof claim === "string")) {
      throw new Error("Published outcome mapping claims are invalid.");
    }
    return {
      outcomeId: row.outcome_id,
      outcomeVersion: row.outcome_version,
      mappingId: row.mapping_id,
      mappingVersion: row.mapping_version,
      questionId: row.question_id,
      questionVersionId: row.question_version_id,
      criterionId: row.criterion_id,
      isCorrect: row.is_correct === 1,
      observedAt: row.answered_at,
      supportedClaim: row.is_correct === 1 ? row.supported_claim : null,
      excludedClaims,
    };
  });
}
