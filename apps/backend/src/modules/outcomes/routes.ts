import { Hono, type Context } from "hono";
import type { D1Database } from "@cloudflare/workers-types";
import type { AppEnv } from "../../env";
import { errorBody } from "../../shared/errors";
import { requireSession } from "../auth/middleware";
import { createAdminAuditStatement } from "../admin/audit";
import { requireRole } from "../admin/authorization";
import {
  validateLearningOutcome,
  validateOutcomeTaskMapping,
  type LearningOutcome,
  type OutcomeTaskMapping,
} from "../../../../../packages/learning-core/src/outcomes";

type OutcomeRow = {
  outcome_id: string;
  version: number;
  status: string;
  definition_json: string;
  created_by_user_id: string | null;
};

type MappingRow = {
  mapping_id: string;
  version: number;
  outcome_id: string;
  outcome_version: number;
  lesson_version_id: string;
  status: string;
  supported_claim: string;
  excluded_claims_json: string;
  created_by_user_id: string | null;
};

type ReviewRow = {
  review_request_id: string;
  mapping_id: string;
  mapping_version: number;
  outcome_id: string;
  outcome_version: number;
  submitted_by_user_id: string | null;
  reviewer_user_id: string | null;
  status: string;
  mapping_status: string;
  mapping_author_id: string | null;
  outcome_author_id: string | null;
  lesson_version_id: string;
  supported_claim: string;
  excluded_claims_json: string;
  definition_json: string;
};

const outcomes = new Hono<AppEnv>();
const REVIEW_REASONS = new Set([
  "approved", "quality_issue", "factual_error", "format_error", "policy_violation",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function readJson(c: Context<AppEnv>): Promise<unknown | null> {
  try {
    return await c.req.json();
  } catch {
    return null;
  }
}

function parseStoredOutcome(row: OutcomeRow): LearningOutcome | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(row.definition_json);
  } catch {
    return null;
  }
  const validation = validateLearningOutcome(parsed);
  if (!validation.valid || !isRecord(parsed) ||
      parsed.outcomeId !== row.outcome_id ||
      parsed.version !== row.version ||
      parsed.status !== row.status) {
    return null;
  }
  return parsed as unknown as LearningOutcome;
}

async function getOutcome(
  db: D1Database,
  outcomeId: string,
  version: number,
): Promise<OutcomeRow | null> {
  return db.prepare(
    "SELECT outcome_id,version,status,definition_json,created_by_user_id " +
    "FROM learning_outcomes WHERE outcome_id=? AND version=? LIMIT 1",
  ).bind(outcomeId, version).first<OutcomeRow>();
}

async function getMapping(
  db: D1Database,
  mappingId: string,
  version: number,
): Promise<MappingRow | null> {
  return db.prepare(
    "SELECT mapping_id,version,outcome_id,outcome_version,lesson_version_id,status," +
    "supported_claim,excluded_claims_json,created_by_user_id " +
    "FROM outcome_task_mappings WHERE mapping_id=? AND version=? LIMIT 1",
  ).bind(mappingId, version).first<MappingRow>();
}

function parseMapping(row: MappingRow): OutcomeTaskMapping | null {
  let excludedClaims: unknown;
  try {
    excludedClaims = JSON.parse(row.excluded_claims_json);
  } catch {
    return null;
  }
  if (!Array.isArray(excludedClaims) ||
      !excludedClaims.every((claim) => typeof claim === "string")) return null;

  return {
    mappingId: row.mapping_id,
    version: row.version,
    outcomeId: row.outcome_id,
    outcomeVersion: row.outcome_version,
    lessonVersionId: row.lesson_version_id,
    tasks: [],
    supportedClaim: row.supported_claim,
    excludedClaims,
  };
}

async function getMappingTasks(
  db: D1Database,
  mappingId: string,
  version: number,
): Promise<OutcomeTaskMapping["tasks"]> {
  const result = await db.prepare(
    "SELECT question_version_id,task_type,evidence_type,success_criterion_ids_json " +
    "FROM outcome_task_mapping_tasks WHERE mapping_id=? AND mapping_version=? " +
    "ORDER BY question_version_id ASC",
  ).bind(mappingId, version).all<{
    question_version_id: string;
    task_type: "multiple_choice";
    evidence_type: "selected_response";
    success_criterion_ids_json: string;
  }>();

  return result.results.map((row) => {
    let criteria: unknown;
    try {
      criteria = JSON.parse(row.success_criterion_ids_json);
    } catch {
      criteria = null;
    }
    return {
      questionVersionId: row.question_version_id,
      taskType: row.task_type,
      evidenceType: row.evidence_type,
      successCriterionIds: Array.isArray(criteria)
        ? criteria.filter((value): value is string => typeof value === "string")
        : [],
    };
  });
}

async function validateQuestionOwnership(
  db: D1Database,
  lessonVersionId: string,
  questionVersionIds: string[],
): Promise<boolean> {
  if (questionVersionIds.length === 0 || new Set(questionVersionIds).size !== questionVersionIds.length) {
    return false;
  }
  const placeholders = questionVersionIds.map(() => "?").join(",");
  const result = await db.prepare(
    "SELECT id FROM question_versions WHERE lesson_version_id=? AND id IN (" + placeholders + ")",
  ).bind(lessonVersionId, ...questionVersionIds).all<{ id: string }>();
  return result.results.length === questionVersionIds.length;
}

function outcomeDefinitionFromBody(
  body: unknown,
  outcomeId: string,
  version: number,
): { definition: LearningOutcome; json: string } | null {
  if (!isRecord(body)) return null;
  const source = isRecord(body.definition) ? body.definition : body;
  const definition = {
    ...source,
    outcomeId,
    version,
    status: "draft",
  };
  const validation = validateLearningOutcome(definition);
  if (!validation.valid) return null;
  return { definition: definition as unknown as LearningOutcome, json: JSON.stringify(definition) };
}

function mappingFromBody(
  body: unknown,
  mappingId: string,
  version: number,
  outcome: LearningOutcome,
): OutcomeTaskMapping | null {
  if (!isRecord(body)) return null;
  const mapping: OutcomeTaskMapping = {
    mappingId,
    version,
    outcomeId: outcome.outcomeId,
    outcomeVersion: outcome.version,
    lessonVersionId: typeof body.lessonVersionId === "string" ? body.lessonVersionId : "",
    tasks: Array.isArray(body.tasks) && body.tasks.length <= 50 ? body.tasks as OutcomeTaskMapping["tasks"] : [],
    supportedClaim: typeof body.supportedClaim === "string" ? body.supportedClaim : "",
    excludedClaims: Array.isArray(body.excludedClaims)
      ? body.excludedClaims as string[]
      : [],
  };
  return validateOutcomeTaskMapping(mapping, outcome).valid ? mapping : null;
}

async function createMappingVersion(
  c: Context<AppEnv>,
  mappingId: string,
  version: number,
  outcomeId: string,
  outcomeVersion: number,
  body: unknown,
) {
  const outcomeRow = await getOutcome(c.env.DB, outcomeId, outcomeVersion);
  if (!outcomeRow) {
    return c.json(errorBody("OUTCOME_VERSION_NOT_FOUND", "The referenced outcome version was not found.", c.get("requestId")), 404);
  }
  if (outcomeRow.status === "retired") {
    return c.json(errorBody("OUTCOME_VERSION_RETIRED", "A retired outcome version cannot receive new mappings.", c.get("requestId")), 409);
  }
  const outcome = parseStoredOutcome(outcomeRow);
  if (!outcome) {
    return c.json(errorBody("INVALID_STORED_OUTCOME", "The stored outcome definition is invalid.", c.get("requestId")), 500);
  }

  const mapping = mappingFromBody(body, mappingId, version, outcome);
  if (!mapping) {
    return c.json(errorBody("INVALID_OUTCOME_MAPPING", "The mapping payload does not match the outcome contract.", c.get("requestId")), 400);
  }

  const lesson = await c.env.DB.prepare(
    "SELECT id,status FROM lesson_versions WHERE id=? LIMIT 1",
  ).bind(mapping.lessonVersionId).first<{ id: string; status: string }>();
  if (!lesson || lesson.status !== "published") {
    return c.json(errorBody("LESSON_VERSION_NOT_PUBLISHED", "Mappings must reference a published lesson version.", c.get("requestId")), 409);
  }

  const questionVersionIds = mapping.tasks.map((task) => task.questionVersionId);
  if (!await validateQuestionOwnership(c.env.DB, mapping.lessonVersionId, questionVersionIds)) {
    return c.json(errorBody("QUESTION_VERSION_SCOPE_MISMATCH", "Every mapped question version must belong to the exact lesson version.", c.get("requestId")), 400);
  }

  const actor = c.get("userId");
  const statements = [
    c.env.DB.prepare(
      "INSERT INTO outcome_task_mappings " +
      "(mapping_id,version,outcome_id,outcome_version,lesson_version_id,status,supported_claim,excluded_claims_json,created_by_user_id) " +
      "VALUES (?,?,?,?,?,'draft',?,?,?)",
    ).bind(
      mapping.mappingId, mapping.version, mapping.outcomeId, mapping.outcomeVersion,
      mapping.lessonVersionId, mapping.supportedClaim, JSON.stringify(mapping.excludedClaims), actor,
    ),
    ...mapping.tasks.map((task) => c.env.DB.prepare(
      "INSERT INTO outcome_task_mapping_tasks " +
      "(mapping_id,mapping_version,lesson_version_id,question_version_id,task_type,evidence_type,success_criterion_ids_json) " +
      "VALUES (?,?,?,?,?,?,?)",
    ).bind(
      mapping.mappingId, mapping.version, mapping.lessonVersionId, task.questionVersionId,
      task.taskType, task.evidenceType, JSON.stringify(task.successCriterionIds),
    )),
    createAdminAuditStatement(c.env.DB, {
      actorUserId: actor,
      action: "outcome.mapping.created",
      resourceType: "outcome_mapping",
      resourceId: mapping.mappingId,
      requestId: c.get("requestId"),
      metadata: { version, status: "draft", count: mapping.tasks.length, source: "admin_api" },
    }),
  ];

  try {
    await c.env.DB.batch(statements);
  } catch (error) {
    if (error instanceof Error && /UNIQUE|constraint/i.test(error.message)) {
      return c.json(errorBody("OUTCOME_MAPPING_CONFLICT", "The mapping version conflicted with another write.", c.get("requestId")), 409);
    }
    throw error;
  }

  return c.json({
    data: {
      mappingId: mapping.mappingId,
      version: mapping.version,
      outcomeId: mapping.outcomeId,
      outcomeVersion: mapping.outcomeVersion,
      lessonVersionId: mapping.lessonVersionId,
      status: "draft",
      taskCount: mapping.tasks.length,
    },
  }, 201);
}

async function validateStoredMapping(
  db: D1Database,
  mappingRow: MappingRow,
  outcomeRow: OutcomeRow,
): Promise<{ mapping: OutcomeTaskMapping; outcome: LearningOutcome } | null> {
  const outcome = parseStoredOutcome(outcomeRow);
  const mapping = parseMapping(mappingRow);
  if (!outcome || !mapping) return null;
  mapping.tasks = await getMappingTasks(db, mapping.mappingId, mapping.version);
  if (!validateOutcomeTaskMapping(mapping, outcome).valid) return null;
  if (!await validateQuestionOwnership(
    db, mapping.lessonVersionId, mapping.tasks.map((task) => task.questionVersionId),
  )) return null;
  const lesson = await db.prepare(
    "SELECT id FROM lesson_versions WHERE id=? AND status='published' LIMIT 1",
  ).bind(mapping.lessonVersionId).first<{ id: string }>();
  if (!lesson) return null;
  return { mapping, outcome };
}

outcomes.post(
  "/outcomes",
  requireSession,
  requireRole("content_author"),
  async (c) => {
    const body = await readJson(c);
    const outcomeId = crypto.randomUUID();
    const parsed = outcomeDefinitionFromBody(body, outcomeId, 1);
    if (!parsed) {
      return c.json(errorBody("INVALID_OUTCOME", "The outcome definition does not satisfy the learning outcome contract.", c.get("requestId")), 400);
    }
    const actor = c.get("userId");
    try {
      await c.env.DB.batch([
        c.env.DB.prepare(
          "INSERT INTO learning_outcomes (outcome_id,version,status,definition_json,created_by_user_id) VALUES (?,1,'draft',?,?)",
        ).bind(outcomeId, parsed.json, actor),
        createAdminAuditStatement(c.env.DB, {
          actorUserId: actor,
          action: "outcome.version.created",
          resourceType: "learning_outcome",
          resourceId: outcomeId,
          requestId: c.get("requestId"),
          metadata: { version: 1, status: "draft", source: "admin_api" },
        }),
      ]);
    } catch (error) {
      if (error instanceof Error && /UNIQUE|constraint/i.test(error.message)) {
        return c.json(errorBody("OUTCOME_VERSION_CONFLICT", "The outcome version conflicted with another write.", c.get("requestId")), 409);
      }
      throw error;
    }
    return c.json({ data: { outcomeId, version: 1, status: "draft" } }, 201);
  },
);

outcomes.post(
  "/outcomes/:outcomeId/versions",
  requireSession,
  requireRole("content_author"),
  async (c) => {
    const outcomeId = c.req.param("outcomeId");
    const latest = await c.env.DB.prepare(
      "SELECT outcome_id,version,status FROM learning_outcomes WHERE outcome_id=? ORDER BY version DESC LIMIT 1",
    ).bind(outcomeId).first<{ outcome_id: string; version: number; status: string }>();
    if (!latest) {
      return c.json(errorBody("OUTCOME_NOT_FOUND", "The outcome was not found.", c.get("requestId")), 404);
    }
    if (latest.status === "retired") {
      return c.json(errorBody("OUTCOME_RETIRED", "A retired outcome cannot receive a new version.", c.get("requestId")), 409);
    }
    const version = latest.version + 1;
    const parsed = outcomeDefinitionFromBody(await readJson(c), outcomeId, version);
    if (!parsed) {
      return c.json(errorBody("INVALID_OUTCOME", "The outcome definition does not satisfy the learning outcome contract.", c.get("requestId")), 400);
    }
    const actor = c.get("userId");
    try {
      await c.env.DB.batch([
        c.env.DB.prepare(
          "INSERT INTO learning_outcomes (outcome_id,version,status,definition_json,created_by_user_id) VALUES (?,?,'draft',?,?)",
        ).bind(outcomeId, version, parsed.json, actor),
        createAdminAuditStatement(c.env.DB, {
          actorUserId: actor,
          action: "outcome.version.created",
          resourceType: "learning_outcome",
          resourceId: outcomeId,
          requestId: c.get("requestId"),
          metadata: { version, status: "draft", source: "admin_api" },
        }),
      ]);
    } catch (error) {
      if (error instanceof Error && /UNIQUE|constraint/i.test(error.message)) {
        return c.json(errorBody("OUTCOME_VERSION_CONFLICT", "The outcome version conflicted with another write.", c.get("requestId")), 409);
      }
      throw error;
    }
    return c.json({ data: { outcomeId, version, status: "draft" } }, 201);
  },
);

outcomes.post(
  "/outcomes/:outcomeId/versions/:outcomeVersion/mappings",
  requireSession,
  requireRole("content_author"),
  async (c) => {
    const outcomeVersion = Number(c.req.param("outcomeVersion"));
    if (!Number.isInteger(outcomeVersion) || outcomeVersion < 1) {
      return c.json(errorBody("INVALID_OUTCOME_VERSION", "The outcome version must be a positive integer.", c.get("requestId")), 400);
    }
    return createMappingVersion(
      c,
      crypto.randomUUID(),
      1,
      c.req.param("outcomeId"),
      outcomeVersion,
      await readJson(c),
    );
  },
);

outcomes.post(
  "/outcome-mappings/:mappingId/versions",
  requireSession,
  requireRole("content_author"),
  async (c) => {
    const mappingId = c.req.param("mappingId");
    const latest = await c.env.DB.prepare(
      "SELECT mapping_id,version,outcome_id,outcome_version FROM outcome_task_mappings " +
      "WHERE mapping_id=? ORDER BY version DESC LIMIT 1",
    ).bind(mappingId).first<{
      mapping_id: string; version: number; outcome_id: string; outcome_version: number;
    }>();
    if (!latest) {
      return c.json(errorBody("OUTCOME_MAPPING_NOT_FOUND", "The outcome mapping was not found.", c.get("requestId")), 404);
    }
    return createMappingVersion(
      c,
      mappingId,
      latest.version + 1,
      latest.outcome_id,
      latest.outcome_version,
      await readJson(c),
    );
  },
);

outcomes.post(
  "/outcome-mappings/:mappingId/versions/:version/submit-review",
  requireSession,
  requireRole("content_author"),
  async (c) => {
    const mappingId = c.req.param("mappingId");
    const version = Number(c.req.param("version"));
    if (!Number.isInteger(version) || version < 1) {
      return c.json(errorBody("INVALID_MAPPING_VERSION", "The mapping version must be a positive integer.", c.get("requestId")), 400);
    }
    const mappingRow = await getMapping(c.env.DB, mappingId, version);
    if (!mappingRow) {
      return c.json(errorBody("OUTCOME_MAPPING_NOT_FOUND", "The outcome mapping was not found.", c.get("requestId")), 404);
    }
    const actor = c.get("userId");
    if (mappingRow.created_by_user_id !== actor) {
      return c.json(errorBody("FORBIDDEN", "Only the mapping author may submit this draft for review.", c.get("requestId")), 403);
    }
    if (mappingRow.status !== "draft") {
      return c.json(errorBody("OUTCOME_MAPPING_NOT_DRAFT", "Only a draft mapping can be submitted for review.", c.get("requestId")), 409);
    }
    const outcomeRow = await getOutcome(c.env.DB, mappingRow.outcome_id, mappingRow.outcome_version);
    if (!outcomeRow) {
      return c.json(errorBody("OUTCOME_VERSION_NOT_FOUND", "The referenced outcome version was not found.", c.get("requestId")), 404);
    }
    const validated = await validateStoredMapping(c.env.DB, mappingRow, outcomeRow);
    if (!validated) {
      return c.json(errorBody("OUTCOME_MAPPING_INVALID", "The mapping, lesson version, question ownership, or outcome criteria are invalid.", c.get("requestId")), 409);
    }

    const requestId = crypto.randomUUID();
    try {
      await c.env.DB.batch([
        c.env.DB.prepare(
          "INSERT INTO outcome_review_requests " +
          "(review_request_id,mapping_id,mapping_version,outcome_id,outcome_version,submitted_by_user_id,status) " +
          "VALUES (?,?,?,?,?,?,'pending')",
        ).bind(
          requestId, mappingId, version, mappingRow.outcome_id, mappingRow.outcome_version, actor,
        ),
        c.env.DB.prepare(
          "INSERT INTO outcome_review_events (event_id,review_request_id,actor_user_id,event_type,metadata_json) " +
          "VALUES (?,?,?,'submitted',?)",
        ).bind(
          crypto.randomUUID(), requestId, actor,
          JSON.stringify({ status: "pending", source: "admin_api" }),
        ),
        createAdminAuditStatement(c.env.DB, {
          actorUserId: actor,
          action: "outcome.review.submitted",
          resourceType: "outcome_review",
          resourceId: requestId,
          requestId: c.get("requestId"),
          metadata: { version, status: "pending", source: "admin_api" },
        }),
      ]);
    } catch (error) {
      if (error instanceof Error && /UNIQUE|constraint/i.test(error.message)) {
        return c.json(errorBody("OUTCOME_REVIEW_ALREADY_SUBMITTED", "This mapping version already has a review request.", c.get("requestId")), 409);
      }
      throw error;
    }
    return c.json({ data: { reviewRequestId: requestId, status: "pending" } }, 201);
  },
);

outcomes.get(
  "/outcome-reviews",
  requireSession,
  requireRole("content_reviewer"),
  async (c) => {
    const rawLimit = c.req.query("limit");
    const limit = rawLimit === undefined ? 30 : Number(rawLimit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
      return c.json(errorBody("INVALID_LIMIT", "limit must be an integer between 1 and 50.", c.get("requestId")), 400);
    }
    const status = c.req.query("status") ?? "pending";
    if (!["pending", "approved", "rejected", "published"].includes(status)) {
      return c.json(errorBody("INVALID_REVIEW_STATUS", "The requested review status is invalid.", c.get("requestId")), 400);
    }
    const result = await c.env.DB.prepare(
      "SELECT r.review_request_id,r.mapping_id,r.mapping_version,r.outcome_id,r.outcome_version," +
      "r.status,r.submitted_at,m.lesson_version_id,m.supported_claim " +
      "FROM outcome_review_requests r " +
      "JOIN outcome_task_mappings m ON m.mapping_id=r.mapping_id AND m.version=r.mapping_version " +
      "WHERE r.status=? ORDER BY r.submitted_at DESC,r.review_request_id DESC LIMIT ?",
    ).bind(status, limit).all();
    return c.json({ data: result.results, meta: { requestId: c.get("requestId") } });
  },
);

outcomes.get(
  "/outcome-reviews/:requestId",
  requireSession,
  requireRole("content_reviewer"),
  async (c) => {
    const requestId = c.req.param("requestId");
    const review = await c.env.DB.prepare(
      "SELECT r.review_request_id,r.status,r.submitted_at,r.decided_at," +
      "m.mapping_id,m.version AS mapping_version,m.outcome_id,m.outcome_version," +
      "m.lesson_version_id,m.supported_claim,m.excluded_claims_json," +
      "o.definition_json " +
      "FROM outcome_review_requests r " +
      "JOIN outcome_task_mappings m ON m.mapping_id=r.mapping_id AND m.version=r.mapping_version " +
      "JOIN learning_outcomes o ON o.outcome_id=r.outcome_id AND o.version=r.outcome_version " +
      "WHERE r.review_request_id=? LIMIT 1",
    ).bind(requestId).first<{
      review_request_id: string; status: string; submitted_at: string; decided_at: string | null;
      mapping_id: string; mapping_version: number; outcome_id: string; outcome_version: number;
      lesson_version_id: string; supported_claim: string; excluded_claims_json: string; definition_json: string;
    }>();
    if (!review) {
      return c.json(errorBody("OUTCOME_REVIEW_NOT_FOUND", "The outcome review request was not found.", c.get("requestId")), 404);
    }
    const taskResult = await c.env.DB.prepare(
      "SELECT t.question_version_id,t.success_criterion_ids_json,q.prompt,q.options_json,q.answer_key,q.explanation " +
      "FROM outcome_task_mapping_tasks t " +
      "JOIN question_versions q ON q.id=t.question_version_id AND q.lesson_version_id=t.lesson_version_id " +
      "WHERE t.mapping_id=? AND t.mapping_version=? ORDER BY q.position ASC",
    ).bind(review.mapping_id, review.mapping_version).all<{
      question_version_id: string;
      success_criterion_ids_json: string;
      prompt: string;
      options_json: string;
      answer_key: string;
      explanation: string;
    }>();
    let outcome: unknown;
    let excludedClaims: unknown;
    try {
      outcome = JSON.parse(review.definition_json);
      excludedClaims = JSON.parse(review.excluded_claims_json);
    } catch {
      return c.json(errorBody("INVALID_STORED_OUTCOME", "Stored review content is invalid.", c.get("requestId")), 500);
    }
    return c.json({
      data: {
        review: {
          reviewRequestId: review.review_request_id,
          status: review.status,
          submittedAt: review.submitted_at,
          decidedAt: review.decided_at,
        },
        outcome,
        mapping: {
          mappingId: review.mapping_id,
          version: review.mapping_version,
          outcomeId: review.outcome_id,
          outcomeVersion: review.outcome_version,
          lessonVersionId: review.lesson_version_id,
          supportedClaim: review.supported_claim,
          excludedClaims,
        },
        tasks: taskResult.results.map((task) => ({
          questionVersionId: task.question_version_id,
          prompt: task.prompt,
          options: JSON.parse(task.options_json),
          answerKey: task.answer_key,
          explanation: task.explanation,
          successCriterionIds: JSON.parse(task.success_criterion_ids_json),
        })),
      },
      meta: { requestId: c.get("requestId") },
    });
  },
);

outcomes.post(
  "/outcome-reviews/:requestId/decision",
  requireSession,
  requireRole("content_reviewer"),
  async (c) => {
    const body = await readJson(c);
    if (!isRecord(body) || (body.decision !== "approve" && body.decision !== "reject")) {
      return c.json(errorBody("INVALID_REVIEW_DECISION", "decision must be approve or reject.", c.get("requestId")), 400);
    }
    const decision = body.decision;
    const reasonCode = body.reasonCode ?? (decision === "approve" ? "approved" : undefined);
    if (typeof reasonCode !== "string" || !REVIEW_REASONS.has(reasonCode) ||
        (decision === "reject" && reasonCode === "approved")) {
      return c.json(errorBody("INVALID_REVIEW_REASON", "A valid review reason is required.", c.get("requestId")), 400);
    }

    const requestId = c.req.param("requestId");
    const review = await c.env.DB.prepare(
      "SELECT r.review_request_id,r.mapping_id,r.mapping_version,r.outcome_id,r.outcome_version," +
      "r.submitted_by_user_id,r.status,m.status AS mapping_status,m.created_by_user_id AS mapping_author_id," +
      "o.created_by_user_id AS outcome_author_id,o.status AS outcome_status " +
      "FROM outcome_review_requests r " +
      "JOIN outcome_task_mappings m ON m.mapping_id=r.mapping_id AND m.version=r.mapping_version " +
      "JOIN learning_outcomes o ON o.outcome_id=r.outcome_id AND o.version=r.outcome_version " +
      "WHERE r.review_request_id=? LIMIT 1",
    ).bind(requestId).first<{
      review_request_id: string; mapping_id: string; mapping_version: number;
      outcome_id: string; outcome_version: number; submitted_by_user_id: string | null;
      status: string; mapping_status: string; mapping_author_id: string | null;
      outcome_author_id: string | null; outcome_status: string;
    }>();
    if (!review) {
      return c.json(errorBody("OUTCOME_REVIEW_NOT_FOUND", "The outcome review request was not found.", c.get("requestId")), 404);
    }
    const actor = c.get("userId");
    if ([review.submitted_by_user_id, review.mapping_author_id, review.outcome_author_id].includes(actor)) {
      return c.json(errorBody("SELF_REVIEW_FORBIDDEN", "A mapping author, outcome author, or submitter cannot review this bundle.", c.get("requestId")), 403);
    }
    if (review.status !== "pending" || review.mapping_status !== "draft" ||
        !["draft", "reviewed", "published"].includes(review.outcome_status)) {
      return c.json(errorBody("OUTCOME_REVIEW_NOT_PENDING", "The review bundle is no longer eligible for a decision.", c.get("requestId")), 409);
    }
    if (decision === "approve") {
      const mappingRow = await getMapping(c.env.DB, review.mapping_id, review.mapping_version);
      const outcomeRow = await getOutcome(c.env.DB, review.outcome_id, review.outcome_version);
      if (!mappingRow || !outcomeRow || !await validateStoredMapping(c.env.DB, mappingRow, outcomeRow)) {
        return c.json(errorBody("OUTCOME_MAPPING_INVALID", "The mapping no longer satisfies its published lesson and outcome contracts.", c.get("requestId")), 409);
      }
    }

    const nextStatus = decision === "approve" ? "approved" : "rejected";
    const decidedAt = new Date().toISOString();
    const statements = [
      c.env.DB.prepare(
        "UPDATE outcome_review_requests SET status=?,reviewer_user_id=?,decided_at=? " +
        "WHERE review_request_id=? AND status='pending' " +
        "AND (submitted_by_user_id IS NULL OR submitted_by_user_id<>?) " +
        "AND EXISTS (SELECT 1 FROM outcome_task_mappings m " +
        "JOIN learning_outcomes o ON o.outcome_id=m.outcome_id AND o.version=m.outcome_version " +
        "WHERE m.mapping_id=outcome_review_requests.mapping_id " +
        "AND m.version=outcome_review_requests.mapping_version AND m.status='draft' " +
        "AND o.status IN ('draft','reviewed','published') " +
        "AND (m.created_by_user_id IS NULL OR m.created_by_user_id<>?) " +
        "AND (o.created_by_user_id IS NULL OR o.created_by_user_id<>?))",
      ).bind(nextStatus, actor, decidedAt, requestId, actor, actor, actor),
      ...(decision === "approve" ? [
        c.env.DB.prepare(
          "UPDATE outcome_task_mappings SET status='reviewed' " +
          "WHERE mapping_id=? AND version=? AND status='draft' " +
          "AND EXISTS (SELECT 1 FROM outcome_review_requests r " +
          "WHERE r.review_request_id=? AND r.status='approved' AND r.reviewer_user_id=?)",
        ).bind(review.mapping_id, review.mapping_version, requestId, actor),
        c.env.DB.prepare(
          "UPDATE learning_outcomes SET status='reviewed'," +
          "definition_json=json_set(definition_json,'$.status','reviewed') " +
          "WHERE outcome_id=? AND version=? AND status='draft' " +
          "AND EXISTS (SELECT 1 FROM outcome_review_requests r " +
          "WHERE r.review_request_id=? AND r.status='approved' AND r.reviewer_user_id=?)",
        ).bind(review.outcome_id, review.outcome_version, requestId, actor),
      ] : []),
      c.env.DB.prepare(
        "INSERT OR IGNORE INTO outcome_review_events (event_id,review_request_id,actor_user_id,event_type,metadata_json) " +
        "SELECT ?,?,?,?,? WHERE EXISTS (SELECT 1 FROM outcome_review_requests " +
        "WHERE review_request_id=? AND status=? AND reviewer_user_id=?)",
      ).bind(
        "outcome-review-decision:" + requestId, requestId, actor, decision === "approve" ? "approved" : "rejected",
        JSON.stringify({ status: nextStatus, reasonCode, source: "admin_api" }),
        requestId, nextStatus, actor,
      ),
      createAdminAuditStatement(c.env.DB, {
        actorUserId: actor,
        action: decision === "approve" ? "outcome.review.approved" : "outcome.review.rejected",
        resourceType: "outcome_review",
        resourceId: requestId,
        requestId: c.get("requestId"),
        metadata: { status: nextStatus, reasonCode, source: "admin_api" },
      }, true),
    ];
    await c.env.DB.batch(statements);
    const saved = await c.env.DB.prepare(
      "SELECT status,reviewer_user_id FROM outcome_review_requests WHERE review_request_id=? LIMIT 1",
    ).bind(requestId).first<{ status: string; reviewer_user_id: string | null }>();
    if (!saved || saved.status !== nextStatus || saved.reviewer_user_id !== actor) {
      return c.json(errorBody("OUTCOME_REVIEW_CONFLICT", "The outcome review changed concurrently.", c.get("requestId")), 409);
    }
    return c.json({ data: { reviewRequestId: requestId, status: saved.status, reasonCode } });
  },
);

outcomes.post(
  "/outcome-reviews/:requestId/publish",
  requireSession,
  requireRole("admin"),
  async (c) => {
    const requestId = c.req.param("requestId");
    const review = await c.env.DB.prepare(
      "SELECT r.review_request_id,r.status,r.mapping_id,r.mapping_version,r.outcome_id,r.outcome_version," +
      "m.status AS mapping_status,o.status AS outcome_status " +
      "FROM outcome_review_requests r " +
      "JOIN outcome_task_mappings m ON m.mapping_id=r.mapping_id AND m.version=r.mapping_version " +
      "JOIN learning_outcomes o ON o.outcome_id=r.outcome_id AND o.version=r.outcome_version " +
      "WHERE r.review_request_id=? LIMIT 1",
    ).bind(requestId).first<{
      review_request_id: string; status: string; mapping_id: string; mapping_version: number;
      outcome_id: string; outcome_version: number; mapping_status: string; outcome_status: string;
    }>();
    if (!review) {
      return c.json(errorBody("OUTCOME_REVIEW_NOT_FOUND", "The outcome review request was not found.", c.get("requestId")), 404);
    }
    if (review.status !== "approved" || review.mapping_status !== "reviewed" ||
        !["reviewed", "published"].includes(review.outcome_status)) {
      return c.json(errorBody("OUTCOME_NOT_APPROVED", "Only a reviewed outcome mapping can be published.", c.get("requestId")), 409);
    }
    const mappingRow = await getMapping(c.env.DB, review.mapping_id, review.mapping_version);
    const outcomeRow = await getOutcome(c.env.DB, review.outcome_id, review.outcome_version);
    if (!mappingRow || !outcomeRow || !await validateStoredMapping(c.env.DB, mappingRow, outcomeRow)) {
      return c.json(errorBody("OUTCOME_MAPPING_INVALID", "The mapping no longer satisfies its published lesson and outcome contracts.", c.get("requestId")), 409);
    }

    const publishedAt = new Date().toISOString();
    const actor = c.get("userId");
    await c.env.DB.batch([
      c.env.DB.prepare(
        "UPDATE learning_outcomes SET status='published'," +
        "definition_json=json_set(definition_json,'$.status','published'),published_at=? " +
        "WHERE outcome_id=? AND version=? AND status='reviewed' " +
        "AND EXISTS (SELECT 1 FROM outcome_task_mappings m " +
        "JOIN outcome_review_requests r ON r.mapping_id=m.mapping_id AND r.mapping_version=m.version " +
        "WHERE m.mapping_id=? AND m.version=? AND m.status='reviewed' " +
        "AND r.review_request_id=? AND r.status='approved')",
      ).bind(
        publishedAt, review.outcome_id, review.outcome_version,
        review.mapping_id, review.mapping_version, requestId,
      ),
      c.env.DB.prepare(
        "UPDATE outcome_task_mappings SET status='published',published_at=? " +
        "WHERE mapping_id=? AND version=? AND status='reviewed' " +
        "AND EXISTS (SELECT 1 FROM learning_outcomes o " +
        "WHERE o.outcome_id=outcome_task_mappings.outcome_id " +
        "AND o.version=outcome_task_mappings.outcome_version AND o.status='published') " +
        "AND EXISTS (SELECT 1 FROM lesson_versions lv " +
        "WHERE lv.id=outcome_task_mappings.lesson_version_id AND lv.status='published') " +
        "AND EXISTS (SELECT 1 FROM outcome_review_requests r " +
        "WHERE r.review_request_id=? AND r.status='approved')",
      ).bind(publishedAt, review.mapping_id, review.mapping_version, requestId),
      c.env.DB.prepare(
        "UPDATE outcome_review_requests SET status='published' " +
        "WHERE review_request_id=? AND status='approved' " +
        "AND EXISTS (SELECT 1 FROM outcome_task_mappings m " +
        "WHERE m.mapping_id=outcome_review_requests.mapping_id " +
        "AND m.version=outcome_review_requests.mapping_version AND m.status='published')",
      ).bind(requestId),
      c.env.DB.prepare(
        "INSERT OR IGNORE INTO outcome_review_events (event_id,review_request_id,actor_user_id,event_type,metadata_json) " +
        "SELECT ?,?,?,'published',? WHERE EXISTS (SELECT 1 FROM outcome_review_requests " +
        "WHERE review_request_id=? AND status='published')",
      ).bind(
        "outcome-review-published:" + requestId, requestId, actor,
        JSON.stringify({ status: "published", source: "admin_api" }),
        requestId,
      ),
      createAdminAuditStatement(c.env.DB, {
        actorUserId: actor,
        action: "outcome.mapping.published",
        resourceType: "outcome_mapping",
        resourceId: review.mapping_id,
        requestId: c.get("requestId"),
        metadata: { version: review.mapping_version, status: "published", source: "admin_api" },
      }, true),
    ]);

    const saved = await c.env.DB.prepare(
      "SELECT r.status,m.status AS mapping_status,o.status AS outcome_status " +
      "FROM outcome_review_requests r " +
      "JOIN outcome_task_mappings m ON m.mapping_id=r.mapping_id AND m.version=r.mapping_version " +
      "JOIN learning_outcomes o ON o.outcome_id=r.outcome_id AND o.version=r.outcome_version " +
      "WHERE r.review_request_id=? LIMIT 1",
    ).bind(requestId).first<{ status: string; mapping_status: string; outcome_status: string }>();
    if (!saved || saved.status !== "published" || saved.mapping_status !== "published" ||
        saved.outcome_status !== "published") {
      return c.json(errorBody("OUTCOME_PUBLISH_CONFLICT", "The outcome mapping could not be published atomically.", c.get("requestId")), 409);
    }
    return c.json({
      data: {
        reviewRequestId: requestId,
        mappingId: review.mapping_id,
        mappingVersion: review.mapping_version,
        outcomeId: review.outcome_id,
        outcomeVersion: review.outcome_version,
        status: "published",
      },
    });
  },
);

export default outcomes;

export const publicOutcomeRoutes = new Hono<AppEnv>();

publicOutcomeRoutes.get(
  "/outcomes/:outcomeId/versions/:version",
  async (c) => {
    const version = Number(c.req.param("version"));
    if (!Number.isInteger(version) || version < 1) {
      return c.json(errorBody("INVALID_OUTCOME_VERSION", "The outcome version must be a positive integer.", c.get("requestId")), 400);
    }
    const row = await getOutcome(c.env.DB, c.req.param("outcomeId"), version);
    if (!row || row.status !== "published") {
      return c.json(errorBody("OUTCOME_VERSION_NOT_FOUND", "Published outcome version was not found.", c.get("requestId")), 404);
    }
    const definition = parseStoredOutcome(row);
    if (!definition) {
      return c.json(errorBody("INVALID_STORED_OUTCOME", "The published outcome definition is invalid.", c.get("requestId")), 500);
    }
    return c.json({
      data: {
        outcomeId: definition.outcomeId,
        version: definition.version,
        definition,
      },
      meta: { requestId: c.get("requestId") },
    });
  },
);
