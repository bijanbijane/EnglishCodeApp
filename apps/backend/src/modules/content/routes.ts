import { Hono } from "hono";
import type { AppEnv } from "../../env";
import { AppError } from "../../shared/errors";
import { contentRepository } from "./repository";
import { validateLessonLearningContent, type LessonLearningContent } from "../../../../../packages/learning-core/src/lesson-content";

const content = new Hono<AppEnv>();

content.get("/courses", async (c) => {
  const courses = await contentRepository.listPublishedCourses(c.env.DB);
  return c.json({
    data: courses,
    meta: { requestId: c.get("requestId") },
  });
});

content.get("/courses/:courseId/lessons", async (c) => {
  const lessons = await contentRepository.listPublishedLessons(
    c.env.DB,
    c.req.param("courseId"),
  );
  return c.json({
    data: lessons,
    meta: { requestId: c.get("requestId") },
  });
});

content.get("/lessons/:lessonId", async (c) => {
  const lesson = await contentRepository.getPublishedLesson(
    c.env.DB,
    c.req.param("lessonId"),
  );
  if (!lesson) throw new AppError("NOT_FOUND", "Lesson was not found.", 404);

  let learningContent: LessonLearningContent | null = null;
  try {
    const parsed = JSON.parse(lesson.learning_content_json ?? "{}") as unknown;
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      throw new Error("Learning content must be an object.");
    }
    if (Object.keys(parsed).length > 0) {
      const validation = validateLessonLearningContent(parsed);
      if (!validation.valid) throw new Error("Learning content failed schema validation.");
      learningContent = parsed as LessonLearningContent;
    }
  } catch {
    throw new AppError("INTERNAL_ERROR", "Published lesson learning content is invalid.", 500);
  }
  const { learning_content_json: _learningContentJson, ...publicLesson } = lesson;
  const rows = await contentRepository.listLessonQuestions(c.env.DB, lesson.lesson_version_id);
  const questions = rows.map((question) => {
    let options: unknown;
    try {
      options = JSON.parse(question.options_json);
    } catch {
      throw new AppError("INTERNAL_ERROR", "Published lesson content is invalid.", 500);
    }
    if (!Array.isArray(options)) {
      throw new AppError("INTERNAL_ERROR", "Published lesson content is invalid.", 500);
    }
    return {
      id: question.id,
      type: question.type,
      prompt: question.prompt,
      options,
      position: question.position,
    };
  });

  return c.json({
    data: { ...publicLesson, learningContent, questions },
    meta: { requestId: c.get("requestId") },
  });
});

export default content;
