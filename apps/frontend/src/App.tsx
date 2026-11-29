import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
const LearningContentModule = lazy(() => import("./features/learning-content/LearningContentModule"));
import { api, setAccessToken, type Course, type Lesson, type Profile } from "./api";
import { getSessionErrorMessage, restoreSession, revokeSession } from "./auth";
import { getTelegramWebApp } from "./platform/telegram";
import { useLearningProgress } from "./hooks/useLearningProgress";
import { useAttemptLifecycle } from "./hooks/useAttemptLifecycle";
import { useCourseCatalog } from "./hooks/useCourseCatalog";
import { useLearningHistory } from "./hooks/useLearningHistory";

type Screen = "home" | "lesson" | "result" | "content";
type ContentTab = "vocabulary" | "correction" | "lesson";
function App() {
  const telegram = getTelegramWebApp();

  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  const [screen, setScreen] = useState<Screen>("home");
  const [contentTab, setContentTab] = useState<ContentTab>("vocabulary");

  const [appBusy, setAppBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [learningStageIndex, setLearningStageIndex] = useState(0);
  const [assessmentStarted, setAssessmentStarted] = useState(false);
  const [practiceDrafts, setPracticeDrafts] = useState<Record<string, string>>({});
  const [score, setScore] = useState<number | null>(null);
  const [signedOut, setSignedOut] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const authStarted = useRef(false);
  const authInFlight = useRef(false);

  const handleProgressError = useCallback((e: unknown) => {
    setNotice(e instanceof Error ? e.message : "Could not load learning progress.");
  }, []);
  const { progress, progressLoading, refreshProgress } = useLearningProgress(profile, handleProgressError);
  const handleHistoryError = useCallback((e: unknown) => {
    setNotice(e instanceof Error ? e.message : "Could not load learning history.");
  }, []);
  const {
    history, historyLoading, historyLoadFailed, historyLoadingMore, hasMoreHistory, refreshHistory, loadMoreHistory,
  } = useLearningHistory({ profile, onError: handleHistoryError });
  const refreshLearnerData = useCallback(async () => {
    await Promise.all([refreshProgress(), refreshHistory()]);
  }, [refreshProgress, refreshHistory]);
  const handleCatalogError = useCallback((message: string) => setError(message), []);
  const {
    courses, lessons, coursesLoadFailed, lessonsLoadFailed, loading,
    loadCourses, openCourse, showCourses,
  } = useCourseCatalog({ onError: handleCatalogError });
  const handleAttemptError = useCallback((message: string) => setError(message), []);
  const handleAttemptNotice = useCallback((message: string) => setNotice(message), []);
  const handleAttemptCompleted = useCallback((resultScore: number) => {
    setScore(resultScore);
    setScreen("result");
  }, []);
  const {
    attempt, busy: attemptBusy, startAttempt, submitAnswer: runSubmitAnswer,
    completeAttempt: runCompleteAttempt, clearAttempt,
  } = useAttemptLifecycle({
    profile, refreshProgress: refreshLearnerData, onError: handleAttemptError,
    onNotice: handleAttemptNotice, onCompleted: handleAttemptCompleted,
  });
  const busy = appBusy || attemptBusy;

  useEffect(() => {
    telegram?.ready();
    telegram?.expand();
    void loadCourses();
    if (!telegram || authStarted.current) return;
    authStarted.current = true;

    const secureStorage = telegram.SecureStorage;
    if (!telegram.isVersionAtLeast?.("9.0") || !secureStorage) {
      setNotice("Secure sign-in requires a recent Telegram app with Secure Storage support.");
      return;
    }

    // Prevent a manual sign-in click from racing this automatic restore/login.
    authInFlight.current = true;
    setAuthLoading(true);
    void restoreSession({
      storage: secureStorage,
      initData: telegram.initData,
      profile: api.profile,
      login: api.login,
      setToken: setAccessToken,
    }).then(setProfile).catch((e: unknown) => {
      setAccessToken(null);
      setNotice(getSessionErrorMessage(e));
    }).finally(() => {
      authInFlight.current = false;
      setAuthLoading(false);
    });
  }, [loadCourses]);

  const selectCourse = async (course: Course) => {
    setSelectedCourse(course); setSelectedLesson(null);
    await openCourse(course);
  };

  const returnToCourses = () => {
    showCourses();
    setSelectedCourse(null);
    setSelectedLesson(null);
  };

  const startLesson = async (lesson: Lesson) => {
    if (!profile) { setError("Open this app inside Telegram to sign in before starting a lesson."); return; }
    setError(""); setNotice("");
    const loadedAttempt = await startAttempt(lesson);
    if (loadedAttempt) {
      const lessonWithContent: Lesson = { ...lesson, learningContent: loadedAttempt.learningContent ?? null };
      setSelectedLesson(lessonWithContent);
      setQuestionIndex(0);
      setLearningStageIndex(0);
      setPracticeDrafts({});
      setAssessmentStarted(!loadedAttempt.learningContent);
      setAnswer(null);
      setScreen("lesson");
    }
  };

  const currentQuestion = attempt?.questions[questionIndex];
  const learningContent = selectedLesson?.learningContent ?? null;
  const currentLearningStage = learningContent?.stages[learningStageIndex];
  const completed = useMemo(() => attempt?.questions.filter((q) => q.submittedAnswer !== null).length ?? 0, [attempt]);

  const submitAnswer = async () => {
    if (!currentQuestion || !answer) return;
    if (await runSubmitAnswer(currentQuestion, answer)) setAnswer(null);
  };

  const finishAttempt = () => { void runCompleteAttempt(); };

  const goHome = () => { setScreen("home"); setSelectedLesson(null); setAssessmentStarted(false); setLearningStageIndex(0); setPracticeDrafts({}); clearAttempt(); setNotice(""); setError(""); };
  const scrollToSection = (id: string) => document.getElementById(id)?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  const openContent = (tab: ContentTab) => { setContentTab(tab); setScreen("content"); };

  const signIn = async () => {
    if (authInFlight.current) return;
    if (!telegram?.SecureStorage || !telegram.isVersionAtLeast?.("9.0")) {
      setError("Secure sign-in requires a recent Telegram app with Secure Storage support.");
      return;
    }
    authInFlight.current = true;
    setAuthLoading(true);
    setAppBusy(true); setError(""); setNotice("");
    try {
      const restored = await restoreSession({
        storage: telegram.SecureStorage,
        initData: telegram.initData,
        profile: api.profile,
        login: api.login,
        setToken: setAccessToken,
      });
      setProfile(restored);
      setNotice("You are signed in.");
    } catch (e) {
      setAccessToken(null);
      setError(getSessionErrorMessage(e));
    } finally {
      authInFlight.current = false;
      setAuthLoading(false);
      setAppBusy(false);
    }
  };

  const logout = async () => {
    setAppBusy(true); setError("");
    try {
      if (!telegram?.SecureStorage) throw new Error("Secure session storage is unavailable.");
      const result = await revokeSession({
        storage: telegram.SecureStorage,
        logout: api.logout,
        setToken: setAccessToken,
      });
      setProfile(null); setSignedOut(true);
      setNotice(result.storageCleared
        ? "You have signed out. Close and reopen the Mini App to start a new Telegram sign-in session."
        : "You are signed out on the server, but Telegram could not clear the saved local token. Close and reopen the Mini App; the expired token will be replaced during sign-in.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not sign out."); }
    finally { setAppBusy(false); }
  };

  return <main className={`app-shell ${screen === "home" ? "has-bottom-nav" : ""}`}>
    <header id="home-top" className="topbar">
      <button className="brand" onClick={goHome} aria-label="English Code home"><span className="brand-mark">EC</span><span>english<span className="brand-accent">code</span></span></button>
      <div className="account">{profile ? <><span className="status-dot" />{profile.display_name || "Learner"}<button className="text-button account-action bilingual-text-button" onClick={() => void logout()} disabled={busy}><span>Sign out</span><small lang="fa" dir="rtl">خروج</small></button></> : telegram ? signedOut ? <span className="muted">Reopen app to sign in</span> : <button className="text-button account-action" onClick={() => void signIn()} disabled={busy || authLoading}><span className="bilingual-button-label"><span>{busy || authLoading ? "Connecting…" : "Sign in"}</span><small lang="fa" dir="rtl">{busy || authLoading ? "در حال اتصال…" : "ورود"}</small></span></button> : <span className="muted">Preview mode</span>}</div>
    </header>

    <section className="dashboard-hero" aria-labelledby="dashboard-title">
      <div className="dashboard-hero-copy">
        <p className="dashboard-kicker">YOUR LEARNING JOURNEY</p>
        <h1 id="dashboard-title">Make English<br /><em>part of your day.</em><span className="dashboard-title-fa" lang="fa" dir="rtl">یادگیری انگلیسی را بخشی از روزت کن</span></h1>
        <p className="dashboard-description">Short, focused lessons. Measurable progress. A learning path built around consistency.</p>
        <div className="dashboard-hero-meta">
          <span>{courses.length} published {courses.length === 1 ? "course" : "courses"}</span>
          <span>{profile ? `${progress.length} lessons practiced` : "Sign in to save your progress"}</span>
        </div>
        <button className="dashboard-hero-button" onClick={() => courses[0] ? void selectCourse(courses[0]) : scrollToSection("course-catalog")}>
          <span className="bilingual-button-label"><span>{courses[0] ? "Explore learning path" : "Explore courses"}</span><small>{courses[0] ? "مشاهده مسیر یادگیری" : "مشاهده دوره‌ها"}</small></span><span aria-hidden="true">↗</span>
        </button>
      </div>
      <div className="dashboard-hero-art" aria-hidden="true">
        <svg viewBox="0 0 190 170" role="presentation">
          <circle cx="105" cy="83" r="73" fill="#FFFFFF" opacity=".08" />
          <circle cx="148" cy="30" r="8" fill="#9BD7FF" />
          <path d="M26 126 48 108l20 10 24-37 25 18 21-35 25 15" fill="none" stroke="#A7D9FF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity=".8"/>
          <path d="M40 130h112" stroke="#FFFFFF" strokeWidth="2" opacity=".3"/>
          <rect x="55" y="48" width="78" height="87" rx="10" fill="#FFFFFF"/>
          <path d="M94 59v65" stroke="#D8E5FF" strokeWidth="2"/>
          <path d="M67 69h18M67 80h18M67 91h18M105 69h16M105 80h16M105 91h16" stroke="#5275C7" strokeWidth="3" strokeLinecap="round"/>
          <path d="m76 111 8 8 15-17" fill="none" stroke="#28A58B" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="m25 35 4 9 9 4-9 4-4 9-4-9-9-4 9-4zM157 107l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#FFD98A"/>
        </svg>
      </div>
    </section>

    {error && <div className="alert" role="alert"><span>{error}</span><button onClick={() => setError("")} aria-label="Dismiss error">×</button></div>}
    {notice && <div className="notice" role="status">{notice}<button onClick={() => setNotice("")} aria-label="Dismiss message">×</button></div>}

    {screen === "home" && <>
      <nav className="dashboard-quick-actions" aria-label="Quick learning access">
        <button className="quick-action-card quick-action-courses" onClick={() => scrollToSection("course-catalog")}>
          <span className="quick-action-icon" aria-hidden="true">▤</span><strong>Courses</strong><small lang="fa" dir="rtl">دوره‌های آموزشی</small>
        </button>
        <button className="quick-action-card quick-action-vocabulary" onClick={() => openContent("vocabulary")}>
          <span className="quick-action-icon" aria-hidden="true">A</span><strong>Vocabulary</strong><small lang="fa" dir="rtl">واژگان</small>
        </button>
        <button className="quick-action-card quick-action-clinic" onClick={() => openContent("correction")}>
          <span className="quick-action-icon" aria-hidden="true">✓</span><strong>Error clinic</strong><small lang="fa" dir="rtl">رفع اشتباهات</small>
        </button>
        <button className="quick-action-card quick-action-lesson" onClick={() => openContent("lesson")}>
          <span className="quick-action-icon" aria-hidden="true">文</span><strong>A2 lesson</strong><small lang="fa" dir="rtl">درس سطح A2</small>
        </button>
      </nav>
      {!profile && <section className="dashboard-signin-card" aria-label="Save learning progress">
        <div><p className="eyebrow">YOUR PERSONAL LEARNING SPACE</p><h2>Keep your progress in one place.</h2><p className="card-persian-title" lang="fa" dir="rtl">پیشرفتت را یک‌جا دنبال کن</p><p>Sign in inside Telegram to save lesson results and see your learning history.</p></div>
        {telegram && !signedOut && <button className="primary-button" onClick={() => void signIn()} disabled={busy || authLoading}><span className="bilingual-button-label"><span>{authLoading || busy ? "Connecting…" : "Sign in"}</span><small lang="fa" dir="rtl">{authLoading || busy ? "در حال اتصال…" : "ورود به حساب"}</small></span></button>}
      </section>}
      {profile && <section id="learner-progress" className="progress-section" aria-label="Learning progress">
        <div className="progress-heading"><div><p className="eyebrow">YOUR ACTIVITY</p><h2>Progress overview</h2><p className="section-persian-title" lang="fa" dir="rtl">نمای کلی پیشرفت</p></div><span className="progress-caption">{progressLoading ? "Updating…" : `${progress.length} unique ${progress.length === 1 ? "lesson" : "lessons"}`}</span></div>
        <div className="progress-stats">
          <article className="progress-stat"><span>LESSONS</span><strong>{progress.reduce((sum, item) => sum + item.completed_count, 0)}</strong><small>completed attempts</small><small className="stat-fa" lang="fa" dir="rtl">تلاش‌های تکمیل‌شده</small></article>
          <article className="progress-stat"><span>BEST SCORES</span><strong>{progress.length ? Math.round(progress.reduce((sum, item) => sum + item.best_score, 0) / progress.length) : 0}<i>%</i></strong><small>average across lessons</small><small className="stat-fa" lang="fa" dir="rtl">میانگین نمره درس‌ها</small></article>
          <article className="progress-stat"><span>LESSON RECORDS</span><strong>{progress.length}</strong><small>unique lessons practiced</small><small className="stat-fa" lang="fa" dir="rtl">تعداد درس‌های تمرین‌شده</small></article>
        </div>
        {progress.length > 0 && <div className="recent-progress"><h3>Recently completed</h3>{progress.slice(0,3).map((item) => <div className="recent-row" key={item.lesson_id}><span>{item.lesson_title}</span><strong>{item.best_score}%</strong></div>)}</div>}
      </section>}
      {profile && <section id="learning-history" className="history-section" aria-label="Recent learning history">
        <div className="history-heading">
          <div><p className="eyebrow">YOUR LEARNING RECORD</p><h2>Recent attempts</h2></div>
          <span className="progress-caption">{historyLoading ? "Loading…" : `${history.length} attempts`}</span>
        </div>
        {historyLoading && history.length === 0 ? <div className="history-empty">Loading recent attempts…</div>
          : historyLoadFailed && history.length === 0 ? <div className="history-empty">History could not be loaded. <button className="text-button" onClick={() => void refreshHistory()}>Retry</button></div>
          : history.length > 0 ? <div className="history-list">{history.map((item) =>
          <article className="history-row" key={item.attemptId}>
            <div className="history-main">
              <h3>{item.lessonTitle}</h3>
              <p>{item.courseTitle} · {new Date(item.completedAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</p>
            </div>
            <div className="history-result">
              <strong>{item.score === null ? "—" : `${item.score}%`}</strong>
              <small>{item.correctAnswerCount}/{item.questionCount} correct</small>
            </div>
          </article>
        )}</div> : <div className="history-empty">No completed lessons yet. Finish a lesson to see your results here.</div>}
        {hasMoreHistory && <button className="text-button history-more" onClick={() => void loadMoreHistory()} disabled={historyLoadingMore}>
          {historyLoadingMore ? "Loading more…" : "Load more attempts"}
        </button>}
      </section>}
      <section className="library-launch">
        <div><p className="eyebrow">EXPLORE & PRACTISE</p><h2>Build stronger English foundations.</h2><p className="card-persian-title" lang="fa" dir="rtl">پایه‌های زبان انگلیسی‌ات را تقویت کن</p><p>Search 2,138 vocabulary records or work through 40 common learner-error examples.</p></div>
        <button className="primary-button bilingual-button" onClick={() => openContent("vocabulary")}><span className="bilingual-button-label"><span>Open learning library</span><small lang="fa" dir="rtl">باز کردن کتابخانه یادگیری</small></span> ↗</button>
      </section>
      <section id="course-catalog" className="content-section">
      <div className="section-heading"><div><p className="eyebrow">YOUR LEARNING SPACE</p><h2>{selectedCourse ? selectedCourse.title : "Choose your path"}</h2>{!selectedCourse && <p className="section-persian-title" lang="fa" dir="rtl">مسیر یادگیری‌ات را انتخاب کن</p>}</div>
        {selectedCourse && <button className="text-button" onClick={returnToCourses}>All courses ←</button>}
      </div>
      {loading ? <div className="loading"><span className="spinner" />Loading your learning space…</div> :
        selectedCourse ? <div className="lesson-list">{lessons.length ? lessons.map((lesson, index) =>
          <article className="lesson-card" key={lesson.id}>
            <div className="lesson-number">{String(index + 1).padStart(2, "0")}</div>
            <div className="lesson-info"><h3>{lesson.title}</h3><p>{lesson.description || "A focused practice session"}{lesson.level ? ` · ${lesson.level}` : ""}</p><small className="card-persian-title" lang="fa" dir="rtl">تمرین و یادگیری این درس</small></div>
            <button className="round-button bilingual-round-button" disabled={busy} onClick={() => void startLesson(lesson)} aria-label={`Start ${lesson.title} / شروع درس`}><span>↗</span><small lang="fa" dir="rtl">شروع</small></button>
          </article>
        ) : lessonsLoadFailed ? <div className="empty-state"><span>Lessons could not be loaded.</span><button className="text-button" onClick={() => selectedCourse && void openCourse(selectedCourse)}>Retry loading lessons</button></div> : <div className="empty-state">No published lessons are available in this course yet.</div>}</div>
        : <div className="course-grid">{courses.length ? courses.map((course, index) =>
          <button className={`course-card course-${index % 3}`} key={course.id} onClick={() => void selectCourse(course)}>
            <span className="course-index">COURSE {String(index + 1).padStart(2, "0")}</span>
            <span className="course-title">{course.title}</span>
            <span className="course-description">{course.description || `Build your ${course.target_language} skills step by step.`}</span>
            <span className="course-link"><span className="bilingual-button-label"><span>Explore course</span><small lang="fa" dir="rtl">مشاهده دوره</small></span><b>↗</b></span>
          </button>
        ) : coursesLoadFailed ? <div className="empty-state"><span>The course catalogue could not be loaded.</span><button className="text-button" onClick={() => void loadCourses()}>Retry loading courses</button></div> : <div className="empty-state">No published courses yet. Check back soon.</div>}</div>}
      </section>
    </>}

    {screen === "content" && <Suspense fallback={<div className="loading"><span className="spinner" />Loading learning library…</div>}>
      <LearningContentModule onBack={() => setScreen("home")} initialTab={contentTab} />
    </Suspense>}

    {screen === "lesson" && attempt && learningContent && !assessmentStarted && currentLearningStage && <section className="lesson-instruction" aria-labelledby="lesson-instruction-title">
      <div className="exercise-top"><button className="text-button" onClick={goHome}>← Exit lesson</button><span>{selectedLesson?.title}</span></div>
      <p className="eyebrow">LEARN BEFORE YOU PRACTISE</p>
      <h2 id="lesson-instruction-title">{selectedLesson?.title}</h2>
      <div className="lesson-objective">
        <strong>Learning objective</strong>
        <p>{learningContent.objective}</p>
      </div>
      <section className="lesson-target-language" aria-label="Useful clarification phrases">
        <h3>Useful phrases</h3>
        <div className="lesson-target-language-list">
          {learningContent.targetLanguage.map((item) => <article key={item.phrase}>
            <strong>{item.phrase}</strong>
            <p>{item.function}</p>
            <small>{item.example}</small>
          </article>)}
        </div>
      </section>
      <div className="lesson-stage-progress" role="status">
        <span>STEP {learningStageIndex + 1} OF {learningContent.stages.length}</span>
        <span>{Math.round(((learningStageIndex + 1) / learningContent.stages.length) * 100)}% complete</span>
      </div>
      <div className="progress-track" role="progressbar" aria-label="Instructional lesson progress" aria-valuemin={0} aria-valuemax={learningContent.stages.length} aria-valuenow={learningStageIndex + 1}>
        <span style={{ width: `${((learningStageIndex + 1) / learningContent.stages.length) * 100}%` }} />
      </div>
      <article className="lesson-stage-card">
        <p className="eyebrow">{currentLearningStage.type.replaceAll("_", " ").toUpperCase()}</p>
        <h3>{currentLearningStage.title}</h3>
        <p>{currentLearningStage.instructions}</p>
        {currentLearningStage.example && <blockquote className="lesson-stage-example">{currentLearningStage.example}</blockquote>}
        <div className="lesson-stage-action"><strong>Your activity</strong><p>{currentLearningStage.learnerAction}</p></div>
        {(currentLearningStage.type === "guided_practice" || currentLearningStage.type === "independent_practice") && <div className="lesson-practice-input">
          <label htmlFor="lesson-practice-response">Write your response (unscored)</label>
          <textarea
            id="lesson-practice-response"
            value={practiceDrafts[currentLearningStage.id] ?? ""}
            onChange={(event) => setPracticeDrafts((drafts) => ({ ...drafts, [currentLearningStage.id]: event.target.value }))}
            maxLength={1000}
            rows={3}
            placeholder="Write a polite clarification question..."
            aria-describedby="lesson-practice-privacy"
          />
          <p id="lesson-practice-privacy">This practice stays in this screen only. It is not sent to the server, scored, or used as performance evidence.</p>
        </div>}
        <div className="lesson-stage-evidence"><strong>Self-check</strong><p>{currentLearningStage.expectedEvidence}</p></div>
      </article>
      <section className="lesson-success-criteria" aria-label="Lesson success criteria">
        <h3>What you are practising</h3>
        <ul>{learningContent.successCriteria.map((criterion) => <li key={criterion.id}>{criterion.description}</li>)}</ul>
      </section>
      <div className="exercise-actions">
        {learningStageIndex > 0 && <button className="secondary-button" onClick={() => setLearningStageIndex((index) => Math.max(0, index - 1))}>Previous step</button>}
        {learningStageIndex < learningContent.stages.length - 1
          ? <button className="primary-button" onClick={() => setLearningStageIndex((index) => Math.min(learningContent.stages.length - 1, index + 1))}>Next step →</button>
          : <button className="primary-button" onClick={() => setAssessmentStarted(true)}>Start assessment →</button>}
      </div>
      <p className="lesson-unscored-note">Guided and independent practice are not submitted or scored. Only the published assessment is scored by the server.</p>
    </section>}

    {screen === "lesson" && attempt && currentQuestion && (!learningContent || assessmentStarted) && <section className="exercise">
      <div className="exercise-top"><button className="text-button" onClick={goHome}>← Exit lesson</button><span>{selectedLesson?.title}</span></div>
      <div className="progress-track" role="progressbar" aria-label="Lesson progress" aria-valuemin={0} aria-valuemax={attempt.questions.length} aria-valuenow={completed}><span style={{ width: `${Math.min(100, completed / Math.max(1, attempt.questions.length) * 100)}%` }} /></div>
      <p className="eyebrow">QUESTION {String(questionIndex + 1).padStart(2, "0")} / {String(attempt.questions.length).padStart(2, "0")}</p>
      <h2>{currentQuestion.prompt}</h2>
      <div className="answer-list">{currentQuestion.options.map((option) =>
        <button key={option.id} className={`answer-option ${answer === option.id ? "selected" : ""} ${currentQuestion.submittedAnswer === option.id ? "submitted" : ""}`}
          aria-pressed={answer === option.id} disabled={currentQuestion.submittedAnswer !== null || busy} onClick={() => setAnswer(option.id)}>
          <span className="option-marker">{String.fromCharCode(65 + currentQuestion.options.indexOf(option))}</span>{option.text}
          {currentQuestion.submittedAnswer === option.id && <span className="answer-check">✓</span>}
        </button>)}</div>
      <div className="exercise-actions">
        {currentQuestion.submittedAnswer === null ? <button className="primary-button" disabled={!answer || busy} onClick={() => void submitAnswer()}>{busy ? "Checking…" : "Check answer"}</button>
          : questionIndex < attempt.questions.length - 1
            ? <button className="primary-button" onClick={() => { setQuestionIndex((i) => i + 1); setAnswer(null); setNotice(""); }}>Continue →</button>
            : <button className="primary-button" disabled={busy} onClick={() => void finishAttempt()}>{busy ? "Finishing…" : "Complete lesson"}</button>}
      </div>
    </section>}

    {screen === "result" && <section className="result-panel">
      <p className="eyebrow">LESSON COMPLETE</p>
      <div className="result-score">{score ?? 0}<span>%</span></div>
      <h2>Progress comes from practice.</h2>
      <p>Your result has been saved to your learning record.</p>
      {attempt?.outcomeEvidence?.length ? <section className="outcome-evidence" aria-labelledby="outcome-evidence-title">
        <p className="eyebrow">OBSERVED LEARNING EVIDENCE</p>
        <h3 id="outcome-evidence-title">What this task showed</h3>
        <p className="outcome-evidence-note">These are item-level observations from this written-dialogue task, not a proficiency, retention, transfer, or mastery rating.</p>
        <div className="outcome-evidence-list">
          {attempt.outcomeEvidence.map((item, index) => <article className="outcome-evidence-row" key={`${item.questionVersionId}:${item.criterionId}:${index}`}>
            <span className="outcome-evidence-criterion">{item.criterionId.replaceAll("-", " ")}</span>
            <strong className={item.isCorrect ? "evidence-met" : "evidence-not-met"}>{item.isCorrect ? "Correct response" : "Incorrect response"}</strong>
            {item.supportedClaim && <small>{item.supportedClaim}</small>}
          </article>)}
        </div>
        <p className="outcome-evidence-limits"><strong>Not established by this task:</strong> {attempt.outcomeEvidence[0].excludedClaims.join(", ")}.</p>
      </section> : null}
      <button className="primary-button" onClick={goHome}>Back to courses</button>
    </section>}

    <footer className="footer"><span>ENGLISH CODE</span><span>Learn with intention.</span></footer>
    {screen === "home" && <nav className="bottom-nav" aria-label="Main navigation">
      <button className="bottom-nav-item active" onClick={() => scrollToSection("home-top")} aria-label="Home"><span aria-hidden="true">⌂</span><small>Home</small><small className="nav-fa" lang="fa" dir="rtl">خانه</small></button>
      <button className="bottom-nav-item" onClick={() => scrollToSection("course-catalog")} aria-label="Courses"><span aria-hidden="true">▤</span><small>Courses</small><small className="nav-fa" lang="fa" dir="rtl">دوره‌ها</small></button>
      <button className="bottom-nav-item" onClick={() => openContent("vocabulary")} aria-label="Library"><span aria-hidden="true">▧</span><small>Library</small><small className="nav-fa" lang="fa" dir="rtl">کتابخانه</small></button>
      <button className="bottom-nav-item" onClick={() => profile ? scrollToSection("learner-progress") : telegram ? void signIn() : scrollToSection("course-catalog")} aria-label="Progress"><span aria-hidden="true">◷</span><small>Progress</small><small className="nav-fa" lang="fa" dir="rtl">پیشرفت</small></button>
    </nav>}
  </main>;
}

export default App;
