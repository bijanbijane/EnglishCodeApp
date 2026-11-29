#!/usr/bin/env python3
"""Exercise the backend's migration chain and critical SQLite/D1 SQL invariants.

This is a SQLite compatibility test. It does not replace a Cloudflare Local D1
or concurrent Worker integration test.
"""
from pathlib import Path
import json
import sqlite3
import tempfile

ROOT = Path(__file__).resolve().parents[1]
MIGRATIONS = ROOT / "database" / "migrations"
SEED = ROOT / "database" / "seeds" / "0001_demo.sql"


def run_batch(db: sqlite3.Connection, statements: list[tuple[str, tuple]]) -> list[sqlite3.Cursor]:
    db.execute("BEGIN IMMEDIATE")
    try:
        results = []
        for sql, params in statements:
            results.append(db.execute(sql, params))
        db.commit()
        return results
    except Exception:
        db.rollback()
        raise


def main() -> None:
    with tempfile.TemporaryDirectory(prefix="englishcode-sql-") as temp:
        db = sqlite3.connect(Path(temp) / "backend.sqlite")
        db.row_factory = sqlite3.Row
        db.execute("PRAGMA foreign_keys = ON")

        backfill_fixture_created = False
        for migration in sorted(MIGRATIONS.glob("*.sql")):
            if migration.name == "0016_immutable_learning_events.sql":
                # Apply the demo seed before 0016, then create a legacy completed
                # attempt to prove the migration backfills pre-existing history.
                db.executescript(SEED.read_text(encoding="utf-8"))
                db.execute(
                    "INSERT INTO users (id, display_name) VALUES (?, ?)",
                    ("migration-backfill-user", "Migration Backfill User"),
                )
                db.execute(
                    """INSERT INTO lesson_attempts
                         (id,user_id,lesson_id,status,score,started_at,completed_at,
                          lesson_version,lesson_version_id,assessment_policy_version_id)
                       VALUES (?,?,?,'completed',87,?,?,1,?,?)""",
                    (
                        "migration-backfill-attempt",
                        "migration-backfill-user",
                        "lesson-greetings-001",
                        "2026-11-26T14:00:00.000Z",
                        "2026-11-26T14:05:00.000Z",
                        "lesson-greetings-001:v1",
                        "percentage-v1",
                    ),
                )
                db.commit()

                db.executescript(migration.read_text(encoding="utf-8"))
                backfilled = db.execute(
                    """SELECT event_id,user_id,event_type,aggregate_id,lesson_id,score,
                              occurred_at,
                              json_extract(payload_json,'$.lessonVersionId') AS lesson_version_id
                       FROM learning_events WHERE aggregate_id=?""",
                    ("migration-backfill-attempt",),
                ).fetchone()
                assert backfilled is not None, "migration 0016 must backfill completed attempts"
                assert backfilled["event_id"] == "attempt-completed:migration-backfill-attempt"
                assert backfilled["user_id"] == "migration-backfill-user"
                assert backfilled["event_type"] == "lesson_attempt_completed"
                assert backfilled["lesson_id"] == "lesson-greetings-001"
                assert backfilled["score"] == 87
                assert backfilled["occurred_at"] == "2026-11-26T14:05:00.000Z"
                assert backfilled["lesson_version_id"] == "lesson-greetings-001:v1"
                backfill_fixture_created = True
            else:
                db.executescript(migration.read_text(encoding="utf-8"))
        db.executescript(SEED.read_text(encoding="utf-8"))
        a1_seed = ROOT / "database" / "seeds" / "0002_a1_foundations.sql"
        a1_seed_sql = a1_seed.read_text(encoding="utf-8")
        db.executescript(a1_seed_sql)
        db.executescript(a1_seed_sql)  # Reapplying a published seed must be idempotent.
        a1_unit_02_seed = ROOT / "database" / "seeds" / "0003_a1_unit_02.sql"
        a1_unit_02_sql = a1_unit_02_seed.read_text(encoding="utf-8")
        db.executescript(a1_unit_02_sql)
        db.executescript(a1_unit_02_sql)  # Unit 2 must also be idempotent.
        a1_unit_03_seed = ROOT / "database" / "seeds" / "0004_a1_unit_03.sql"
        a1_unit_03_sql = a1_unit_03_seed.read_text(encoding="utf-8")
        db.executescript(a1_unit_03_sql)
        db.executescript(a1_unit_03_sql)  # Unit 3 must also be idempotent.
        a1_unit_04_seed = ROOT / "database" / "seeds" / "0005_a1_unit_04.sql"
        a1_unit_04_sql = a1_unit_04_seed.read_text(encoding="utf-8")
        db.executescript(a1_unit_04_sql)
        db.executescript(a1_unit_04_sql)  # Unit 4 must also be idempotent.
        a1_unit_05_seed = ROOT / "database" / "seeds" / "0006_a1_unit_05.sql"
        a1_unit_05_sql = a1_unit_05_seed.read_text(encoding="utf-8")
        db.executescript(a1_unit_05_sql)
        db.executescript(a1_unit_05_sql)  # Unit 5 must also be idempotent.
        a1_unit_06_seed = ROOT / "database" / "seeds" / "0007_a1_unit_06.sql"
        a1_unit_06_sql = a1_unit_06_seed.read_text(encoding="utf-8")
        db.executescript(a1_unit_06_sql)
        db.executescript(a1_unit_06_sql)  # Unit 6 must also be idempotent.
        a1_unit_07_seed = ROOT / "database" / "seeds" / "0008_a1_unit_07.sql"
        a1_unit_07_sql = a1_unit_07_seed.read_text(encoding="utf-8")
        db.executescript(a1_unit_07_sql)
        db.executescript(a1_unit_07_sql)  # Unit 7 must also be idempotent.
        a1_unit_08_seed = ROOT / "database" / "seeds" / "0009_a1_unit_08.sql"
        a1_unit_08_sql = a1_unit_08_seed.read_text(encoding="utf-8")
        db.executescript(a1_unit_08_sql)
        db.executescript(a1_unit_08_sql)  # Unit 8 must also be idempotent.
        a1_unit_09_seed = ROOT / "database" / "seeds" / "0010_a1_unit_09.sql"
        a1_unit_09_sql = a1_unit_09_seed.read_text(encoding="utf-8")
        db.executescript(a1_unit_09_sql)
        db.executescript(a1_unit_09_sql)  # Unit 9 must also be idempotent.

        a2_seed = ROOT / "database" / "seeds" / "0011_a2_requesting_clarification.sql"
        a2_seed_sql = a2_seed.read_text(encoding="utf-8")
        db.executescript(a2_seed_sql)
        db.executescript(a2_seed_sql)  # The legacy A2 fixture must be idempotent.
        a2_upgrade_seed = ROOT / "database" / "seeds" / "0012_a2_requesting_clarification_v2.sql"
        a2_upgrade_sql = a2_upgrade_seed.read_text(encoding="utf-8")
        db.executescript(a2_upgrade_sql)
        db.executescript(a2_upgrade_sql)  # Versioned instructional upgrade must be idempotent.

        a2_lesson = db.execute(
            """SELECT l.current_published_version_id,lv.status,lv.outcome_mapping_required,lv.learning_content_json
               FROM lessons l JOIN lesson_versions lv ON lv.id=l.current_published_version_id
               WHERE l.id='a2-clarification-01'"""
        ).fetchone()
        assert a2_lesson is not None
        assert a2_lesson["current_published_version_id"] == "a2-clarification-01:v2"
        assert a2_lesson["status"] == "published"
        assert a2_lesson["outcome_mapping_required"] == 1
        legacy_a2_v1 = db.execute(
            "SELECT status,learning_content_json FROM lesson_versions WHERE id='a2-clarification-01:v1'"
        ).fetchone()
        assert legacy_a2_v1["status"] == "published"
        assert legacy_a2_v1["learning_content_json"] == "{}"
        a2_learning_content = json.loads(a2_lesson["learning_content_json"])
        assert a2_learning_content["schemaVersion"] == 1
        assert [stage["type"] for stage in a2_learning_content["stages"]][:5] == [
            "context", "input", "noticing", "guided_practice", "independent_practice"
        ]
        assert db.execute(
            "SELECT COUNT(*) FROM outcome_task_mapping_tasks WHERE mapping_id='a2-clarification-mcq' AND mapping_version=2 AND lesson_version_id='a2-clarification-01:v2'"
        ).fetchone()[0] == 4
        assert db.execute(
            "SELECT status FROM outcome_task_mappings WHERE mapping_id='a2-clarification-mcq' AND version=2"
        ).fetchone()[0] == "published"
        assert db.execute(
            "SELECT status FROM outcome_task_mappings WHERE mapping_id='a2-clarification-mcq' AND version=1"
        ).fetchone()[0] == "published"
        assert db.execute(
            "SELECT status FROM learning_outcomes WHERE outcome_id='a2.reception.clarification-selection' AND version=1"
        ).fetchone()[0] == "published"

        a1_counts = db.execute(
            """SELECT COUNT(*) AS lesson_count,
                      SUM(CASE WHEN lv.status='published'
                                AND l.current_published_version_id=lv.id THEN 1 ELSE 0 END) AS published_count
               FROM lessons l
               JOIN lesson_versions lv ON lv.lesson_id=l.id
               WHERE l.course_id='course-a1-foundations'"""
        ).fetchone()
        assert a1_counts["lesson_count"] == 45, a1_counts
        assert a1_counts["published_count"] == 45, a1_counts
        assert db.execute(
            """SELECT COUNT(*) FROM question_versions qv
               JOIN lesson_versions lv ON lv.id=qv.lesson_version_id
               JOIN lessons l ON l.id=lv.lesson_id
               WHERE l.course_id='course-a1-foundations' AND lv.status='published'"""
        ).fetchone()[0] == 180

        # Telegram identity + replay-gated session issuance.
        now = "2026-11-26T15:00:00.000Z"
        expiry = "2026-12-26T15:00:00.000Z"
        fingerprint = "f" * 64
        identity_statements = [
            (
                """INSERT INTO users (id, display_name)
                   SELECT ?, ? WHERE NOT EXISTS (
                     SELECT 1 FROM external_identities
                     WHERE provider = 'telegram' AND provider_user_id = ?
                   ) ON CONFLICT(id) DO NOTHING""",
                ("user-telegram-1", "Test User", "123456789"),
            ),
            (
                """INSERT INTO external_identities (id, user_id, provider, provider_user_id)
                   SELECT ?, ?, 'telegram', ?
                   WHERE EXISTS (SELECT 1 FROM users WHERE id = ?)
                   ON CONFLICT(provider, provider_user_id) DO NOTHING""",
                ("identity-1", "user-telegram-1", "123456789", "user-telegram-1"),
            ),
            (
                """INSERT INTO telegram_auth_replays (fingerprint, expires_at)
                   VALUES (?, ?) ON CONFLICT(fingerprint) DO NOTHING""",
                (fingerprint, expiry),
            ),
            (
                """INSERT INTO sessions (id, user_id, token_hash, expires_at)
                   SELECT ?, user_id, ?, ? FROM external_identities
                   WHERE provider = 'telegram' AND provider_user_id = ?
                     AND changes() = 1""",
                ("session-1", "a" * 64, expiry, "123456789"),
            ),
        ]
        results = run_batch(db, identity_statements)
        assert results[2].rowcount == 1, "first replay fingerprint must be inserted"
        assert results[3].rowcount == 1, "first valid initData must issue one session"

        replay_statements = [
            (
                """INSERT INTO telegram_auth_replays (fingerprint, expires_at)
                   VALUES (?, ?) ON CONFLICT(fingerprint) DO NOTHING""",
                (fingerprint, expiry),
            ),
            (
                """INSERT INTO sessions (id, user_id, token_hash, expires_at)
                   SELECT ?, user_id, ?, ? FROM external_identities
                   WHERE provider = 'telegram' AND provider_user_id = ?
                     AND changes() = 1""",
                ("session-replay", "b" * 64, expiry, "123456789"),
            ),
        ]
        replay_results = run_batch(db, replay_statements)
        assert replay_results[0].rowcount == 0, "duplicate replay must not win"
        assert replay_results[1].rowcount == 0, "duplicate replay must not issue a session"
        assert db.execute("SELECT COUNT(*) FROM sessions").fetchone()[0] == 1

        # Published version pointers and immutable question content.
        published = db.execute(
            """SELECT l.current_published_version_id, lv.status
               FROM lessons l JOIN lesson_versions lv
                 ON lv.id = l.current_published_version_id
               WHERE l.id = ?""",
            ("lesson-greetings-001",),
        ).fetchone()
        assert published and published["status"] == "published"
        assert db.execute(
            "SELECT COUNT(*) FROM question_versions WHERE lesson_version_id = ?",
            (published["current_published_version_id"],),
        ).fetchone()[0] == 2

        # Public lesson detail must read descriptive content from the immutable
        # published version, not the mutable legacy lesson row.
        db.execute(
            "UPDATE lessons SET description=? WHERE id=?",
            ("Stale legacy description", "lesson-greetings-001"),
        )
        published_detail = db.execute(
            """SELECT l.id, l.course_id, l.slug, lv.title, lv.description, lv.level,
                      lv.position, lv.version, lv.id AS lesson_version_id
               FROM lessons l
               JOIN lesson_versions lv ON lv.id = l.current_published_version_id
               WHERE l.id = ? AND l.status = 'published' AND lv.status = 'published'
               LIMIT 1""",
            ("lesson-greetings-001",),
        ).fetchone()
        assert published_detail["description"] == "Practice common greetings and polite introductions."
        assert published_detail["description"] != "Stale legacy description"
        db.commit()
        try:
            db.execute(
                "UPDATE lesson_versions SET learning_content_json=? WHERE id=?",
                ("{}", published["current_published_version_id"]),
            )
            db.commit()
            raise AssertionError("published lesson learning content must be immutable")
        except sqlite3.IntegrityError:
            db.rollback()

        # Attempt creation pins a published lesson and assessment policy, then snapshots
        # the exact published question versions and their weights in one transaction.
        attempt_id = "attempt-1"
        user_id = "user-telegram-1"
        lesson_id = "lesson-greetings-001"
        attempt_results = run_batch(db, [
            (
                """INSERT INTO lesson_attempts
                     (id,user_id,lesson_id,lesson_version,lesson_version_id,assessment_policy_version_id,status)
                   SELECT ?,?,l.id,lv.version,lv.id,ap.id,'in_progress'
                   FROM lessons l
                   JOIN lesson_versions lv ON lv.id=l.current_published_version_id
                   JOIN assessment_policy_versions ap ON ap.id='percentage-v1'
                   WHERE l.id=? AND l.status='published' AND lv.status='published'
                     AND EXISTS (SELECT 1 FROM question_versions WHERE lesson_version_id=lv.id)""",
                (attempt_id, user_id, lesson_id),
            ),
            (
                """INSERT INTO attempt_questions
                     (attempt_id,question_id,question_version_id,question_type,prompt,options_json,answer_key,position,question_weight)
                   SELECT ?,q.source_question_id,q.id,q.question_type,q.prompt,q.options_json,q.answer_key,q.position,q.weight
                   FROM question_versions q
                   JOIN lesson_attempts a ON a.lesson_version_id=q.lesson_version_id
                   WHERE a.id=? AND a.user_id=? AND a.status='in_progress' AND changes()=1""",
                (attempt_id, attempt_id, user_id),
            ),
        ])
        assert attempt_results[0].rowcount == 1
        assert attempt_results[1].rowcount == 2, "all published question versions must be snapshotted"

        original_prompt = db.execute(
            "SELECT prompt FROM attempt_questions WHERE attempt_id=? AND question_id=?",
            (attempt_id, "question-greetings-001"),
        ).fetchone()[0]
        try:
            db.execute(
                "UPDATE question_versions SET prompt=? WHERE source_question_id=?",
                ("Forbidden published mutation", "question-greetings-001"),
            )
            raise AssertionError("published question versions must be immutable")
        except sqlite3.IntegrityError:
            db.rollback()
        db.execute(
            "UPDATE questions SET prompt=?,answer_key=? WHERE id=?",
            ("Mutated source prompt", "b", "question-greetings-001"),
        )
        db.commit()
        snapshot = db.execute(
            "SELECT prompt,answer_key,question_weight FROM attempt_questions WHERE attempt_id=? AND question_id=?",
            (attempt_id, "question-greetings-001"),
        ).fetchone()
        assert snapshot["prompt"] == original_prompt
        assert snapshot["answer_key"] == "a", "attempt must retain the original answer key"
        assert snapshot["question_weight"] == 1

        # Server-side answer insert uses the attempt snapshot and unique key.
        answer_sql = """INSERT INTO attempt_answers
             (id, attempt_id, question_id, submitted_answer, is_correct)
           SELECT ?, a.id, q.question_id, ?, ?
           FROM lesson_attempts a JOIN attempt_questions q ON q.attempt_id = a.id
           WHERE a.id = ? AND a.user_id = ? AND a.status = 'in_progress'
             AND q.question_id = ?
           ON CONFLICT(attempt_id, question_id) DO NOTHING"""
        answer_params = ("answer-1", "a", 1, attempt_id, user_id, "question-greetings-001")
        assert db.execute(answer_sql, answer_params).rowcount == 1
        assert db.execute(answer_sql, ("answer-duplicate", "a", 1, attempt_id, user_id, "question-greetings-001")).rowcount == 0
        assert db.execute(
            "SELECT submitted_answer, is_correct FROM attempt_answers WHERE attempt_id = ? AND question_id = ?",
            (attempt_id, "question-greetings-001"),
        ).fetchone()["is_correct"] == 1
        db.commit()

        # Completion and progress upsert: only the winning state transition counts.
        completed_at = "2026-11-26T15:01:00.000Z"
        completion_sql = """UPDATE lesson_attempts
           SET status = 'completed',
               score = COALESCE((
                 SELECT CAST(ROUND(
                   100.0 * SUM(CASE WHEN aa.is_correct = 1 THEN q.question_weight ELSE 0 END) /
                   NULLIF(SUM(q.question_weight), 0)
                 ) AS INTEGER)
                 FROM attempt_questions q
                 LEFT JOIN attempt_answers aa
                   ON aa.attempt_id = lesson_attempts.id AND aa.question_id = q.question_id
                 WHERE q.attempt_id = lesson_attempts.id
               ), 0),
               completed_at = ?
           WHERE id = ? AND user_id = ? AND status = 'in_progress'"""
        event_sql = """INSERT INTO learning_events
             (event_id,user_id,event_type,aggregate_id,lesson_id,score,occurred_at,payload_json)
           SELECT 'attempt-completed:' || a.id,a.user_id,'lesson_attempt_completed',a.id,
                  a.lesson_id,a.score,a.completed_at,
                  json_object('attemptId',a.id,'lessonId',a.lesson_id,
                    'lessonVersion',a.lesson_version,'lessonVersionId',a.lesson_version_id,
                    'assessmentPolicyVersionId',a.assessment_policy_version_id,
                    'score',a.score,'completedAt',a.completed_at)
           FROM lesson_attempts a
           WHERE a.id=? AND a.user_id=? AND a.status='completed'
             AND a.completed_at=? AND a.score IS NOT NULL
           ON CONFLICT(event_type,aggregate_id) DO NOTHING"""
        progress_sql = """INSERT INTO user_progress
             (user_id, lesson_id, best_score, completed_count, last_completed_at)
           SELECT user_id, lesson_id, score, 1, completed_at FROM lesson_attempts
           WHERE id = ? AND status = 'completed' AND completed_at = ? AND changes() = 1
           ON CONFLICT(user_id, lesson_id) DO UPDATE SET
             best_score = MAX(user_progress.best_score, excluded.best_score),
             completed_count = user_progress.completed_count + 1,
             last_completed_at = excluded.last_completed_at"""
        completion_results = run_batch(db, [
            (completion_sql, (completed_at, attempt_id, user_id)),
            # Keep changes() adjacent to the winning attempt transition, as in the Worker D1 batch.
            (progress_sql, (attempt_id, completed_at)),
            (event_sql, (attempt_id, user_id, completed_at)),
        ])
        assert [result.rowcount for result in completion_results] == [1, 1, 1]
        event = db.execute(
            """SELECT event_type,aggregate_id,score,
                      json_extract(payload_json,'$.attemptId') AS payload_attempt_id
               FROM learning_events WHERE aggregate_id=?""",
            (attempt_id,),
        ).fetchone()
        assert event["event_type"] == "lesson_attempt_completed"
        assert event["aggregate_id"] == attempt_id and event["payload_attempt_id"] == attempt_id
        try:
            db.execute("UPDATE learning_events SET score=0 WHERE aggregate_id=?", (attempt_id,))
            raise AssertionError("learning events must be immutable")
        except sqlite3.IntegrityError:
            db.rollback()
        try:
            db.execute("DELETE FROM learning_events WHERE aggregate_id=?", (attempt_id,))
            raise AssertionError("learning events must not be directly deleted")
        except sqlite3.IntegrityError:
            db.rollback()
        # Repeating completion must not create another event or increment progress.
        repeated_results = run_batch(db, [
            (completion_sql, ("2026-11-26T15:02:00.000Z", attempt_id, user_id)),
            # A no-op completion must leave changes() at zero for the progress projection.
            (progress_sql, (attempt_id, "2026-11-26T15:02:00.000Z")),
            (event_sql, (attempt_id, user_id, "2026-11-26T15:02:00.000Z")),
        ])
        assert [result.rowcount for result in repeated_results] == [0, 0, 0]
        progress = db.execute(
            "SELECT completed_count, best_score FROM user_progress WHERE user_id = ? AND lesson_id = ?",
            (user_id, lesson_id),
        ).fetchone()
        assert progress["completed_count"] == 1, "duplicate completion must not double-count progress"
        assert db.execute(
            "SELECT COUNT(*) FROM learning_events WHERE user_id=?",
            (user_id,),
        ).fetchone()[0] == 1, "completion must create exactly one event for the active test user"

        # Parent-user deletion must cascade despite the direct-delete guard trigger.
        db.execute("INSERT INTO users (id,display_name) VALUES (?,?)", ("cascade-user-1", "Cascade User"))
        db.execute(
            """INSERT INTO learning_events
                 (event_id,user_id,event_type,aggregate_id,lesson_id,score,occurred_at,payload_json)
               VALUES (?,?,?,?,?,?,?,json_object('attemptId',?))""",
            ("cascade-event-1", "cascade-user-1", "lesson_attempt_completed", "cascade-attempt-1",
             lesson_id, 75, completed_at, "cascade-attempt-1"),
        )
        db.commit()
        db.execute("DELETE FROM users WHERE id=?", ("cascade-user-1",))
        assert db.execute(
            "SELECT COUNT(*) FROM learning_events WHERE user_id=?",
            ("cascade-user-1",),
        ).fetchone()[0] == 0, "parent user deletion must cascade learning events"
        db.commit()

        # RBAC, append-only audit, no-self-review and publish state machine.
        db.execute("INSERT INTO users (id,display_name) VALUES (?,?)", ("reviewer-1", "Reviewer"))
        db.execute("INSERT INTO users (id,display_name) VALUES (?,?)", ("admin-1", "Admin"))
        db.execute(
            "INSERT INTO user_roles (id,user_id,role,granted_by) VALUES (?,?,?,?)",
            ("role-author", user_id, "content_author", None),
        )
        db.execute(
            "INSERT INTO user_roles (id,user_id,role,granted_by) VALUES (?,?,?,?)",
            ("role-reviewer", "reviewer-1", "content_reviewer", None),
        )
        db.execute(
            "INSERT INTO user_roles (id,user_id,role,granted_by) VALUES (?,?,?,?)",
            ("role-admin", "admin-1", "admin", None),
        )
        # Commit valid principals and grants before testing the expected constraint failure.
        # sqlite3.Connection.rollback() otherwise removes the whole pending setup transaction.
        db.commit()
        try:
            db.execute(
                "INSERT INTO user_roles (id,user_id,role,granted_by) VALUES (?,?,?,?)",
                ("role-author-duplicate", user_id, "content_author", None),
            )
            raise AssertionError("duplicate active role grant must fail")
        except sqlite3.IntegrityError:
            db.rollback()

        draft_version_id = lesson_id + ":v2"
        db.execute(
            """INSERT INTO lesson_versions
                 (id,lesson_id,version,title,description,level,position,status,created_by_user_id)
               VALUES (?,?,2,?,?, 'A2',1,'draft',?)""",
            (draft_version_id, lesson_id, "Greetings v2", "Draft version", user_id),
        )
        db.execute(
            """INSERT INTO question_versions
                 (id,lesson_version_id,source_question_id,question_type,prompt,options_json,answer_key,explanation,weight,position)
               VALUES (?,?,?,?,?,?,?,?,?,?)""",
            ("question-greetings-001:v2", draft_version_id, "question-greetings-001",
             "multiple_choice", "New prompt", '[{"id":"a","text":"A"},{"id":"b","text":"B"}]',
             "a", "", 2, 1),
        )
        db.execute(
            """INSERT INTO content_review_requests
                 (id,lesson_version_id,author_user_id,status)
               VALUES ('review-1',?,?, 'pending')""",
            (draft_version_id, user_id),
        )
        db.commit()

        try:
            db.execute(
                """UPDATE content_review_requests
                   SET status='approved',reviewed_by_user_id=?,reviewed_at=?
                   WHERE id='review-1'""",
                (user_id, now),
            )
            raise AssertionError("an author must not review their own content")
        except sqlite3.IntegrityError:
            db.rollback()

        reviewer_time = "2026-11-26T15:03:00.000Z"
        db.execute(
            """UPDATE content_review_requests
               SET status='approved',reviewed_by_user_id=?,reviewed_at=?,reason_code='approved'
               WHERE id='review-1' AND status='pending' AND author_user_id<>?""",
            ("reviewer-1", reviewer_time, "reviewer-1"),
        )
        db.execute(
            """INSERT INTO content_review_events (id,request_id,actor_user_id,event_type,reason_code)
               SELECT 'review-event-approved','review-1','reviewer-1','approved','approved'
               WHERE changes()=1"""
        )
        db.commit()

        publish_time = "2026-11-26T15:04:00.000Z"
        publish_results = run_batch(db, [
            (
                """UPDATE lesson_versions SET status='published',published_at=?
                   WHERE id=? AND lesson_id=? AND status='draft'
                     AND EXISTS (SELECT 1 FROM content_review_requests WHERE id='review-1' AND status='approved')""",
                (publish_time, draft_version_id, lesson_id),
            ),
            (
                """UPDATE lessons SET status='published',current_published_version_id=?
                   WHERE id=? AND changes()=1
                     AND EXISTS (SELECT 1 FROM lesson_versions WHERE id=? AND status='published')""",
                (draft_version_id, lesson_id, draft_version_id),
            ),
            (
                """UPDATE content_review_requests SET status='published'
                   WHERE id='review-1' AND status='approved' AND changes()=1""",
                (),
            ),
            (
                """INSERT INTO content_review_events (id,request_id,actor_user_id,event_type)
                   SELECT 'review-event-published','review-1','admin-1','published' WHERE changes()=1""",
                (),
            ),
            (
                """INSERT INTO admin_audit_events
                     (id,actor_user_id,action,resource_type,resource_id,request_id,metadata_json)
                   SELECT 'audit-publish','admin-1','content.version.published','lesson_version',?,
                          'request-publish-0001','{"version":2,"status":"published"}'
                   WHERE changes()=1""",
                (draft_version_id,),
            ),
        ])
        assert [result.rowcount for result in publish_results] == [1, 1, 1, 1, 1]
        assert db.execute(
            "SELECT current_published_version_id FROM lessons WHERE id=?",
            (lesson_id,),
        ).fetchone()[0] == draft_version_id

        try:
            db.execute(
                "UPDATE admin_audit_events SET action='tampered' WHERE id='audit-publish'"
            )
            raise AssertionError("admin audit events must be append-only")
        except sqlite3.IntegrityError:
            db.rollback()

        # Ownership predicate must prevent another user from reading this attempt.
        foreign_attempt = db.execute(
            "SELECT id FROM lesson_attempts WHERE id = ? AND user_id = ?",
            (attempt_id, "some-other-user"),
        ).fetchone()
        assert foreign_attempt is None

        index_names = {
            row[0] for row in db.execute(
                "SELECT name FROM sqlite_master WHERE type='index'"
            )
        }
        required_indexes = {
            "idx_admin_audit_created_id",
            "idx_admin_audit_resource_created_id",
            "idx_content_review_status_submitted_id",
            "idx_lesson_attempts_user_completed",
        }
        missing_indexes = required_indexes - index_names
        assert not missing_indexes, f"missing admin read indexes: {sorted(missing_indexes)}"

        audit_plan = [
            row["detail"] for row in db.execute(
                """EXPLAIN QUERY PLAN
                   SELECT id,created_at FROM admin_audit_events
                   WHERE resource_type=?
                   ORDER BY created_at DESC,id DESC LIMIT ?""",
                ("lesson_version", 26),
            )
        ]
        assert any("idx_admin_audit_resource_created_id" in detail for detail in audit_plan), audit_plan
        assert not any("USE TEMP B-TREE" in detail for detail in audit_plan), audit_plan

        violations = db.execute("PRAGMA foreign_key_check").fetchall()
        assert not violations, f"foreign key violations: {violations}"
        assert db.execute("PRAGMA integrity_check").fetchone()[0] == "ok"
        db.close()

    print("SQLite migration, replay gate, immutable attempt snapshot, answer idempotency,")
    print("completion/progress single-winner behavior, immutable events, user-delete cascade, ownership, and integrity checks passed.")
    print("Note: this is SQLite compatibility evidence, not a Cloudflare Local D1 concurrency test.")


if __name__ == "__main__":
    main()
