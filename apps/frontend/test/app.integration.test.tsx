/* @vitest-environment jsdom */

import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import {
  api,
  setAccessToken,
  type Attempt,
  type Course,
  type Lesson,
  type LearningHistoryEntry,
  type Profile,
  type ProgressEntry,
  type LessonLearningContent,
} from "../src/api";

const profile: Profile = {
  id: "user-integration-1",
  display_name: "Local Learner",
  created_at: "2026-11-27T00:00:00.000Z",
};

const course: Course = {
  id: "course-english-foundations",
  slug: "english-foundations",
  title: "English Foundations",
  description: "A starter course.",
  source_language: "fa",
  target_language: "en",
};

const lesson: Lesson = {
  id: "lesson-greetings-001",
  course_id: course.id,
  slug: "greetings",
  title: "Greetings and Introductions",
  description: "Practice common greetings.",
  level: "A1",
  position: 1,
  version: 1,
};

const savedProgress: ProgressEntry = {
  lesson_id: lesson.id,
  course_id: course.id,
  best_score: 100,
  completed_count: 1,
  lesson_title: lesson.title,
  last_completed_at: "2026-11-27T00:05:00.000Z",
};

const savedHistory: LearningHistoryEntry = {
  attemptId: "attempt-history-1",
  lessonId: lesson.id,
  lessonVersion: 1,
  lessonTitle: lesson.title,
  courseId: course.id,
  courseTitle: course.title,
  status: "completed",
  score: 100,
  startedAt: "2026-11-27T00:00:00.000Z",
  completedAt: "2026-11-27T00:05:00.000Z",
  questionCount: 2,
  correctAnswerCount: 2,
};
const sampleLearningContent: LessonLearningContent = {
  schemaVersion: 1,
  objective: "Identify an unclear reference and choose a polite clarification question.",
  successCriteria: [
    { id: "identify-gap", description: "Identify the unclear reference." },
    { id: "ask-focused-question", description: "Ask for the missing meaning." },
  ],
  targetLanguage: [
    { phrase: "Could you clarify ...?", function: "Ask for meaning.", example: "Could you clarify what you mean by it?" },
    { phrase: "Which ... do you mean?", function: "Identify a missing detail.", example: "Which office do you mean?" },
  ],
  stages: [
    { id: "context", type: "context", title: "Find the information gap", instructions: "Read the unclear message.", learnerAction: "Name the unclear part.", expectedEvidence: "You identify the missing detail." },
    { id: "input", type: "input", title: "Read a model", instructions: "Read the short exchange.", learnerAction: "Match the question to the missing detail.", expectedEvidence: "You identify the requested detail." },
    { id: "noticing", type: "noticing", title: "Clarification is not repetition", instructions: "Compare clarification with repetition.", learnerAction: "Choose the correct purpose.", expectedEvidence: "You distinguish the purposes." },
    { id: "guided-practice", type: "guided_practice", title: "Build a focused question", instructions: "Choose a useful clarification phrase.", learnerAction: "Write one polite question.", expectedEvidence: "Your question requests the missing meaning." },
    { id: "independent-practice", type: "independent_practice", title: "Try a new message", instructions: "Write a new clarification question.", learnerAction: "Create an original example.", expectedEvidence: "You self-check the target criteria." },
  ],
};

const sampleOutcomeEvidence = {
  outcomeId: "a2.reception.clarification-selection",
  outcomeVersion: 1,
  mappingId: "a2-clarification-mcq",
  mappingVersion: 1,
  questionId: "question-greetings-001",
  questionVersionId: "question-greetings-001:v1",
  criterionId: "request-clarification",
  isCorrect: true,
  observedAt: "2026-11-27T00:05:00.000Z",
  supportedClaim: "The learner selected a contextually appropriate clarification expression in the sampled written-dialogue multiple-choice task.",
  excludedClaims: ["spontaneous speaking", "mastery"],
};

function makeAttempt(answers: Record<string, string> = {}): Attempt {
  return {
    id: "attempt-integration-1",
    lesson_id: lesson.id,
    status: "in_progress",
    score: null,
    learningContent: sampleLearningContent,
    outcomeEvidence: [],
    questions: [
      {
        id: "question-greetings-001",
        type: "multiple_choice",
        prompt: "Choose the correct greeting for the morning.",
        options: [
          { id: "a", text: "Good morning" },
          { id: "b", text: "Good night" },
        ],
        position: 1,
        submittedAnswer: answers["question-greetings-001"] ?? null,
        isCorrect: null,
      },
      {
        id: "question-greetings-002",
        type: "multiple_choice",
        prompt: "What is a suitable response to “How are you?”",
        options: [
          { id: "a", text: "I am fine, thank you." },
          { id: "b", text: "See you yesterday." },
        ],
        position: 2,
        submittedAnswer: answers["question-greetings-002"] ?? null,
        isCorrect: null,
      },
    ],
  };
}

function findButton(container: HTMLElement, label: string): HTMLButtonElement {
  const button = Array.from(container.querySelectorAll("button"))
    .find((item) => item.textContent?.includes(label) || item.getAttribute("aria-label")?.includes(label));
  if (!button) throw new Error(`Button not found: ${label}`);
  return button;
}

afterEach(() => {
  setAccessToken(null);
  vi.restoreAllMocks();
  Reflect.deleteProperty(window, "Telegram");
});

it("runs the Telegram sign-in, lesson, answer, completion, progress, and logout journey", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const secureValues = new Map<string, string>();
  const secureStorage = {
    getItem: (key: string, callback: (error: string | null, value: string | null) => void) =>
      callback(null, secureValues.get(key) ?? null),
    setItem: (key: string, value: string, callback: (error: string | null, stored?: boolean) => void) => {
      secureValues.set(key, value);
      callback(null, true);
    },
    removeItem: (key: string, callback: (error: string | null, removed?: boolean) => void) => {
      secureValues.delete(key);
      callback(null, true);
    },
  };

  const telegramReady = vi.fn();
  const telegramExpand = vi.fn();
  Object.defineProperty(window, "Telegram", {
    configurable: true,
    value: {
      WebApp: {
        initData: "signed-local-telegram-init-data",
        ready: telegramReady,
        expand: telegramExpand,
        isVersionAtLeast: () => true,
        SecureStorage: secureStorage,
      },
    },
  });

  let attemptReads = 0;
  let progressReads = 0;

  vi.spyOn(api, "courses").mockResolvedValue([course]);
  vi.spyOn(api, "lessons").mockResolvedValue([lesson]);
  let resolveLogin: ((value: Awaited<ReturnType<typeof api.login>>) => void) | null = null;
  vi.spyOn(api, "login").mockImplementation(() => new Promise((resolve) => {
    resolveLogin = resolve;
  }));
  vi.spyOn(api, "profile").mockResolvedValue(profile);
  vi.spyOn(api, "progress").mockImplementation(async () => {
    progressReads += 1;
    return progressReads === 1 ? [] : [savedProgress];
  });
  let historyReads = 0;
  vi.spyOn(api, "history").mockImplementation(async () => {
    historyReads += 1;
    return {
      data: historyReads === 1 ? [] : [savedHistory],
      meta: { nextCursor: null },
    };
  });
  vi.spyOn(api, "startAttempt").mockResolvedValue({
    attemptId: "attempt-integration-1",
    status: "in_progress",
  });
  vi.spyOn(api, "attempt").mockImplementation(async () => {
    attemptReads += 1;
    if (attemptReads === 1) return makeAttempt();
    if (attemptReads === 2) throw new Error("Temporary attempt refresh failure");
    return makeAttempt({
      "question-greetings-001": "a",
      "question-greetings-002": "a",
    });
  });
  vi.spyOn(api, "answer").mockResolvedValue({
    accepted: true,
    isCorrect: true,
    duplicate: false,
  });
  vi.spyOn(api, "complete").mockResolvedValue({
    status: "completed",
    score: 100,
    completedAt: "2026-11-27T00:05:00.000Z",
    outcomeEvidence: [sampleOutcomeEvidence],
  });
  vi.spyOn(api, "logout").mockResolvedValue({ loggedOut: true });

  const { default: App } = await import("../src/App");
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);

  try {
    await act(async () => {
      root.render(<App />);
      // Allow the secure-storage read to resolve and start automatic login.
      await Promise.resolve();
    });

    expect(telegramReady).toHaveBeenCalledOnce();
    expect(telegramExpand).toHaveBeenCalledOnce();
    expect(api.login).toHaveBeenCalledOnce();
    const signInButton = container.querySelector<HTMLButtonElement>(".account-action");
    expect(signInButton?.disabled).toBe(true);
    signInButton?.click();

    await act(async () => {
      resolveLogin?.({
        accessToken: "local-integration-session",
        expiresAt: "2026-12-04T00:00:00.000Z",
        user: { id: profile.id, displayName: profile.display_name },
      });
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(api.login).toHaveBeenCalledOnce();
    expect(secureValues.get("englishcode_session")).toBe("local-integration-session");
    expect(container.textContent).toContain("English Foundations");
    expect(container.textContent).toContain("Recent attempts");

    await act(async () => {
      findButton(container, "English Foundations").click();
    });
    expect(container.textContent).toContain("Greetings and Introductions");

    await act(async () => {
      findButton(container, "Start Greetings and Introductions").click();
    });
    expect(container.textContent).toContain("Learning objective");
    expect(container.textContent).toContain("Find the information gap");
    expect(container.textContent).toContain("Could you clarify ...?");
    for (let index = 0; index < 3; index += 1) {
      await act(async () => {
        findButton(container, "Next step").click();
      });
    }
    const practiceInput = container.querySelector<HTMLTextAreaElement>("#lesson-practice-response");
    expect(practiceInput).not.toBeNull();
    await act(async () => {
      const valueSetter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set;
      valueSetter?.call(practiceInput, "Could you clarify what you mean by the second file?");
      practiceInput?.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(practiceInput?.value).toBe("Could you clarify what you mean by the second file?");
    await act(async () => {
      findButton(container, "Next step").click();
    });
    expect(container.textContent).toContain("Try a new message");
    expect(container.querySelector<HTMLTextAreaElement>("#lesson-practice-response")?.value).toBe("");
    await act(async () => {
      const practice = container.querySelector<HTMLTextAreaElement>("#lesson-practice-response");
      const valueSetter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set;
      valueSetter?.call(practice, "Which item do you mean?");
      practice?.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => {
      findButton(container, "Previous step").click();
    });
    expect(container.querySelector<HTMLTextAreaElement>("#lesson-practice-response")?.value).toBe(
      "Could you clarify what you mean by the second file?",
    );
    await act(async () => {
      findButton(container, "Next step").click();
    });
    expect(container.querySelector<HTMLTextAreaElement>("#lesson-practice-response")?.value).toBe(
      "Which item do you mean?",
    );
    await act(async () => {
      findButton(container, "Start assessment").click();
    });
    expect(container.textContent).toContain("Choose the correct greeting for the morning.");

    await act(async () => {
      container.querySelector<HTMLButtonElement>(".answer-option")?.click();
    });
    await act(async () => {
      findButton(container, "Check answer").click();
    });
    expect(container.textContent).toContain("Correct answer. Your answer was saved, but the lesson could not refresh.");

    await act(async () => {
      findButton(container, "Continue").click();
    });
    expect(container.textContent).toContain("What is a suitable response to");

    await act(async () => {
      container.querySelector<HTMLButtonElement>(".answer-option")?.click();
    });
    await act(async () => {
      findButton(container, "Check answer").click();
    });

    await act(async () => {
      findButton(container, "Complete lesson").click();
    });
    expect(container.querySelector(".result-score")?.textContent).toContain("100");
    expect(container.textContent).toContain("What this task showed");
    expect(container.textContent).toContain("Correct response");
    expect(container.textContent).toContain("spontaneous speaking");
    expect(container.textContent).toContain("Your result has been saved");

    await act(async () => {
      findButton(container, "Back to courses").click();
    });
    expect(container.textContent).toContain("1 unique lesson");
    expect(container.textContent).toContain("Recent attempts");
    expect(container.textContent).toContain("2/2 correct");
    expect(container.textContent).toContain("Greetings and Introductions");

    await act(async () => {
      findButton(container, "Sign out").click();
    });
    expect(api.logout).toHaveBeenCalledOnce();
    expect(secureValues.has("englishcode_session")).toBe(false);
    expect(container.textContent).toContain("Reopen app to sign in");
  } finally {
    await act(async () => root.unmount());
    container.remove();
  }
});


it("restores an existing Telegram Secure Storage session after a fresh app mount", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const secureValues = new Map<string, string>([["englishcode_session", "persisted-session-token"]]);
  const secureStorage = {
    getItem: vi.fn((key: string, callback: (error: string | null, value: string | null) => void) =>
      callback(null, secureValues.get(key) ?? null)),
    setItem: vi.fn((_key: string, _value: string, callback: (error: string | null, stored?: boolean) => void) =>
      callback(null, true)),
    removeItem: vi.fn((key: string, callback: (error: string | null, removed?: boolean) => void) => {
      secureValues.delete(key);
      callback(null, true);
    }),
  };
  const telegramReady = vi.fn();
  const telegramExpand = vi.fn();
  Object.defineProperty(window, "Telegram", {
    configurable: true,
    value: {
      WebApp: {
        initData: "fresh-init-data-from-reopened-mini-app",
        ready: telegramReady,
        expand: telegramExpand,
        isVersionAtLeast: () => true,
        SecureStorage: secureStorage,
      },
    },
  });

  setAccessToken(null);
  vi.spyOn(api, "courses").mockResolvedValue([course]);
  const profileRequest = vi.spyOn(api, "profile").mockResolvedValue(profile);
  const loginRequest = vi.spyOn(api, "login").mockRejectedValue(new Error("Login must not run when a saved session is valid."));
  const progressRequest = vi.spyOn(api, "progress").mockResolvedValue([savedProgress]);
  vi.spyOn(api, "history").mockResolvedValue({
    data: [savedHistory],
    meta: { nextCursor: null },
  });

  const { default: App } = await import("../src/App");
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);

  try {
    await act(async () => {
      root.render(<App />);
      for (let i = 0; i < 8; i += 1) await Promise.resolve();
    });

    expect(telegramReady).toHaveBeenCalledOnce();
    expect(telegramExpand).toHaveBeenCalledOnce();
    expect(secureStorage.getItem).toHaveBeenCalledWith("englishcode_session", expect.any(Function));
    expect(profileRequest).toHaveBeenCalledOnce();
    expect(loginRequest).not.toHaveBeenCalled();
    expect(progressRequest).toHaveBeenCalledOnce();
    expect(secureValues.get("englishcode_session")).toBe("persisted-session-token");
    expect(container.textContent).toContain("Local Learner");
    expect(container.textContent).toContain("1 unique lesson");
  } finally {
    await act(async () => root.unmount());
    container.remove();
  }
});


it("keeps the latest course selection when an earlier lesson request resolves late", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const secondCourse: Course = {
    ...course,
    id: "course-english-conversation",
    slug: "english-conversation",
    title: "English Conversation",
  };
  const firstLesson: Lesson = { ...lesson, title: "First course lesson" };
  const secondLesson: Lesson = {
    ...lesson,
    id: "lesson-conversation-001",
    course_id: secondCourse.id,
    title: "Second course lesson",
  };

  let resolveFirst!: (value: Lesson[]) => void;
  let resolveSecond!: (value: Lesson[]) => void;
  const firstRequest = new Promise<Lesson[]>((resolve) => { resolveFirst = resolve; });
  const secondRequest = new Promise<Lesson[]>((resolve) => { resolveSecond = resolve; });

  vi.spyOn(api, "courses").mockResolvedValue([course, secondCourse]);
  vi.spyOn(api, "lessons").mockImplementation((courseId) =>
    courseId === course.id ? firstRequest : secondRequest,
  );

  const { default: App } = await import("../src/App");
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);

  try {
    await act(async () => {
      root.render(<App />);
      await Promise.resolve();
    });
    expect(container.textContent).toContain("English Foundations");
    expect(container.textContent).toContain("English Conversation");

    await act(async () => {
      findButton(container, "English Foundations").click();
    });
    expect(container.textContent).toContain("Loading your learning space");

    await act(async () => {
      findButton(container, "All courses").click();
    });
    expect(container.textContent).toContain("English Conversation");

    await act(async () => {
      findButton(container, "English Conversation").click();
    });
    await act(async () => {
      resolveSecond([secondLesson]);
      await Promise.resolve();
    });
    expect(container.textContent).toContain("Second course lesson");

    await act(async () => {
      resolveFirst([firstLesson]);
      await Promise.resolve();
    });
    expect(container.textContent).toContain("English Conversation");
    expect(container.textContent).toContain("Second course lesson");
    expect(container.textContent).not.toContain("First course lesson");
  } finally {
    await act(async () => root.unmount());
    container.remove();
  }
});

it("does not show a previous course's lessons after the next course request fails", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const secondCourse: Course = {
    ...course,
    id: "course-english-conversation",
    slug: "english-conversation",
    title: "English Conversation",
  };

  vi.spyOn(api, "courses").mockResolvedValue([course, secondCourse]);
  const retryLesson: Lesson = {
    ...lesson,
    id: "lesson-retry-001",
    course_id: secondCourse.id,
    title: "Recovered lesson",
  };
  vi.spyOn(api, "lessons")
    .mockResolvedValueOnce([lesson])
    .mockRejectedValueOnce(new Error("Temporary lesson service failure"))
    .mockResolvedValueOnce([retryLesson]);

  const { default: App } = await import("../src/App");
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);

  try {
    await act(async () => {
      root.render(<App />);
      await Promise.resolve();
    });
    await act(async () => {
      findButton(container, "English Foundations").click();
    });
    expect(container.textContent).toContain("Greetings and Introductions");

    await act(async () => {
      findButton(container, "All courses").click();
    });
    await act(async () => {
      findButton(container, "English Conversation").click();
    });

    expect(container.textContent).toContain("Temporary lesson service failure");
    expect(container.textContent).toContain("Lessons could not be loaded");
    expect(container.textContent).not.toContain("Greetings and Introductions");

    await act(async () => {
      container.querySelector<HTMLButtonElement>('[aria-label="Dismiss error"]')?.click();
    });
    expect(container.textContent).toContain("Retry loading lessons");
    await act(async () => {
      findButton(container, "Retry loading lessons").click();
    });
    expect(container.textContent).toContain("Recovered lesson");
    expect(container.textContent).not.toContain("Greetings and Introductions");
  } finally {
    await act(async () => root.unmount());
    container.remove();
  }
});


it("keeps the course-catalogue failure state after dismissing the alert and can retry", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  vi.spyOn(api, "courses")
    .mockRejectedValueOnce(new Error("Temporary catalogue service failure"))
    .mockResolvedValueOnce([course]);

  const { default: App } = await import("../src/App");
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);

  try {
    await act(async () => {
      root.render(<App />);
      await Promise.resolve();
    });
    expect(container.textContent).toContain("Temporary catalogue service failure");
    expect(container.textContent).toContain("The course catalogue could not be loaded.");

    await act(async () => {
      container.querySelector<HTMLButtonElement>('[aria-label="Dismiss error"]')?.click();
    });
    expect(container.textContent).toContain("The course catalogue could not be loaded.");
    expect(container.textContent).toContain("Retry loading courses");

    await act(async () => {
      findButton(container, "Retry loading courses").click();
    });
    expect(container.textContent).toContain("English Foundations");
    expect(container.textContent).not.toContain("The course catalogue could not be loaded.");
  } finally {
    await act(async () => root.unmount());
    container.remove();
  }
});
