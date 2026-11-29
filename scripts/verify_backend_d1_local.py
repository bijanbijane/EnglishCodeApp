#!/usr/bin/env python3
"""Run the backend against Wrangler's local D1 runtime and verify critical flows."""

from concurrent.futures import ThreadPoolExecutor
import hashlib
import hmac
import json
import shutil
import secrets
import subprocess
import tempfile
import time
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
BACKEND = ROOT / "apps" / "backend"
DATABASE = "englishcodeapp-dev"
BOT_TOKEN = "local-test-bot-token"
BASE_URL = "http://127.0.0.1:8796"
PERSIST_DIR = Path(tempfile.mkdtemp(prefix="englishcode-d1-local-"))


def run(command):
    result = subprocess.run(
        command,
        cwd=BACKEND,
        text=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        check=False,
    )
    if result.returncode != 0:
        raise RuntimeError(
            f"Command failed ({result.returncode}): {' '.join(command)}\n{result.stdout}"
        )
    return result.stdout


def run_expect_failure(command, expected_message):
    result = subprocess.run(
        command,
        cwd=BACKEND,
        text=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        check=False,
    )
    if result.returncode == 0 or expected_message not in result.stdout:
        raise AssertionError(
            f"Expected command failure containing {expected_message!r}; "
            f"exit={result.returncode} output={result.stdout}"
        )
    return result.stdout


def request(
    method, path, token=None, payload=None, ip="203.0.113.10", include_headers=False, extra_headers=None
):
    headers = {
        "Accept": "application/json",
        "CF-Connecting-IP": ip,
    }
    if extra_headers:
        headers.update(extra_headers)
    data = None
    if payload is not None:
        headers["Content-Type"] = "application/json"
        data = json.dumps(payload, separators=(",", ":")).encode()
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = Request(BASE_URL + path, data=data, headers=headers, method=method)
    try:
        with urlopen(req, timeout=12) as response:
            status = response.status
            body = response.read()
            response_headers = dict(response.headers.items())
    except HTTPError as error:
        status = error.code
        body = error.read()
        response_headers = dict(error.headers.items())
    parsed = json.loads(body.decode() or "{}")
    if include_headers:
        return status, parsed, response_headers
    return status, parsed


def expect_status(result, expected, label):
    status, body = result
    if status != expected:
        raise AssertionError(
            f"{label}: expected HTTP {expected}, received {status}: {json.dumps(body)}"
        )
    return body


def make_init_data(user_id, first_name, query_id=None):
    values = {
        "auth_date": str(int(time.time())),
        "query_id": query_id or f"local-test-{user_id}",
        "user": json.dumps(
            {"id": user_id, "first_name": first_name},
            separators=(",", ":"),
        ),
    }
    data_check_string = "\n".join(
        f"{key}={value}" for key, value in sorted(values.items())
    )
    secret_key = hmac.new(
        BOT_TOKEN.encode(), b"WebAppData", hashlib.sha256
    ).digest()
    values["hash"] = hmac.new(
        secret_key, data_check_string.encode(), hashlib.sha256
    ).hexdigest()
    return urlencode(values)


def wait_for_worker(process, log_path):
    for _ in range(60):
        if process.poll() is not None:
            raise RuntimeError(
                "Wrangler dev exited before becoming ready:\n"
                + log_path.read_text(errors="replace")[-12000:]
            )
        try:
            status, body = request("GET", "/api/v1/health")
            if status == 200 and body.get("status") == "ok":
                return
        except (URLError, TimeoutError, ValueError, json.JSONDecodeError):
            pass
        time.sleep(0.5)
    raise TimeoutError(
        "Wrangler dev did not become ready:\n"
        + log_path.read_text(errors="replace")[-12000:]
    )



def query_progress_projection(persist):
    query_file = PERSIST_DIR / "progress-projection-snapshot.sql"
    query_file.write_text(
        "SELECT user_id, lesson_id, best_score, completed_count, last_completed_at "
        "FROM user_progress ORDER BY user_id, lesson_id;",
        encoding="utf-8",
    )
    output = run([
        "npx", "wrangler", "d1", "execute", DATABASE,
        "--local", "--persist-to", persist, f"--file={query_file}", "--json",
    ])
    payload = json.loads(output)
    rows = payload[0]["results"] if isinstance(payload, list) else payload["results"]
    return rows


def query_event_progress_projection(persist):
    query_file = PERSIST_DIR / "event-progress-projection.sql"
    query_file.write_text(
        "SELECT user_id, lesson_id, MAX(score) AS best_score, "
        "COUNT(*) AS completed_count, MAX(occurred_at) AS last_completed_at "
        "FROM learning_events WHERE event_type='lesson_attempt_completed' "
        "GROUP BY user_id, lesson_id ORDER BY user_id, lesson_id;",
        encoding="utf-8",
    )
    output = run([
        "npx", "wrangler", "d1", "execute", DATABASE,
        "--local", "--persist-to", persist, f"--file={query_file}", "--json",
    ])
    payload = json.loads(output)
    rows = payload[0]["results"] if isinstance(payload, list) else payload["results"]
    return rows


def run_progress_rebuild_integration(persist):
    """Exercise the actual D1 batch helper and verify rollback on insert failure."""
    harness_log = PERSIST_DIR / "progress-rebuild-worker.log"
    harness = subprocess.Popen(
        [
            "npx", "wrangler", "dev", "--config", "wrangler.progress-test.jsonc",
            "--local", "--ip", "127.0.0.1", "--port", "8797",
            "--persist-to", persist,
        ],
        cwd=BACKEND,
        stdout=harness_log.open("w", encoding="utf-8"),
        stderr=subprocess.STDOUT,
        text=True,
    )
    try:
        ready = False
        for _ in range(60):
            if harness.poll() is not None:
                raise RuntimeError(
                    "Progress rebuild test Worker exited early:\n"
                    + harness_log.read_text(errors="replace")[-10000:]
                )
            try:
                urlopen("http://127.0.0.1:8797/not-found", timeout=2)
            except HTTPError as error:
                if error.code == 404:
                    ready = True
                    break
            except (URLError, TimeoutError):
                pass
            time.sleep(0.5)
        if not ready:
            raise TimeoutError(
                "Progress rebuild test Worker did not become ready:\n"
                + harness_log.read_text(errors="replace")[-10000:]
            )

        before = query_progress_projection(persist)
        expected = query_event_progress_projection(persist)
        assert expected, "Expected completion events before progress rebuild"

        trigger_sql = PERSIST_DIR / "force-progress-rebuild-failure.sql"
        trigger_sql.write_text(
            "CREATE TRIGGER test_fail_progress_rebuild "
            "BEFORE INSERT ON user_progress BEGIN "
            "SELECT RAISE(ABORT, 'forced progress rebuild failure'); END;",
            encoding="utf-8",
        )
        run([
            "npx", "wrangler", "d1", "execute", DATABASE,
            "--local", "--persist-to", persist, f"--file={trigger_sql}",
        ])

        try:
            try:
                urlopen(
                    Request("http://127.0.0.1:8797/rebuild", data=b"",
                            headers={"Content-Length": "0"}, method="POST"),
                    timeout=10,
                )
                raise AssertionError("Expected injected D1 batch failure, received success")
            except HTTPError as error:
                failure_body = json.loads(error.read().decode())
                assert error.code == 500, (error.code, failure_body)
                assert failure_body == {"ok": False, "error": "progress_rebuild_failed"}
        finally:
            drop_trigger = PERSIST_DIR / "drop-progress-rebuild-failure.sql"
            drop_trigger.write_text(
                "DROP TRIGGER IF EXISTS test_fail_progress_rebuild;",
                encoding="utf-8",
            )
            run([
                "npx", "wrangler", "d1", "execute", DATABASE,
                "--local", "--persist-to", persist, f"--file={drop_trigger}",
            ])

        after_failure = query_progress_projection(persist)
        assert after_failure == before, {
            "before": before,
            "after_failed_batch": after_failure,
        }

        response = urlopen(
            Request("http://127.0.0.1:8797/rebuild", data=b"",
                    headers={"Content-Length": "0"}, method="POST"),
            timeout=10,
        )
        success = json.loads(response.read().decode())
        assert success.get("ok") is True, success
        assert len(success.get("changes", [])) == 2, success

        after_success = query_progress_projection(persist)
        assert after_success == expected, {
            "expected_from_immutable_events": expected,
            "after_successful_rebuild": after_success,
        }
        print(
            "D1 progress rebuild passed: actual D1 batch invocation, "
            "forced insert failure rolls back the preceding projection delete, "
            "and successful rebuild preserves the expected projection."
        )
    finally:
        harness.terminate()
        try:
            harness.wait(timeout=10)
        except subprocess.TimeoutExpired:
            harness.kill()
            harness.wait(timeout=5)


def main():
    persist = str(PERSIST_DIR)
    run([
        "npx", "wrangler", "d1", "migrations", "apply", DATABASE,
        "--local", "--persist-to", persist,
    ])
    run([
        "npx", "wrangler", "d1", "execute", DATABASE,
        "--local", "--persist-to", persist,
        "--file=../../database/seeds/0001_demo.sql",
    ])
    a1_seed_command = [
        "npx", "wrangler", "d1", "execute", DATABASE,
        "--local", "--persist-to", persist,
        "--file=../../database/seeds/0002_a1_foundations.sql",
    ]
    run(a1_seed_command)
    run(a1_seed_command)  # The published seed must be safe to reapply.
    a1_unit_02_seed_command = [
        "npx", "wrangler", "d1", "execute", DATABASE,
        "--local", "--persist-to", persist,
        "--file=../../database/seeds/0003_a1_unit_02.sql",
    ]
    run(a1_unit_02_seed_command)
    run(a1_unit_02_seed_command)  # Unit 2 is also safe to reapply.
    a1_unit_03_seed_command = [
        "npx", "wrangler", "d1", "execute", DATABASE,
        "--local", "--persist-to", persist,
        "--file=../../database/seeds/0004_a1_unit_03.sql",
    ]
    run(a1_unit_03_seed_command)
    run(a1_unit_03_seed_command)  # Unit 3 is also safe to reapply.
    a1_unit_04_seed_command = [
        "npx", "wrangler", "d1", "execute", DATABASE,
        "--local", "--persist-to", persist,
        "--file=../../database/seeds/0005_a1_unit_04.sql",
    ]
    run(a1_unit_04_seed_command)
    run(a1_unit_04_seed_command)  # Unit 4 is also safe to reapply.
    a1_unit_05_seed_command = [
        "npx", "wrangler", "d1", "execute", DATABASE,
        "--local", "--persist-to", persist,
        "--file=../../database/seeds/0006_a1_unit_05.sql",
    ]
    run(a1_unit_05_seed_command)
    run(a1_unit_05_seed_command)  # Unit 5 is also safe to reapply.
    a1_unit_06_seed_command = [
        "npx", "wrangler", "d1", "execute", DATABASE,
        "--local", "--persist-to", persist,
        "--file=../../database/seeds/0007_a1_unit_06.sql",
    ]
    run(a1_unit_06_seed_command)
    run(a1_unit_06_seed_command)  # Unit 6 is also safe to reapply.
    a1_unit_07_seed_command = [
        "npx", "wrangler", "d1", "execute", DATABASE,
        "--local", "--persist-to", persist,
        "--file=../../database/seeds/0008_a1_unit_07.sql",
    ]
    run(a1_unit_07_seed_command)
    run(a1_unit_07_seed_command)  # Unit 7 is also safe to reapply.
    a1_unit_08_seed_command = [
        "npx", "wrangler", "d1", "execute", DATABASE,
        "--local", "--persist-to", persist,
        "--file=../../database/seeds/0009_a1_unit_08.sql",
    ]
    run(a1_unit_08_seed_command)
    run(a1_unit_08_seed_command)  # Unit 8 is also safe to reapply.
    a1_unit_09_seed_command = [
        "npx", "wrangler", "d1", "execute", DATABASE,
        "--local", "--persist-to", persist,
        "--file=../../database/seeds/0010_a1_unit_09.sql",
    ]
    run(a1_unit_09_seed_command)
    run(a1_unit_09_seed_command)  # Unit 9 is also safe to reapply.
    a2_seed_command = [
        "npx", "wrangler", "d1", "execute", DATABASE,
        "--local", "--persist-to", persist,
        "--file=../../database/seeds/0011_a2_requesting_clarification.sql",
    ]
    run(a2_seed_command)
    run(a2_seed_command)  # The legacy A2 outcome/mapping fixture must be safe to reapply.
    a2_upgrade_seed_command = [
        "npx", "wrangler", "d1", "execute", DATABASE,
        "--local", "--persist-to", persist,
        "--file=../../database/seeds/0012_a2_requesting_clarification_v2.sql",
    ]
    run(a2_upgrade_seed_command)
    run(a2_upgrade_seed_command)  # The versioned A2 upgrade must be safe to reapply.

    log_path = PERSIST_DIR / "wrangler-dev.log"
    with log_path.open("w", encoding="utf-8") as log_file:
        process = subprocess.Popen(
            [
                "npx", "wrangler", "dev", "--local",
                "--ip", "127.0.0.1", "--port", "8796",
                "--persist-to", persist,
                "--var", f"TELEGRAM_BOT_TOKEN:{BOT_TOKEN}",
                "--var", "TELEGRAM_WEBHOOK_SECRET:local-test-webhook-secret",
                "--var", "APP_ENV:local",
            ],
            cwd=BACKEND,
            stdout=log_file,
            stderr=subprocess.STDOUT,
            text=True,
        )
        try:
            wait_for_worker(process, log_path)

            health = expect_status(request("GET", "/api/v1/health"), 200, "health")
            assert health.get("status") == "ok"
            assert health.get("service") == "englishcode-backend"

            ready = expect_status(request("GET", "/api/v1/ready"), 200, "readiness")
            assert ready.get("data", {}).get("database") == "ok"

            a1_lesson = expect_status(
                request("GET", "/api/v1/lessons/a1-u01-l01"),
                200,
                "read published A1 lesson",
            )
            assert a1_lesson.get("data", {}).get("title") == "Hello and Introductions"
            assert len(a1_lesson.get("data", {}).get("questions", [])) == 4
            assert a1_lesson["data"]["learningContent"] is None
            assert "answer_key" not in json.dumps(a1_lesson)
            assert "answerKey" not in json.dumps(a1_lesson)

            a2_lesson = expect_status(
                request("GET", "/api/v1/lessons/a2-clarification-01"),
                200,
                "read published A2 clarification lesson",
            )
            assert a2_lesson["data"]["title"] == "Requesting Clarification in Messages"
            assert a2_lesson["data"]["version"] == 2
            assert a2_lesson["data"]["lesson_version_id"] == "a2-clarification-01:v2"
            assert len(a2_lesson["data"]["questions"]) == 4
            a2_learning_content = a2_lesson["data"]["learningContent"]
            assert a2_learning_content["schemaVersion"] == 1
            assert len(a2_learning_content["successCriteria"]) == 4
            assert [stage["type"] for stage in a2_learning_content["stages"]] == [
                "context", "input", "noticing", "guided_practice", "independent_practice", "reflection"
            ]
            assert "unscored practice" in a2_learning_content["stages"][4]["expectedEvidence"]
            assert "learning_content_json" not in a2_lesson["data"]
            assert "answer_key" not in json.dumps(a2_lesson)
            assert "answerKey" not in json.dumps(a2_lesson)
            immutable_lesson_content_sql = PERSIST_DIR / "reject-published-lesson-content-update.sql"
            immutable_lesson_content_sql.write_text(
                "UPDATE lesson_versions SET learning_content_json='{}' "
                "WHERE id='a2-clarification-01:v2';",
                encoding="utf-8",
            )
            run_expect_failure(
                [
                    "npx", "wrangler", "d1", "execute", DATABASE,
                    "--local", "--persist-to", persist, f"--file={immutable_lesson_content_sql}",
                ],
                "published lesson versions are immutable",
            )
            legacy_immutable_sql = PERSIST_DIR / "reject-legacy-published-lesson-content-update.sql"
            legacy_immutable_sql.write_text(
                "UPDATE lesson_versions SET learning_content_json='{}' "
                "WHERE id='a2-clarification-01:v1';",
                encoding="utf-8",
            )
            run_expect_failure(
                [
                    "npx", "wrangler", "d1", "execute", DATABASE,
                    "--local", "--persist-to", persist, f"--file={legacy_immutable_sql}",
                ],
                "published lesson versions are immutable",
            )
            public_outcome = expect_status(
                request("GET", "/api/v1/outcomes/a2.reception.clarification-selection/versions/1"),
                200,
                "read exact published outcome version",
            )
            assert public_outcome["data"]["outcomeId"] == "a2.reception.clarification-selection"
            assert public_outcome["data"]["version"] == 1
            assert "answerKey" not in json.dumps(public_outcome)

            a1_unit_02_lesson = expect_status(
                request("GET", "/api/v1/lessons/a1-u02-l01"),
                200,
                "read published A1 Unit 2 lesson",
            )
            assert a1_unit_02_lesson.get("data", {}).get("title") == "What's This?"
            assert len(a1_unit_02_lesson.get("data", {}).get("questions", [])) == 4
            assert "answer_key" not in json.dumps(a1_unit_02_lesson)
            assert "answerKey" not in json.dumps(a1_unit_02_lesson)

            a1_unit_03_lesson = expect_status(
                request("GET", "/api/v1/lessons/a1-u03-l01"),
                200,
                "read published A1 Unit 3 lesson",
            )
            assert a1_unit_03_lesson.get("data", {}).get("title") == "My Family"
            assert len(a1_unit_03_lesson.get("data", {}).get("questions", [])) == 4
            assert "answer_key" not in json.dumps(a1_unit_03_lesson)
            assert "answerKey" not in json.dumps(a1_unit_03_lesson)

            a1_unit_04_lesson = expect_status(
                request("GET", "/api/v1/lessons/a1-u04-l01"),
                200,
                "read published A1 Unit 4 lesson",
            )
            assert a1_unit_04_lesson.get("data", {}).get("title") == "My Day"
            assert len(a1_unit_04_lesson.get("data", {}).get("questions", [])) == 4
            assert "answer_key" not in json.dumps(a1_unit_04_lesson)
            assert "answerKey" not in json.dumps(a1_unit_04_lesson)

            a1_unit_05_lesson = expect_status(
                request("GET", "/api/v1/lessons/a1-u05-l01"),
                200,
                "read published A1 Unit 5 lesson",
            )
            assert a1_unit_05_lesson.get("data", {}).get("title") == "Fruit and Vegetables"
            assert len(a1_unit_05_lesson.get("data", {}).get("questions", [])) == 4
            assert "answer_key" not in json.dumps(a1_unit_05_lesson)
            assert "answerKey" not in json.dumps(a1_unit_05_lesson)

            a1_unit_06_lesson = expect_status(
                request("GET", "/api/v1/lessons/a1-u06-l01"),
                200,
                "read published A1 Unit 6 lesson",
            )
            assert a1_unit_06_lesson.get("data", {}).get("title") == "Rooms and Furniture"
            assert len(a1_unit_06_lesson.get("data", {}).get("questions", [])) == 4
            assert "answer_key" not in json.dumps(a1_unit_06_lesson)
            assert "answerKey" not in json.dumps(a1_unit_06_lesson)

            a1_unit_07_lesson = expect_status(
                request("GET", "/api/v1/lessons/a1-u07-l01"),
                200,
                "read published A1 Unit 7 lesson",
            )
            assert a1_unit_07_lesson.get("data", {}).get("title") == "Jobs and Workplaces"
            assert len(a1_unit_07_lesson.get("data", {}).get("questions", [])) == 4
            assert "answer_key" not in json.dumps(a1_unit_07_lesson)
            assert "answerKey" not in json.dumps(a1_unit_07_lesson)

            a1_unit_08_lesson = expect_status(
                request("GET", "/api/v1/lessons/a1-u08-l01"),
                200,
                "read published A1 Unit 8 lesson",
            )
            assert a1_unit_08_lesson.get("data", {}).get("title") == "Weather Today"
            assert len(a1_unit_08_lesson.get("data", {}).get("questions", [])) == 4
            assert "answer_key" not in json.dumps(a1_unit_08_lesson)
            assert "answerKey" not in json.dumps(a1_unit_08_lesson)

            a1_unit_09_lesson = expect_status(
                request("GET", "/api/v1/lessons/a1-u09-l01"),
                200,
                "read published A1 Unit 9 lesson",
            )
            assert a1_unit_09_lesson.get("data", {}).get("title") == "Getting Around Town"
            assert len(a1_unit_09_lesson.get("data", {}).get("questions", [])) == 4
            assert "answer_key" not in json.dumps(a1_unit_09_lesson)
            assert "answerKey" not in json.dumps(a1_unit_09_lesson)

            webhook_headers = {"X-Telegram-Bot-Api-Secret-Token": "local-test-webhook-secret"}
            invalid_update = expect_status(
                request(
                    "POST", "/api/v1/telegram/webhook",
                    payload={"message": {"text": "/start", "chat": {"id": 42, "type": "private"}}},
                    extra_headers=webhook_headers,
                ),
                400,
                "Telegram webhook requires update_id",
            )
            assert invalid_update.get("error") == "A valid Telegram update_id is required."

            webhook_update = {
                "update_id": 900000101,
                "callback_query": {"id": "local-dedup-test"},
            }
            first_webhook = expect_status(
                request("POST", "/api/v1/telegram/webhook", payload=webhook_update, extra_headers=webhook_headers),
                200,
                "Telegram webhook first delivery",
            )
            assert first_webhook.get("ok") is True and first_webhook.get("duplicate") is not True
            duplicate_webhook = expect_status(
                request("POST", "/api/v1/telegram/webhook", payload=webhook_update, extra_headers=webhook_headers),
                200,
                "Telegram webhook duplicate delivery",
            )
            assert duplicate_webhook == {"ok": True, "duplicate": True}

            courses = expect_status(request("GET", "/api/v1/courses"), 200, "frontend course contract")
            assert courses["data"]
            course = courses["data"][0]
            for field in ("id", "slug", "title", "source_language", "target_language"):
                assert field in course, f"course contract missing {field}"
            lessons = expect_status(
                request("GET", f"/api/v1/courses/{course['id']}/lessons"),
                200,
                "frontend lesson-list contract",
            )
            assert lessons["data"]
            for field in ("id", "course_id", "slug", "title", "description", "level", "position", "version"):
                assert field in lessons["data"][0], f"lesson contract missing {field}"

            init_data = make_init_data(900000001, "Local Learner")
            tampered = init_data[:-1] + ("0" if init_data[-1] != "0" else "1")
            expect_status(
                request("POST", "/api/v1/auth/telegram", payload={"initData": tampered}),
                401,
                "invalid Telegram signature",
            )

            login = expect_status(
                request("POST", "/api/v1/auth/telegram", payload={"initData": init_data}),
                201,
                "Telegram login",
            )
            token = login["data"]["accessToken"]
            profile = expect_status(request("GET", "/api/v1/me", token), 200, "profile")
            user_id = profile["data"]["id"]
            assert user_id == login["data"]["user"]["id"]
            assert "display_name" in profile["data"] and "created_at" in profile["data"]

            expired_token = secrets.token_urlsafe(32)
            expired_hash = hashlib.sha256(expired_token.encode()).hexdigest()
            expired_session_sql = PERSIST_DIR / "expired-session.sql"
            expired_session_sql.write_text(
                "INSERT INTO sessions (id,user_id,token_hash,expires_at,revoked_at) "
                f"VALUES ('expired-session','{user_id}','{expired_hash}',"
                "'2000-01-01T00:00:00.000Z',NULL);",
                encoding="utf-8",
            )
            run([
                "npx", "wrangler", "d1", "execute", DATABASE,
                "--local", "--persist-to", persist,
                f"--file={expired_session_sql}",
            ])
            expect_status(
                request("GET", "/api/v1/me", expired_token),
                401,
                "expired session",
            )

            expect_status(
                request("POST", "/api/v1/auth/telegram", payload={"initData": init_data}),
                409,
                "Telegram replay protection",
            )

            a2_attempt_created = expect_status(
                request("POST", "/api/v1/lessons/a2-clarification-01/attempts", token, {}),
                201,
                "start A2 clarification attempt",
            )
            a2_attempt_id = a2_attempt_created["data"]["attemptId"]
            a2_attempt = expect_status(
                request("GET", f"/api/v1/attempts/{a2_attempt_id}", token),
                200,
                "read A2 clarification attempt",
            )
            assert len(a2_attempt["data"]["questions"]) == 4
            assert a2_attempt["data"]["learningContent"]["objective"] == a2_lesson["data"]["learningContent"]["objective"]
            assert a2_attempt["data"]["outcomeEvidence"] == []
            assert "answerKey" not in json.dumps(a2_attempt)

            a2_snapshot_sql = PERSIST_DIR / "a2-attempt-outcome-snapshot.sql"
            a2_snapshot_sql.write_text(
                "SELECT COUNT(*) AS snapshot_count FROM attempt_outcome_mappings "
                f"WHERE attempt_id='{a2_attempt_id}' AND lesson_version_id='a2-clarification-01:v2';",
                encoding="utf-8",
            )
            a2_snapshot_output = run([
                "npx", "wrangler", "d1", "execute", DATABASE,
                "--local", "--persist-to", persist,
                f"--file={a2_snapshot_sql}", "--json",
            ])
            a2_snapshot_payload = json.loads(a2_snapshot_output)
            a2_snapshot_rows = a2_snapshot_payload[0]["results"] if isinstance(a2_snapshot_payload, list) else a2_snapshot_payload["results"]
            assert a2_snapshot_rows[0]["snapshot_count"] == 1, a2_snapshot_rows

            for index, question in enumerate(a2_attempt["data"]["questions"]):
                answer_id = "a" if index < 2 else "b"
                expect_status(
                    request(
                        "POST", f"/api/v1/attempts/{a2_attempt_id}/answers",
                        token, {"questionId": question["id"], "answer": answer_id},
                    ),
                    201,
                    f"submit A2 clarification answer {index + 1}",
                )

            a2_completed = expect_status(
                request("POST", f"/api/v1/attempts/{a2_attempt_id}/complete", token, {}),
                200,
                "complete A2 clarification attempt",
            )
            assert a2_completed["data"]["score"] == 50
            a2_evidence = a2_completed["data"]["outcomeEvidence"]
            assert len(a2_evidence) == 13, a2_evidence
            assert sum(1 for row in a2_evidence if row["isCorrect"]) == 6, a2_evidence
            assert all(
                (row["supportedClaim"] is not None) == row["isCorrect"]
                for row in a2_evidence
            )
            assert all("mastery" in row["excludedClaims"] for row in a2_evidence)

            a2_completed_attempt = expect_status(
                request("GET", f"/api/v1/attempts/{a2_attempt_id}", token),
                200,
                "read A2 evidence from completed attempt",
            )
            assert a2_completed_attempt["data"]["outcomeEvidence"] == a2_evidence

            # A failure in the mapping-snapshot statement must roll back the
            # preceding attempt and question-snapshot inserts in the same batch.
            snapshot_failure_trigger = PERSIST_DIR / "fail-outcome-snapshot.sql"
            snapshot_failure_trigger.write_text(
                "CREATE TRIGGER fail_outcome_snapshot_insert "
                "BEFORE INSERT ON attempt_outcome_mappings "
                "BEGIN SELECT RAISE(ABORT,'forced outcome snapshot failure'); END;",
                encoding="utf-8",
            )
            run([
                "npx", "wrangler", "d1", "execute", DATABASE,
                "--local", "--persist-to", persist,
                f"--file={snapshot_failure_trigger}",
            ])
            before_failed_attempt_sql = PERSIST_DIR / "before-failed-outcome-attempt.sql"
            before_failed_attempt_sql.write_text(
                "SELECT COUNT(*) AS attempt_count FROM lesson_attempts "
                f"WHERE user_id='{user_id}' AND lesson_version_id='a2-clarification-01:v2';",
                encoding="utf-8",
            )
            before_failed_attempt_output = run([
                "npx", "wrangler", "d1", "execute", DATABASE,
                "--local", "--persist-to", persist,
                f"--file={before_failed_attempt_sql}", "--json",
            ])
            before_failed_attempt_payload = json.loads(before_failed_attempt_output)
            before_failed_attempt_rows = before_failed_attempt_payload[0]["results"] if isinstance(before_failed_attempt_payload, list) else before_failed_attempt_payload["results"]
            before_failed_attempt_count = before_failed_attempt_rows[0]["attempt_count"]
            failed_snapshot_attempt_status, _ = request(
                "POST", "/api/v1/lessons/a2-clarification-01/attempts", token, {},
            )
            assert failed_snapshot_attempt_status >= 500, failed_snapshot_attempt_status
            after_failed_attempt_output = run([
                "npx", "wrangler", "d1", "execute", DATABASE,
                "--local", "--persist-to", persist,
                f"--file={before_failed_attempt_sql}", "--json",
            ])
            after_failed_attempt_payload = json.loads(after_failed_attempt_output)
            after_failed_attempt_rows = after_failed_attempt_payload[0]["results"] if isinstance(after_failed_attempt_payload, list) else after_failed_attempt_payload["results"]
            assert after_failed_attempt_rows[0]["attempt_count"] == before_failed_attempt_count
            drop_snapshot_failure_trigger = PERSIST_DIR / "drop-outcome-snapshot-failure.sql"
            drop_snapshot_failure_trigger.write_text(
                "DROP TRIGGER fail_outcome_snapshot_insert;",
                encoding="utf-8",
            )
            run([
                "npx", "wrangler", "d1", "execute", DATABASE,
                "--local", "--persist-to", persist,
                f"--file={drop_snapshot_failure_trigger}",
            ])

            public_lesson = expect_status(
                request("GET", "/api/v1/lessons/lesson-greetings-001"),
                200,
                "public lesson",
            )
            assert len(public_lesson["data"]["questions"]) == 2
            assert "answer_key" not in json.dumps(public_lesson)

            created = expect_status(
                request(
                    "POST", "/api/v1/lessons/lesson-greetings-001/attempts",
                    token, {},
                ),
                201,
                "start attempt",
            )
            attempt_id = created["data"]["attemptId"]
            attempt = expect_status(
                request("GET", f"/api/v1/attempts/{attempt_id}", token),
                200,
                "read attempt",
            )
            for field in ("id", "lesson_id", "status", "score", "questions"):
                assert field in attempt["data"], f"attempt contract missing {field}"
            questions = attempt["data"]["questions"]
            assert len(questions) == 2
            assert attempt["data"]["outcomeEvidence"] == []
            assert "answer_key" not in json.dumps(attempt)

            first_question = questions[0]["id"]

            def submit_same_answer():
                return request(
                    "POST", f"/api/v1/attempts/{attempt_id}/answers",
                    token, {"questionId": first_question, "answer": "a"},
                )

            with ThreadPoolExecutor(max_workers=2) as pool:
                answer_results = list(pool.map(lambda _: submit_same_answer(), range(2)))
            assert sorted(status for status, _ in answer_results) == [200, 201], answer_results
            assert sum(
                1 for status, body in answer_results
                if status == 200 and body.get("data", {}).get("duplicate") is True
            ) == 1

            expect_status(
                request(
                    "POST", f"/api/v1/attempts/{attempt_id}/answers",
                    token, {"questionId": first_question, "answer": "b"},
                ),
                409,
                "conflicting duplicate answer",
            )
            expect_status(
                request(
                    "POST", f"/api/v1/attempts/{attempt_id}/answers",
                    token, {"questionId": questions[1]["id"], "answer": "a"},
                ),
                201,
                "second answer",
            )

            def complete_attempt():
                return request("POST", f"/api/v1/attempts/{attempt_id}/complete", token, {})

            with ThreadPoolExecutor(max_workers=2) as pool:
                completion_results = list(pool.map(lambda _: complete_attempt(), range(2)))
            for result in completion_results:
                completed = expect_status(result, 200, "concurrent completion")
                assert completed["data"]["status"] == "completed"
                assert completed["data"]["score"] == 100
                assert completed["data"]["completedAt"]

            progress = expect_status(request("GET", "/api/v1/me/progress", token), 200, "progress")
            assert len(progress["data"]) == 2
            for field in ("lesson_id", "course_id", "best_score", "completed_count", "lesson_title", "last_completed_at"):
                assert field in progress["data"][0], f"progress contract missing {field}"
            progress_by_lesson = {row["lesson_id"]: row for row in progress["data"]}
            assert progress_by_lesson["lesson-greetings-001"]["completed_count"] == 1
            assert progress_by_lesson["a2-clarification-01"]["completed_count"] == 1

            second_attempt = expect_status(
                request(
                    "POST", "/api/v1/lessons/lesson-greetings-001/attempts",
                    token, {},
                ),
                201,
                "start second attempt",
            )
            second_attempt_id = second_attempt["data"]["attemptId"]

            # Simulate an existing completion-event key for an attempt that is
            # still in progress. The completion event INSERT must conflict, but
            # the winning attempt transition must still update user_progress.
            preexisting_event_sql = PERSIST_DIR / "preexisting-completion-event.sql"
            preexisting_event_sql.write_text(
                "INSERT INTO learning_events "
                "(event_id,user_id,event_type,aggregate_id,lesson_id,score,occurred_at,payload_json) "
                "SELECT 'attempt-completed:' || a.id,a.user_id,'lesson_attempt_completed',"
                "a.id,a.lesson_id,0,'2026-11-27T00:00:00.000Z',"
                "json_object('attemptId',a.id,'score',0) "
                "FROM lesson_attempts a "
                f"WHERE a.id='{second_attempt_id}' AND a.status='in_progress';",
                encoding="utf-8",
            )
            run([
                "npx", "wrangler", "d1", "execute", DATABASE,
                "--local", "--persist-to", persist,
                f"--file={preexisting_event_sql}",
            ])
            second_attempt_detail = expect_status(
                request("GET", f"/api/v1/attempts/{second_attempt_id}", token),
                200,
                "read second attempt",
            )
            for question_row in second_attempt_detail["data"]["questions"]:
                expect_status(
                    request(
                        "POST", f"/api/v1/attempts/{second_attempt_id}/answers",
                        token,
                        {"questionId": question_row["id"], "answer": "a"},
                    ),
                    201,
                    "second attempt answer",
                )
            second_completion = expect_status(
                request("POST", f"/api/v1/attempts/{second_attempt_id}/complete", token, {}),
                200,
                "complete second attempt",
            )
            assert second_completion["data"]["score"] == 100

            progress_after_second = expect_status(
                request("GET", "/api/v1/me/progress", token),
                200,
                "progress after second attempt",
            )
            assert progress_after_second["data"][0]["completed_count"] == 2

            # Two different answers racing for the same question must have exactly
            # one winner. The losing request receives 409 and no second row is stored.
            third_attempt = expect_status(
                request(
                    "POST", "/api/v1/lessons/lesson-greetings-001/attempts",
                    token, {},
                ),
                201,
                "start conflicting-answer race attempt",
            )
            third_attempt_id = third_attempt["data"]["attemptId"]
            third_attempt_detail = expect_status(
                request("GET", f"/api/v1/attempts/{third_attempt_id}", token),
                200,
                "read conflicting-answer race attempt",
            )
            race_question_id = third_attempt_detail["data"]["questions"][0]["id"]

            def submit_racing_answer(option_id):
                return request(
                    "POST", f"/api/v1/attempts/{third_attempt_id}/answers",
                    token,
                    {"questionId": race_question_id, "answer": option_id},
                )

            with ThreadPoolExecutor(max_workers=2) as pool:
                conflicting_answer_results = list(
                    pool.map(submit_racing_answer, ["a", "b"])
                )
            assert sorted(status for status, _ in conflicting_answer_results) == [201, 409], (
                "conflicting concurrent answers must produce one winner and one conflict: "
                + json.dumps(conflicting_answer_results)
            )
            accepted_race = next(
                body for status, body in conflicting_answer_results if status == 201
            )
            rejected_race = next(
                body for status, body in conflicting_answer_results if status == 409
            )
            assert accepted_race.get("data", {}).get("accepted") is True
            assert accepted_race.get("data", {}).get("duplicate") is False
            assert rejected_race.get("error", {}).get("code") == "CONFLICT"

            race_answer_sql = PERSIST_DIR / "conflicting-answer-race-count.sql"
            race_answer_sql.write_text(
                "SELECT COUNT(*) AS answer_count, MIN(submitted_answer) AS submitted_answer "
                "FROM attempt_answers "
                f"WHERE attempt_id='{third_attempt_id}' AND question_id='{race_question_id}';",
                encoding="utf-8",
            )
            race_answer_output = run([
                "npx", "wrangler", "d1", "execute", DATABASE,
                "--local", "--persist-to", persist,
                f"--file={race_answer_sql}", "--json",
            ])
            race_answer_payload = json.loads(race_answer_output)
            if isinstance(race_answer_payload, list):
                race_answer_rows = race_answer_payload[0]["results"]
            else:
                race_answer_rows = race_answer_payload["results"]
            assert race_answer_rows[0]["answer_count"] == 1, race_answer_rows
            assert race_answer_rows[0]["submitted_answer"] in ("a", "b"), race_answer_rows

            # The completion ledger must contain one fact per completed attempt.
            event_count_sql = PERSIST_DIR / "learning-event-count.sql"
            event_count_sql.write_text(
                "SELECT COUNT(*) AS event_count FROM learning_events "
                f"WHERE user_id='{user_id}' AND event_type='lesson_attempt_completed';",
                encoding="utf-8",
            )
            event_count_output = run([
                "npx", "wrangler", "d1", "execute", DATABASE,
                "--local", "--persist-to", persist, f"--file={event_count_sql}", "--json",
            ])
            event_count_payload = json.loads(event_count_output)
            if isinstance(event_count_payload, list):
                event_count_rows = event_count_payload[0]["results"]
            else:
                event_count_rows = event_count_payload["results"]
            assert event_count_rows[0]["event_count"] == 3, event_count_rows

            # Direct event deletion must be rejected by the immutable-ledger trigger.
            direct_delete_sql = PERSIST_DIR / "direct-learning-event-delete.sql"
            direct_delete_sql.write_text(
                f"DELETE FROM learning_events WHERE aggregate_id='{attempt_id}';",
                encoding="utf-8",
            )
            direct_delete = subprocess.run(
                [
                    "npx", "wrangler", "d1", "execute", DATABASE,
                    "--local", "--persist-to", persist, f"--file={direct_delete_sql}",
                ],
                cwd=BACKEND,
                text=True,
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                check=False,
            )
            assert direct_delete.returncode != 0 and (
                "learning events cannot be deleted directly" in direct_delete.stdout.lower()
            ), (
                "direct event deletion did not fail for the expected immutability trigger: "
                + direct_delete.stdout[-2000:]
            )

            # Parent-user deletion must still cascade its learning events.
            cascade_insert_sql = PERSIST_DIR / "cascade-event-fixture.sql"
            cascade_insert_sql.write_text(
                "INSERT INTO users (id,display_name) VALUES ('cascade-user-001','Cascade User');"
                "INSERT INTO learning_events "
                "(event_id,user_id,event_type,aggregate_id,lesson_id,score,occurred_at,payload_json) "
                "VALUES ('cascade-event-001','cascade-user-001','lesson_attempt_completed',"
                "'cascade-attempt-001','lesson-greetings-001',75,'2026-11-27T00:00:00.000Z',"
                "json_object('attemptId','cascade-attempt-001'));",
                encoding="utf-8",
            )
            run([
                "npx", "wrangler", "d1", "execute", DATABASE,
                "--local", "--persist-to", persist, f"--file={cascade_insert_sql}",
            ])
            cascade_delete_sql = PERSIST_DIR / "cascade-user-delete.sql"
            cascade_delete_sql.write_text(
                "DELETE FROM users WHERE id='cascade-user-001';",
                encoding="utf-8",
            )
            run([
                "npx", "wrangler", "d1", "execute", DATABASE,
                "--local", "--persist-to", persist, f"--file={cascade_delete_sql}",
            ])
            cascade_count_sql = PERSIST_DIR / "cascade-event-count.sql"
            cascade_count_sql.write_text(
                "SELECT COUNT(*) AS event_count FROM learning_events "
                "WHERE user_id='cascade-user-001';",
                encoding="utf-8",
            )
            cascade_count_output = run([
                "npx", "wrangler", "d1", "execute", DATABASE,
                "--local", "--persist-to", persist, f"--file={cascade_count_sql}", "--json",
            ])
            cascade_count_payload = json.loads(cascade_count_output)
            if isinstance(cascade_count_payload, list):
                cascade_count_rows = cascade_count_payload[0]["results"]
            else:
                cascade_count_rows = cascade_count_payload["results"]
            assert cascade_count_rows[0]["event_count"] == 0, cascade_count_rows

            history_page_one = expect_status(
                request("GET", "/api/v1/me/history?limit=1", token),
                200,
                "history first page",
            )
            assert [row["attemptId"] for row in history_page_one["data"]] == [second_attempt_id]
            assert history_page_one["data"][0]["questionCount"] == 2
            assert history_page_one["data"][0]["correctAnswerCount"] == 2
            assert history_page_one["data"][0]["lessonTitle"] == public_lesson["data"]["title"]
            history_cursor = history_page_one["meta"]["nextCursor"]
            assert history_cursor
            history_page_two = expect_status(
                request(
                    "GET",
                    "/api/v1/me/history?" + urlencode({"limit": "1", "cursor": history_cursor}),
                    token,
                ),
                200,
                "history second page",
            )
            assert [row["attemptId"] for row in history_page_two["data"]] == [attempt_id]
            history_page_three = expect_status(
                request(
                    "GET",
                    "/api/v1/me/history?" + urlencode({"limit": "1", "cursor": history_page_two["meta"]["nextCursor"]}),
                    token,
                ),
                200,
                "history third page",
            )
            assert [row["attemptId"] for row in history_page_three["data"]] == [a2_attempt_id]
            assert history_page_three["meta"]["nextCursor"] is None

            second_init = make_init_data(900000002, "Second Learner")

            def concurrent_login():
                return request(
                    "POST", "/api/v1/auth/telegram",
                    payload={"initData": second_init},
                    ip="203.0.113.11",
                )

            with ThreadPoolExecutor(max_workers=2) as pool:
                login_results = list(pool.map(lambda _: concurrent_login(), range(2)))
            assert sorted(status for status, _ in login_results) == [201, 409], login_results
            second_login = next(body for status, body in login_results if status == 201)
            second_token = second_login["data"]["accessToken"]
            second_profile = expect_status(
                request("GET", "/api/v1/me", second_token),
                200,
                "second profile",
            )
            second_user_id = second_profile["data"]["id"]
            if not second_user_id.replace("-", "").replace("_", "").isalnum():
                raise AssertionError("Unexpected user ID format")

            # The first user has already completed attempts above. The second
            # authenticated account must not inherit their progress or history.
            other_user_progress = expect_status(
                request("GET", "/api/v1/me/progress", second_token),
                200,
                "second user's isolated progress",
            )
            assert other_user_progress["data"] == [], other_user_progress
            other_user_history = expect_status(
                request("GET", "/api/v1/me/history", second_token),
                200,
                "second user's isolated learning history",
            )
            assert other_user_history["data"] == [], other_user_history

            # Distinct valid Telegram payloads for the same provider identity
            # must converge on one canonical account under concurrent requests.
            def concurrent_same_identity(query_id):
                init_data = make_init_data(
                    900000003, "Concurrent Identity", query_id=query_id
                )
                return request(
                    "POST", "/api/v1/auth/telegram",
                    payload={"initData": init_data},
                    ip="203.0.113.13",
                )

            with ThreadPoolExecutor(max_workers=2) as pool:
                identity_results = list(pool.map(
                    concurrent_same_identity,
                    ("local-identity-race-a", "local-identity-race-b"),
                ))
            assert [status for status, _ in identity_results] == [201, 201], identity_results
            identity_tokens = [
                body["data"]["accessToken"] for _, body in identity_results
            ]
            identity_profiles = [
                expect_status(
                    request("GET", "/api/v1/me", identity_token),
                    200,
                    "concurrent same-identity profile",
                )
                for identity_token in identity_tokens
            ]
            canonical_ids = {
                profile["data"]["id"] for profile in identity_profiles
            }
            assert len(canonical_ids) == 1, identity_profiles

            identity_count_sql = PERSIST_DIR / "concurrent-identity-count.sql"
            identity_count_sql.write_text(
                "SELECT COUNT(*) AS account_count FROM users "
                "WHERE display_name='Concurrent Identity';",
                encoding="utf-8",
            )
            identity_count_output = run([
                "npx", "wrangler", "d1", "execute", DATABASE,
                "--local", "--persist-to", persist,
                f"--file={identity_count_sql}", "--json",
            ])
            identity_count_payload = json.loads(identity_count_output)
            if isinstance(identity_count_payload, list):
                identity_count_rows = identity_count_payload[0]["results"]
            else:
                identity_count_rows = identity_count_payload["results"]
            assert identity_count_rows[0]["account_count"] == 1, identity_count_rows

            expect_status(
                request("GET", "/api/v1/admin/audit", second_token),
                403,
                "admin RBAC denial",
            )
            expect_status(
                request("GET", "/api/v1/admin/content/reviews", second_token),
                403,
                "reviewer RBAC denial",
            )

            grant_file = PERSIST_DIR / "grant-local-admin-roles.sql"
            grant_file.write_text(
                "INSERT INTO user_roles (id,user_id,role,granted_by) VALUES "
                f"('local-admin-role','{second_user_id}','admin',NULL),"
                f"('local-reviewer-role','{second_user_id}','content_reviewer',NULL),"
                f"('local-author-role','{user_id}','content_author',NULL),"
                f"('local-author-reviewer-role','{user_id}','content_reviewer',NULL);",
                encoding="utf-8",
            )
            run([
                "npx", "wrangler", "d1", "execute", DATABASE,
                "--local", "--persist-to", persist, f"--file={grant_file}",
            ])
            expect_status(
                request("GET", "/api/v1/admin/audit", second_token),
                200,
                "admin role grant",
            )

            # Outcome definitions receive server-owned identity and immutable versions.
            outcome_definition = {
                "primaryDomain": "reception",
                "secondaryDomains": [],
                "skills": ["reading"],
                "cefrTargets": ["A2"],
                "capability": "Select an appropriate clarification request in a short written exchange.",
                "observableActions": ["Identify an unclear reference.", "Select a clarification request."],
                "contexts": [{"purpose": "Resolve a written information gap.", "audience": "A peer", "medium": "Short written dialogue"}],
                "resourceDimensions": ["pragmatic"],
                "successCriteria": [{
                    "id": "select-clarification",
                    "description": "Select a clarification request.",
                    "observableBehavior": "The learner asks what the unclear message means.",
                }],
                "evidenceRequirements": [{
                    "type": "selected_response", "minimumObservations": 1,
                    "timing": "immediate", "required": True,
                }],
                "prerequisites": [],
                "relatedOutcomes": [],
                "inferenceLimits": ["Does not establish spontaneous speaking."],
            }
            created_outcome = expect_status(
                request("POST", "/api/v1/admin/outcomes", token, {"definition": outcome_definition}),
                201,
                "create outcome draft",
            )
            created_outcome_id = created_outcome["data"]["outcomeId"]
            assert created_outcome["data"]["version"] == 1
            assert created_outcome["data"]["status"] == "draft"
            next_outcome_version = expect_status(
                request(
                    "POST", f"/api/v1/admin/outcomes/{created_outcome_id}/versions",
                    token, {"definition": outcome_definition},
                ),
                201,
                "create immutable outcome version",
            )
            assert next_outcome_version["data"]["version"] == 2

            a2_mapping_body = {
                "lessonVersionId": "a2-clarification-01:v2",
                "supportedClaim": "The learner selected a contextually appropriate clarification expression in the sampled written-dialogue multiple-choice task.",
                "excludedClaims": [
                    "spontaneous speaking", "real-time conversational repair",
                    "independent writing production", "broad A2 proficiency",
                    "retention", "transfer", "mastery",
                ],
                "tasks": [
                    {
                        "questionVersionId": "a2-clarification-01-q01:v2",
                        "taskType": "multiple_choice", "evidenceType": "selected_response",
                        "successCriterionIds": ["identify-information-gap", "request-clarification", "distinguish-communicative-intent"],
                    },
                    {
                        "questionVersionId": "a2-clarification-01-q02:v2",
                        "taskType": "multiple_choice", "evidenceType": "selected_response",
                        "successCriterionIds": ["identify-information-gap", "request-clarification", "distinguish-communicative-intent"],
                    },
                    {
                        "questionVersionId": "a2-clarification-01-q03:v2",
                        "taskType": "multiple_choice", "evidenceType": "selected_response",
                        "successCriterionIds": ["identify-information-gap", "request-clarification", "context-appropriate-expression", "distinguish-communicative-intent"],
                    },
                    {
                        "questionVersionId": "a2-clarification-01-q04:v2",
                        "taskType": "multiple_choice", "evidenceType": "selected_response",
                        "successCriterionIds": ["identify-information-gap", "request-clarification", "distinguish-communicative-intent"],
                    },
                ],
            }
            mapping_draft = expect_status(
                request(
                    "POST", "/api/v1/admin/outcome-mappings/a2-clarification-mcq/versions",
                    token, a2_mapping_body,
                ),
                201,
                "create versioned outcome mapping",
            )
            assert mapping_draft["data"]["version"] == 3
            assert mapping_draft["data"]["status"] == "draft"
            mapping_review = expect_status(
                request(
                    "POST", "/api/v1/admin/outcome-mappings/a2-clarification-mcq/versions/3/submit-review",
                    token, {},
                ),
                201,
                "submit outcome mapping for review",
            )
            outcome_review_id = mapping_review["data"]["reviewRequestId"]
            outcome_review_queue = expect_status(
                request("GET", "/api/v1/admin/outcome-reviews?status=pending&limit=10", second_token),
                200,
                "read outcome review queue",
            )
            assert any(row["review_request_id"] == outcome_review_id for row in outcome_review_queue["data"])
            outcome_review_detail = expect_status(
                request("GET", f"/api/v1/admin/outcome-reviews/{outcome_review_id}", second_token),
                200,
                "read outcome review detail",
            )
            assert outcome_review_detail["data"]["tasks"][0]["answerKey"] == "a"
            assert "answerKey" not in json.dumps(a2_lesson)

            self_review = expect_status(
                request(
                    "POST", f"/api/v1/admin/outcome-reviews/{outcome_review_id}/decision",
                    token, {"decision": "approve", "reasonCode": "approved"},
                ),
                403,
                "prevent outcome self-review",
            )
            assert self_review["error"]["code"] == "SELF_REVIEW_FORBIDDEN"
            approved_outcome_review = expect_status(
                request(
                    "POST", f"/api/v1/admin/outcome-reviews/{outcome_review_id}/decision",
                    second_token, {"decision": "approve", "reasonCode": "approved"},
                ),
                200,
                "approve outcome mapping",
            )
            assert approved_outcome_review["data"]["status"] == "approved"
            published_outcome_mapping = expect_status(
                request(
                    "POST", f"/api/v1/admin/outcome-reviews/{outcome_review_id}/publish",
                    second_token, {},
                ),
                200,
                "admin publish outcome mapping",
            )
            assert published_outcome_mapping["data"]["status"] == "published"

            invalid_cross_lesson_mapping = expect_status(
                request(
                    "POST", "/api/v1/admin/outcome-mappings/a2-clarification-mcq/versions",
                    token,
                    {
                        **a2_mapping_body,
                        "tasks": [{
                            "questionVersionId": "question-greetings-001:v1",
                            "taskType": "multiple_choice",
                            "evidenceType": "selected_response",
                            "successCriterionIds": ["identify-information-gap"],
                        }],
                    },
                ),
                400,
                "reject cross-lesson question mapping",
            )
            assert invalid_cross_lesson_mapping["error"]["code"] == "QUESTION_VERSION_SCOPE_MISMATCH"

            immutable_mapping_sql = PERSIST_DIR / "outcome-mapping-immutability.sql"
            immutable_mapping_sql.write_text(
                "UPDATE outcome_task_mappings SET supported_claim='tampered' "
                "WHERE mapping_id='a2-clarification-mcq' AND version=3;",
                encoding="utf-8",
            )
            try:
                run([
                    "npx", "wrangler", "d1", "execute", DATABASE,
                    "--local", "--persist-to", persist,
                    f"--file={immutable_mapping_sql}",
                ])
                raise AssertionError("published outcome mapping must be immutable")
            except RuntimeError as error:
                assert "published outcome mappings are immutable" in str(error)

            # Exercise author lesson-version keyset pagination against real Local D1.
            # Use an isolated fixture lesson so high test versions cannot affect the
            # later authoring workflow's expected next version on lesson-greetings-001.
            pagination_lesson_id = "lesson-author-version-pagination-fixture"
            author_versions_sql = PERSIST_DIR / "author-version-pagination-fixtures.sql"
            author_versions_sql.write_text(
                "INSERT INTO lessons "
                "(id,course_id,slug,title,description,level,position,version,status) VALUES "
                f"('{pagination_lesson_id}','course-english-foundations','author-version-pagination-fixture',"
                "'Author pagination fixture','Local test fixture','A1',99,1,'draft');"
                "INSERT INTO lesson_versions "
                "(id,lesson_id,version,title,description,level,position,status,created_by_user_id) VALUES "
                f"('author-page-v40','{pagination_lesson_id}',40,'Author Page 40','Local fixture','A1',40,'draft','{user_id}'),"
                f"('author-page-v39','{pagination_lesson_id}',39,'Author Page 39','Local fixture','A1',39,'draft','{user_id}'),"
                f"('author-page-v38','{pagination_lesson_id}',38,'Author Page 38','Local fixture','A1',38,'draft','{user_id}'),"
                f"('other-author-page-v41','{pagination_lesson_id}',41,'Other Author Page 41','Local fixture','A1',41,'draft','{second_user_id}');",
                encoding="utf-8",
            )
            run([
                "npx", "wrangler", "d1", "execute", DATABASE,
                "--local", "--persist-to", persist, f"--file={author_versions_sql}",
            ])

            author_page_one = expect_status(
                request(
                    "GET",
                    "/api/v1/admin/content/lessons/lesson-author-version-pagination-fixture/versions?limit=2",
                    token,
                ),
                200,
                "author lesson-version first page",
            )
            assert [(row["version"], row["id"]) for row in author_page_one["data"]] == [
                (40, "author-page-v40"),
                (39, "author-page-v39"),
            ], author_page_one
            assert all(row["id"] != "other-author-page-v41" for row in author_page_one["data"])
            author_version_cursor = author_page_one["meta"]["nextCursor"]
            assert author_version_cursor

            author_page_two = expect_status(
                request(
                    "GET",
                    "/api/v1/admin/content/lessons/lesson-author-version-pagination-fixture/versions?"
                    + urlencode({"limit": "2", "cursor": author_version_cursor}),
                    token,
                ),
                200,
                "author lesson-version second page",
            )
            assert [(row["version"], row["id"]) for row in author_page_two["data"]] == [
                (38, "author-page-v38"),
            ], author_page_two
            assert author_page_two["meta"]["nextCursor"] is None

            expect_status(
                request("GET", "/api/v1/admin/content/reviews", second_token),
                200,
                "reviewer role grant",
            )

            lesson_learning_content = {
                "schemaVersion": 1,
                "objective": "Ask a focused, polite question when a short written message contains an unclear reference.",
                "successCriteria": [
                    {"id": "identify-gap", "description": "Identify the unclear reference."},
                    {"id": "ask-focused-question", "description": "Ask for the missing meaning."},
                ],
                "targetLanguage": [
                    {"phrase": "Could you clarify ...?", "function": "Ask for meaning.", "example": "Could you clarify what you mean by it?"},
                    {"phrase": "Which ... do you mean?", "function": "Identify a missing detail.", "example": "Which office do you mean?"},
                ],
                "stages": [
                    {"id": "context", "type": "context", "title": "Find the gap", "instructions": "Read the message.", "learnerAction": "Name the unclear part.", "expectedEvidence": "You identify the missing detail."},
                    {"id": "input", "type": "input", "title": "Read a model", "instructions": "Read a short model exchange.", "learnerAction": "Match the question to the missing detail.", "expectedEvidence": "You identify the requested information."},
                    {"id": "noticing", "type": "noticing", "title": "Notice the purpose", "instructions": "Compare clarification and repetition.", "learnerAction": "Choose the communicative purpose.", "expectedEvidence": "You distinguish clarification from repetition."},
                    {"id": "guided-practice", "type": "guided_practice", "title": "Practise", "instructions": "Build a focused question.", "learnerAction": "Write one question.", "expectedEvidence": "The question asks for the missing meaning."},
                    {"id": "independent-practice", "type": "independent_practice", "title": "Try it alone", "instructions": "Write a new clarification question.", "learnerAction": "Create an original example.", "expectedEvidence": "You self-check the target criteria."},
                ],
            }
            invalid_content = expect_status(
                request(
                    "POST", "/api/v1/admin/content/lessons/lesson-greetings-001/versions",
                    token,
                    {
                        "learningContent": {"schemaVersion": 1},
                        "questions": [{
                            "type": "multiple_choice",
                            "prompt": "A valid question is still required.",
                            "options": [{"id": "a", "text": "A"}, {"id": "b", "text": "B"}],
                            "answerKey": "a",
                            "explanation": "Fixture.",
                            "weight": 1,
                            "position": 1,
                        }],
                    },
                ),
                400,
                "reject malformed lesson learning content",
            )
            assert invalid_content.get("error", {}).get("code") == "INVALID_CONTENT_VERSION"

            draft = expect_status(
                request(
                    "POST", "/api/v1/admin/content/lessons/lesson-greetings-001/versions",
                    token,
                    {
                        "title": "Greetings — reviewed local release",
                        "level": "A1",
                        "learningContent": lesson_learning_content,
                        "questions": [
                            {
                                "type": "multiple_choice",
                                "prompt": "Which greeting is appropriate in the morning?",
                                "options": [
                                    {"id": "a", "text": "Good morning"},
                                    {"id": "b", "text": "Good night"},
                                ],
                                "answerKey": "a",
                                "explanation": "Use good morning in the morning.",
                                "weight": 2,
                                "position": 1,
                            }
                        ],
                    },
                ),
                201,
                "create content draft",
            )
            lesson_version_id = draft["data"]["lessonVersionId"]
            assert draft["data"]["version"] == 2
            assert draft["data"]["questionCount"] == 1

            submitted = expect_status(
                request(
                    "POST",
                    f"/api/v1/admin/content/lessons/lesson-greetings-001/versions/{lesson_version_id}/submit-review",
                    token,
                    {},
                ),
                201,
                "submit content review",
            )
            review_request_id = submitted["data"]["reviewRequestId"]
            review_detail = expect_status(
                request(
                    "GET", f"/api/v1/admin/content/reviews/{review_request_id}",
                    second_token,
                ),
                200,
                "read submitted review",
            )
            assert review_detail["data"]["status"] == "pending"
            assert review_detail["data"]["lesson"]["version"] == 2
            assert review_detail["data"]["lesson"]["learningContent"]["objective"] == lesson_learning_content["objective"]
            assert review_detail["data"]["questions"][0]["answerKey"] == "a"

            # An administrator cannot publish a request while it is still pending.
            expect_status(
                request(
                    "POST", f"/api/v1/admin/content/reviews/{review_request_id}/publish",
                    second_token, {},
                ),
                409,
                "refuse publication before reviewer approval",
            )
            still_original = expect_status(
                request("GET", "/api/v1/lessons/lesson-greetings-001"),
                200,
                "published lesson remains unchanged while review is pending",
            )
            assert still_original["data"]["title"] == public_lesson["data"]["title"]

            # Even when the author also holds the reviewer role, self-review is forbidden.
            self_review = expect_status(
                request(
                    "POST", f"/api/v1/admin/content/reviews/{review_request_id}/decision",
                    token,
                    {"decision": "approve"},
                ),
                403,
                "prevent author self-review",
            )
            assert self_review.get("error", {}).get("code") == "SELF_REVIEW_FORBIDDEN"

            decision = expect_status(
                request(
                    "POST", f"/api/v1/admin/content/reviews/{review_request_id}/decision",
                    second_token,
                    {"decision": "approve"},
                ),
                200,
                "approve content review",
            )
            assert decision["data"]["status"] == "approved"

            published = expect_status(
                request(
                    "POST", f"/api/v1/admin/content/reviews/{review_request_id}/publish",
                    second_token,
                    {},
                ),
                200,
                "publish approved content",
            )
            assert published["data"]["status"] == "published"
            assert published["data"]["lessonVersionId"] == lesson_version_id

            released_lesson = expect_status(
                request("GET", "/api/v1/lessons/lesson-greetings-001"),
                200,
                "read newly published lesson",
            )
            assert released_lesson["data"]["title"] == "Greetings — reviewed local release"
            assert len(released_lesson["data"]["questions"]) == 1
            assert released_lesson["data"]["learningContent"]["objective"] == lesson_learning_content["objective"]
            assert released_lesson["data"]["questions"][0]["prompt"] == (
                "Which greeting is appropriate in the morning?"
            )
            assert "answer_key" not in json.dumps(released_lesson)
            assert "answerKey" not in json.dumps(released_lesson)

            # A rejected revision must never replace the currently published version.
            rejected_draft = expect_status(
                request(
                    "POST", "/api/v1/admin/content/lessons/lesson-greetings-001/versions",
                    token,
                    {
                        "title": "Rejected revision — must stay private",
                        "level": "A1",
                        "questions": [{
                            "type": "multiple_choice",
                            "prompt": "This rejected prompt must not be public.",
                            "options": [{"id": "a", "text": "A"}, {"id": "b", "text": "B"}],
                            "answerKey": "a",
                            "explanation": "Local rejection fixture.",
                            "weight": 1,
                            "position": 1,
                        }],
                    },
                ),
                201,
                "create revision for rejection test",
            )
            rejected_version_id = rejected_draft["data"]["lessonVersionId"]
            assert rejected_draft["data"]["version"] == 3
            rejected_submission = expect_status(
                request(
                    "POST",
                    f"/api/v1/admin/content/lessons/lesson-greetings-001/versions/{rejected_version_id}/submit-review",
                    token,
                    {},
                ),
                201,
                "submit revision for rejection",
            )
            rejected_request_id = rejected_submission["data"]["reviewRequestId"]
            rejected_review_detail = expect_status(
                request(
                    "GET", f"/api/v1/admin/content/reviews/{rejected_request_id}",
                    second_token,
                ),
                200,
                "read rejected revision review details",
            )
            assert rejected_review_detail["data"]["lesson"]["learningContent"]["objective"] == lesson_learning_content["objective"]
            rejected_decision = expect_status(
                request(
                    "POST", f"/api/v1/admin/content/reviews/{rejected_request_id}/decision",
                    second_token,
                    {"decision": "reject", "reasonCode": "quality_issue"},
                ),
                200,
                "reject content revision",
            )
            assert rejected_decision["data"]["status"] == "rejected"
            expect_status(
                request(
                    "POST", f"/api/v1/admin/content/reviews/{rejected_request_id}/publish",
                    second_token,
                    {},
                ),
                409,
                "refuse publication of rejected content",
            )
            after_rejection = expect_status(
                request("GET", "/api/v1/lessons/lesson-greetings-001"),
                200,
                "published lesson remains unchanged after rejection",
            )
            assert after_rejection["data"]["title"] == "Greetings — reviewed local release"
            assert after_rejection["data"]["questions"][0]["prompt"] == (
                "Which greeting is appropriate in the morning?"
            )
            assert after_rejection["data"]["learningContent"]["objective"] == lesson_learning_content["objective"]
            assert "Rejected revision" not in json.dumps(after_rejection)
            assert "answer_key" not in json.dumps(after_rejection)
            assert "answerKey" not in json.dumps(after_rejection)

            def assert_audit_event(action, resource_type, resource_id):
                query = urlencode({
                    "limit": "5",
                    "action": action,
                    "resourceType": resource_type,
                })
                audit = expect_status(
                    request("GET", f"/api/v1/admin/audit?{query}", second_token),
                    200,
                    f"audit event {action}",
                )
                assert any(
                    row["action"] == action and row["resourceType"] == resource_type
                    and row["resourceId"] == resource_id
                    for row in audit["data"]
                ), f"Missing audit event: {action} / {resource_type} / {resource_id}"

            assert_audit_event("content.version.created", "lesson_version", lesson_version_id)
            assert_audit_event("content.review.submitted", "content_review", review_request_id)
            assert_audit_event("content.review.approved", "content_review", review_request_id)
            assert_audit_event("content.version.published", "lesson_version", lesson_version_id)
            assert_audit_event("content.review.rejected", "content_review", rejected_request_id)

            pagination_sql = PERSIST_DIR / "admin-pagination-fixtures.sql"
            pagination_sql.write_text(
                "INSERT INTO lessons "
                "(id,course_id,slug,title,description,level,position,version,status) VALUES "
                "('lesson-review-pagination-fixture','course-english-foundations','review-pagination-fixture',"
                "'Review pagination fixture','Local test fixture','A1',98,1,'draft');"
                "INSERT INTO lesson_versions "
                "(id,lesson_id,version,title,description,level,position,status,created_by_user_id) VALUES "
                f"('review-page-v3','lesson-review-pagination-fixture',3,'Review Page 3','Local fixture','A1',3,'draft','{user_id}'),"
                f"('review-page-v4','lesson-review-pagination-fixture',4,'Review Page 4','Local fixture','A1',4,'draft','{user_id}');"
                "INSERT INTO content_review_requests "
                "(id,lesson_version_id,author_user_id,status,submitted_at) VALUES "
                f"('review-page-1','review-page-v3','{user_id}','pending','2026-11-26 10:00:00'),"
                f"('review-page-2','review-page-v4','{user_id}','pending','2026-11-26 10:00:00');"
                "INSERT INTO admin_audit_events "
                "(id,actor_user_id,action,resource_type,resource_id,request_id,metadata_json,created_at) VALUES "
                f"('audit-page-1','{second_user_id}','test.pagination','test_resource','1','req-audit-0001','{{}}','2026-11-26 10:00:00'),"
                f"('audit-page-2','{second_user_id}','test.pagination','test_resource','2','req-audit-0002','{{}}','2026-11-26 10:00:00');",
                encoding="utf-8",
            )
            run([
                "npx", "wrangler", "d1", "execute", DATABASE,
                "--local", "--persist-to", persist, f"--file={pagination_sql}",
            ])

            review_page_one = expect_status(
                request("GET", "/api/v1/admin/content/reviews?status=pending&limit=1", second_token),
                200,
                "review queue first page",
            )
            assert [row["review_request_id"] for row in review_page_one["data"]] == ["review-page-1"]
            review_cursor = review_page_one["meta"]["nextCursor"]
            assert review_cursor
            review_page_two = expect_status(
                request(
                    "GET",
                    "/api/v1/admin/content/reviews?" + urlencode({
                        "status": "pending", "limit": "1", "cursor": review_cursor
                    }),
                    second_token,
                ),
                200,
                "review queue second page",
            )
            assert [row["review_request_id"] for row in review_page_two["data"]] == ["review-page-2"]
            assert review_page_two["meta"]["nextCursor"] is None

            audit_page_one = expect_status(
                request("GET", "/api/v1/admin/audit?limit=1&action=test.pagination&resourceType=test_resource", second_token),
                200,
                "audit first page",
            )
            assert [row["id"] for row in audit_page_one["data"]] == ["audit-page-2"]
            audit_cursor = audit_page_one["meta"]["nextCursor"]
            assert audit_cursor
            audit_page_two = expect_status(
                request(
                    "GET",
                    "/api/v1/admin/audit?" + urlencode({
                        "limit": "1", "action": "test.pagination", "resourceType": "test_resource", "cursor": audit_cursor
                    }),
                    second_token,
                ),
                200,
                "audit second page",
            )
            assert [row["id"] for row in audit_page_two["data"]] == ["audit-page-1"]
            assert audit_page_two["meta"]["nextCursor"] is None

            revoke_file = PERSIST_DIR / "revoke-local-admin-roles.sql"
            revoke_file.write_text(
                "UPDATE user_roles SET revoked_at=CURRENT_TIMESTAMP "
                "WHERE id IN ('local-admin-role','local-reviewer-role','local-author-reviewer-role');",
                encoding="utf-8",
            )
            run([
                "npx", "wrangler", "d1", "execute", DATABASE,
                "--local", "--persist-to", persist, f"--file={revoke_file}",
            ])
            expect_status(
                request("GET", "/api/v1/admin/audit", second_token),
                403,
                "admin role revocation",
            )
            expect_status(
                request("GET", "/api/v1/admin/content/reviews", second_token),
                403,
                "reviewer role revocation",
            )

            expect_status(
                request("GET", f"/api/v1/attempts/{attempt_id}", second_token),
                404,
                "cross-user attempt read",
            )
            expect_status(
                request(
                    "POST", f"/api/v1/attempts/{attempt_id}/answers",
                    second_token,
                    {"questionId": questions[0]["id"], "answer": "a"},
                ),
                404,
                "cross-user answer write",
            )

            logout = expect_status(
                request("POST", "/api/v1/auth/logout", token, {}),
                200,
                "logout",
            )
            assert logout["data"]["loggedOut"] is True
            expect_status(request("GET", "/api/v1/me", token), 401, "revoked session")

            # Seed the bucket at its threshold rather than sending 30 requests.
            # This keeps the integration check deterministic across minute boundaries.
            rate_limit_ip = "203.0.113.12"
            rate_limit_key = hmac.new(
                BOT_TOKEN.encode(),
                f"telegram-login-rate-limit:{rate_limit_ip}".encode(),
                hashlib.sha256,
            ).hexdigest()
            seed_rate_limit = PERSIST_DIR / "seed-rate-limit.sql"
            seed_rate_limit.write_text(
                "INSERT INTO auth_rate_limits (bucket_key,window_start,request_count,updated_at) "
                f"VALUES ('{rate_limit_key}',strftime('%Y-%m-%dT%H:%M:00.000Z','now'),30,strftime('%Y-%m-%dT%H:%M:%fZ','now')) "
                "ON CONFLICT(bucket_key) DO UPDATE SET "
                "window_start=excluded.window_start,request_count=excluded.request_count,updated_at=excluded.updated_at;",
                encoding="utf-8",
            )
            run([
                "npx", "wrangler", "d1", "execute", DATABASE,
                "--local", "--persist-to", persist, f"--file={seed_rate_limit}",
            ])
            status, limited_body, response_headers = request(
                "POST", "/api/v1/auth/telegram",
                payload={"initData": "invalid"},
                ip=rate_limit_ip,
                include_headers=True,
            )
            assert status == 429, (status, limited_body)
            assert limited_body.get("error", {}).get("code") == "RATE_LIMITED"
            assert response_headers.get("Retry-After") == "60", response_headers

            # Stop the application Worker before opening a second Wrangler Worker
            # against the same Local D1 persistence directory.
            process.terminate()
            try:
                process.wait(timeout=10)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait(timeout=5)

            run_progress_rebuild_integration(persist)

            print(
                "Wrangler local D1 integration passed: Telegram HMAC/replay, "
                "session issuance/revocation, published A2 clarification content and outcome retrieval, "
                "versioned outcome/mapping authoring, reviewer self-review denial, approval/admin publication, "
                "cross-lesson mapping rejection, published mapping immutability, attempt mapping snapshots, "
                "server-derived item-level evidence and inference limits, snapshot batch rollback, legacy-attempt non-attribution, content privacy, attempt ownership, "
                "answer idempotency, concurrent completion, concurrent login replay, concurrent same-identity account convergence, "
                "admin/reviewer RBAC grant/revocation, review/audit cursor pagination, login rate limiting with Retry-After, "
                "and frontend API response-contract compatibility."
            )
        finally:
            process.terminate()
            try:
                process.wait(timeout=10)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait(timeout=5)


if __name__ == "__main__":
    try:
        main()
    finally:
        shutil.rmtree(PERSIST_DIR, ignore_errors=True)
