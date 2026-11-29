# EnglishCodeApp

پلتفرم آموزش زبان انگلیسی با محوریت Telegram Bot و Telegram Mini App؛ با مسیر توسعهٔ تدریجی به وب‌اپلیکیشن و اپلیکیشن موبایل.

> **وضعیت مخزن (۲۹ نوامبر ۲۰۲۶):** شاخهٔ محلی `main` بر پایهٔ commit `86838c9bf033950254eb85f5789108f157f7b9e2` است؛ working tree شامل تغییرات محلیِ هنوز commit‌نشده برای Outcome/Evidence، migrationهای `0017` و `0018` و vertical slice آموزش A2 Requesting Clarification است. این تغییرات تا زمان ثبت commit بخشی از remote `main` محسوب نمی‌شوند. Backend مبتنی بر Workers/Hono، Telegram HMAC/session، grading سمت سرور، progress و RBAC در baseline وجود دارند. در working tree فعلی، گردش versioned outcome/mapping/review/publication و evidence مشتق‌شده از پاسخ سرور اضافه شده است. A2 Requesting Clarification دارای محتوای آموزشی نسخه‌بندی‌شده و assessment چهارگزینه‌ای است؛ evidence فقط انتخاب پاسخ در متن کوتاه را پوشش می‌دهد و ادعای speaking، transfer، retention، mastery یا سطح CEFR نمی‌کند. زنجیرهٔ migrationهای working tree از `0001` تا `0018` است و Local D1 integration و frontend/backend checks با موفقیت اجرا شده‌اند. هیچ Production deployment یا remote migration انجام نشده است.

## هدف محصول

ساخت یک پلتفرم جهانی و قابل توسعه برای آموزش انگلیسی که از تلگرام شروع می‌شود و در ادامه بتواند وب‌سایت و اپلیکیشن مستقل داشته باشد. دامنهٔ اولیه شامل مسیر یادگیری، درس و تمرین، واژگان، گرامر، ارزیابی، ثبت پاسخ و پایش پیشرفت است. قابلیت‌های هوش مصنوعی در فاز نخست محدود و کنترل‌شده خواهند بود.

## تصمیم‌های معماری فعلی

| حوزه | تصمیم پایه | وضعیت |
|---|---|---|
| پلتفرم آغازین | Telegram Bot + Telegram Mini App | مصوب در دامنهٔ محصول |
| مسیر توسعه | وب و موبایل در آینده، بدون وابستگی معماری به تلگرام | اصل طراحی |
| Runtime و میزبانی | Cloudflare Workers + Workers Static Assets | انتخاب معماری |
| زبان اصلی | TypeScript | انتخاب معماری |
| فرانت‌اند | React + Vite | انتخاب معماری؛ نیازمند نمونه‌سازی و آزمون |
| API | Hono روی Cloudflare Workers | انتخاب پیشنهادی؛ سازگاری باید در نمونهٔ اجرایی تأیید شود |
| دیتابیس عملیاتی | Cloudflare D1 (SQLite) | migrationهای forward-only تا 0018 و seedهای A2 ثبت شده‌اند؛ Local D1 integration و مسیر migrate/seed محلی آزموده شده‌اند؛ remote D1/Production اجرا نشده است |
| لایهٔ دسترسی داده | SQL و Repository؛ Drizzle فقط پس از آزمون سازگاری مهاجرت‌ها | تصمیم مشروط |
| فایل و صوت | Cloudflare R2 | برای فایل‌ها؛ نه ذخیرهٔ باینری در D1 |
| پردازش پس‌زمینه | Cloudflare Queues | فقط برای کارهای واقعاً غیرهم‌زمان |
| هوش مصنوعی | Adapter مستقل؛ ارزیابی Workers AI پیش از اتصال | انتخاب مشروط |
| معماری نرم‌افزار | Modular Monolith | تصمیم پایه |
| سیاست هزینه | Free-first؛ هیچ ارتقای پولی بدون تأیید صریح مالک پروژه | مصوب |

این جدول **معماری هدف اولیه** را ثبت می‌کند، نه ادعای پیاده‌سازی یا آزمون موفق. نسخه‌ها، APIها، محدودیت‌ها و سازگاری ابزارها هنگام ساخت نمونهٔ اجرایی باید با مستندات جاری و آزمون واقعی بررسی شوند.

## ساختار مخزن

~~~text
EnglishCodeApp/
├── apps/
│   ├── frontend/                 # React + Vite؛ رابط Mini App
│   │   └── src/
│   │       ├── app/              # راه‌اندازی برنامه، router و providers
│   │       ├── pages/            # صفحات سطح برنامه
│   │       ├── features/         # قابلیت‌های یادگیری و حساب کاربر
│   │       ├── components/       # اجزای رابط کاربری
│   │       ├── services/         # ارتباط با API و Telegram WebApp
│   │       ├── hooks/
│   │       ├── styles/
│   │       └── assets/
│   └── backend/                  # یک Cloudflare Worker در قالب Modular Monolith
│       └── src/
│           ├── index.ts          # ورودی Worker و handlerهای fetch/queue
│           ├── app.ts            # ساخت برنامه و ثبت middleware/routes
│           ├── routes/           # مرزهای HTTP و نسخه‌بندی API
│           ├── modules/          # ماژول‌های مستقل دامنه
│           ├── middleware/       # احراز هویت، محدودسازی نرخ و خطا
│           ├── platform/         # اتصال به D1، R2، Queues و AI
│           └── shared/           # ابزارهای داخلی بک‌اند
├── database/
│   ├── schema/                   # طرح منطقی جداول و قراردادهای داده
│   ├── migrations/               # SQL migrationهای نسخه‌بندی‌شده
│   ├── seeds/                    # دادهٔ پایهٔ قابل تکرار
│   └── fixtures/                 # دادهٔ آزمایشی غیرواقعی
├── packages/
│   ├── contracts/                # قراردادهای API و DTOها
│   ├── validation/               # schemaهای اعتبارسنجی مشترک
│   ├── learning-core/            # منطق مستقل از پلتفرم یادگیری
│   ├── ai-adapters/              # رابط و adapter ارائه‌دهندگان AI
│   └── telegram-core/            # منطق قابل استفادهٔ مجدد تلگرام
├── docs/
│   ├── architecture/
│   ├── decisions/
│   ├── security/
│   └── operations/
├── tests/
│   ├── unit/
│   ├── integration/
│   ├── e2e/
│   ├── security/
│   └── load/
├── .editorconfig
├── .gitignore
├── SECURITY.md
└── README.md
~~~

فایل‌های README داخل پوشه‌ها مرز و مسئولیت هر بخش را ثبت می‌کنند. در کنار آن‌ها، بخشی از کد اجرایی بک‌اند نیز اکنون روی `main` وجود دارد؛ وضعیت هر قابلیت در README همان بخش و اسناد backend مشخص شده است.

## جداسازی مسئولیت‌ها

### فرانت‌اند

- فقط رابط کاربری، state نمایشی، اعتبارسنجی اولیه و ارتباط با API را مدیریت می‌کند.
- مرجع نهایی مجوزها، امتیازها، پاسخ‌ها و پیشرفت یادگیری نیست.
- به D1، R2 یا secretهای Cloudflare دسترسی مستقیم ندارد.
- اطلاعات احراز هویت تلگرام را از Telegram.WebApp.initData می‌گیرد و برای اعتبارسنجی به بک‌اند می‌فرستد؛ initDataUnsafe قابل اعتماد نیست.

### بک‌اند

- مالک قوانین کسب‌وکار، احراز هویت، مجوزها، ارزیابی، ثبت پاسخ و محاسبهٔ پیشرفت است.
- در شروع یک Worker ماژولار دارد؛ مسیرهای HTTP، webhook تلگرام و مصرف پیام Queue در مرزهای جدا قرار می‌گیرند.
- ماژول‌ها از طریق قرارداد و interface با هم ارتباط می‌گیرند؛ دسترسی مستقیم و پراکنده به bindingها ممنوع است.
- جدا کردن API، webhook یا queue consumer به Worker مستقل فقط پس از اندازه‌گیری بار، نیاز امنیتی یا نیاز استقرار انجام می‌شود.

### دیتابیس

- D1 منبع اصلی داده‌های تراکنشی اولیه است.
- تعریف تغییرات ساختار دیتابیس فقط از طریق migrationهای SQL نسخه‌بندی‌شده انجام می‌شود.
- فایل صوتی، تصویر و محتوای حجیم در R2 نگهداری می‌شوند؛ D1 فقط metadata و کلید شیء را نگه می‌دارد.
- صف، cache و مدل هوش مصنوعی منبع حقیقت دادهٔ کاربر نیستند.

## نمای جریان اصلی

1. کاربر Mini App را در تلگرام باز می‌کند.
2. فرانت‌اند initData خام را به endpoint ورود می‌فرستد.
3. بک‌اند امضای Telegram و تازگی auth_date را بررسی می‌کند.
4. بک‌اند هویت داخلی و session را ایجاد یا بازیابی می‌کند.
5. درخواست یادگیری از API عبور می‌کند؛ مجوز، منطق دامنه و اعتبار داده در سرور بررسی می‌شوند.
6. دادهٔ تراکنشی در D1 ثبت می‌شود.
7. کار زمان‌بر، در صورت نیاز، با الگوی ثبت پایدار job و پیام Queue پردازش می‌شود.
8. فایل‌ها در R2 و metadata آن‌ها در D1 قرار می‌گیرند.

## سیاست هزینه: Free-first

- شروع فقط با امکانات و سهمیه‌های رایگان Cloudflare.
- هیچ پلن پولی، سرویس پولی، افزایش مصرف پولی یا ارتقای حساب بدون تأیید صریح مالک پروژه فعال نمی‌شود.
- با نزدیک شدن به سقف رایگان، قابلیت‌های غیرضروری محدود می‌شوند؛ هزینه به‌صورت خودکار ایجاد نمی‌شود.
- ثبت پاسخ و عملیات تأییدشده باید در برابر اختلال قابل بازیابی باشند.
- آستانه‌های پایش پیشنهادی مصرف: ۵۰٪، ۷۵٪ و ۹۰٪ از سهمیهٔ هر سرویس.
- مقدار سهمیه‌ها ثابت فرض نمی‌شود؛ پیش از هر فاز از مستندات رسمی و داشبورد حساب بررسی می‌شود.

جزئیات در [سیاست Free-first](docs/operations/free-tier-policy.md) و [تصمیم معماری](docs/decisions/ADR-0001-cloudflare-free-first.md) ثبت شده است.

## محدودیت مهم مقیاس‌پذیری

هدف بلندمدت جهانی، معماری را ملزم به جداسازی لایه‌ها و جلوگیری از وابستگی به یک ارائه‌دهندهٔ هویت یا کانال ورود می‌کند؛ اما این اسکلت، ظرفیت یک میلیون کاربر فعال روزانه را اثبات نمی‌کند. D1 در هر دیتابیس پردازش query تک‌ریسمانی دارد و پلن رایگان Workers/D1 سقف‌های مشخصی دارد. رشد واقعی باید با load test، سنجش query latency و طرح partitioning/read scaling بررسی شود.

## ترتیب اجرای باقی‌مانده

1. اجرای typecheck، Vitest، SQLite و Wrangler Local D1 روی commit دقیق main و ثبت نتیجهٔ قابل تکرار.
2. تکمیل تست‌های cross-user، role revocation، concurrency و idempotency؛ بررسی مسیرهای شکست تراکنش.
3. تکمیل owner-operated bootstrap/grant/revoke و مستندات export/delete و backup/restore.
4. افزودن integration test برای چرخهٔ author → reviewer → admin publisher و صفحه‌بندی صف بازبینی.
5. طراحی D1-compatible برای بازسازی projection پیشرفت؛ اسکریپت موجود در `database/maintenance` فقط SQLite-compatible است.
6. تکمیل پایش، load test، recovery drill و ارزیابی quota پیش از هر beta.
7. بررسی staging فقط پس از جداسازی منابع و تأیید مالک؛ Production نیازمند approval صریح و مستقل است.

قابلیت‌های PRهای باز تا زمان ادغام و اعتبارسنجی روی commit نهایی، بخشی از main محسوب نمی‌شوند.

## وضعیت قابلیت‌ها

- [x] سیاست Free-first و معماری Modular Monolith
- [x] Worker/Hono و API نسخه‌بندی‌شده
- [x] اعتبارسنجی Telegram initData در سمت سرور و session token hash
- [x] attempt، پاسخ، grading سمت سرور، snapshot و progress
- [x] RBAC و گردش author/reviewer/admin publication
- [x] migrationهای working tree از `0001` تا `0018` (0017 Outcome/Evidence و 0018 versioned lesson learning content)
- [x] Outcome/Mapping draft-review-publish، exact-version attempt snapshots و server-derived item evidence
- [x] A2 Requesting Clarification v2: شش مرحلهٔ آموزشی، functional phrases، MCQ assessment و inference-bounded feedback
- [x] A1 foundation: ۹ واحد، ۴۵ درس و ۱۸۰ MCQ؛ recognition-focused
- [x] D1-compatible progress projection rebuild در Local D1 integration
- [ ] Owner-operated admin bootstrap/grant/revoke و export/delete
- [ ] تکمیل cross-user، role-revocation و concurrency test matrix
- [ ] Backup/restore drill، observability و load baseline
- [x] اعتبارسنجی end-to-end author/review/publish محتوا و Outcome در Local D1
- [ ] آمادگی انتشار عملیاتی؛ هیچ ادعای Production readiness وجود ندارد

## اسناد

- [Learning Science Foundation](docs/product/LEARNING-SCIENCE-FOUNDATION.md)
- [Learning Science Evidence Register](docs/product/LEARNING-SCIENCE-EVIDENCE-REGISTER.md)
- [Outcome Taxonomy and Contract Design](docs/product/OUTCOME-TAXONOMY.md)
- [Backend Learning Capability Audit](docs/backend/LEARNING-CAPABILITY-AUDIT.md)
- [نمای معماری](docs/architecture/overview.md)
- [ADR-0001: Cloudflare-native و Free-first](docs/decisions/ADR-0001-cloudflare-free-first.md)
- [سیاست سهمیه و هزینه](docs/operations/free-tier-policy.md)
- [گزارش امنیت](SECURITY.md)
- [Backend architecture](docs/backend/ARCHITECTURE.md)
- [Backend API contract](docs/backend/API.md)
- [Backend data model](docs/backend/DATA-MODEL.md)
- [Backend security baseline](docs/backend/SECURITY.md)
- [Backend operations](docs/backend/OPERATIONS.md)


## راهبرد نهایی محصول و نقشهٔ راه یادگیری

**وضعیت راهبرد:** مصوب برای هدایت طراحی و MVP؛ اجرای هر قابلیت همچنان تابع تست و معیار پذیرش است. سند تفصیلی: [Integrated Learning Intelligence strategy](docs/product/PRODUCT-STRATEGY-INTEGRATED-LEARNING-INTELLIGENCE.md) و [ADR-0004](docs/decisions/ADR-0004-integrated-learning-intelligence.md).

### هویت محصول

**EnglishCodeApp = Outcome-Centered, Evidence-Based, Adaptive Learning Platform**

- جایگاه رقابتی: **Integrated Learning Intelligence**.
- تمایز اصلی: **Evidence-Based Adaptive Learning**.
- وعده محصول: نشان‌دادن عملکرد مشاهده‌شده در یک وظیفه و زمینهٔ مشخص، بیان محدودیت شواهد و توضیح دلیل فعالیت بعدی.
- چرخهٔ یادگیری: `Outcome → Activity → Observation → Evidence → Decision → Next Activity`.

### تصمیم‌های محصول

- دامنهٔ بلندمدت CEFR: A1 تا C2؛ این دامنه به معنی پوشش کامل فعلی نیست.
- زبان: انگلیسی زبان هدف؛ فارسی پشتیبانی اختیاری و زمینه‌مند.
- تجربهٔ کاربر: Learn / Practice / Apply؛ این سه مرحله، ناوبری تجربه‌اند و الگوی اجباری همهٔ فعالیت‌ها نیستند.
- ساختار درس: flexible و Outcome-first.
- رسانهٔ هدف: متن، صوت و تصویر؛ فعال‌سازی هر رسانه تابع آمادگی فنی، هزینه، دسترس‌پذیری و حریم خصوصی است.
- اولین vertical slice: A2 — Requesting Clarification.
- سه pilot context: A1 معرفی خود و اطلاعات شخصی؛ A2 درخواست اطلاعات و رفع سوءتفاهم؛ B1 بیان نظر، پشتیبانی از آن و پاسخ به دیدگاه مخالف.

### مبانی طراحی و سنجش

- اصول طراحی شامل retrieval practice، spaced practice، interleaving، cognitive-load management، worked examples، fading guidance، بازخورد formative، autonomy/competence/relatedness و تعامل معنادار است.
- Observation، hypothesis و intervention از هم جدا می‌مانند: `observation → hypothesis → reversible intervention → measured outcome`.
- Performance، retention، transfer و mastery مترادف نیستند.
- MVP ادعای mastery یا CEFR certification ندارد. خودارزیابی به‌تنهایی evidence of mastery نیست.
- پاسخ آزاد Writing/Speaking تا ایجاد evaluator workflow مجاز، rubric نسخه‌دار، provenance، کنترل دسترسی و retention/deletion policy صرفاً formative و unscored است.

### North Star

**Evidence-Qualified Outcome Demonstration Rate (EQODR)**:

`qualifying learner–outcome pairs / eligible assigned learner–outcome pairs`

مجموعهٔ Outcomeهای واجد شرایط و denominator پیش از cohort تثبیت می‌شوند. qualifying demonstration فقط برآورده‌شدن معیار از پیش تعریف‌شده در task/context مشخص است، نه mastery عمومی. insufficient evidence، missing follow-up و reassessment جداگانه گزارش می‌شوند. Completion، login، raw score و self-assessment به‌تنهایی EQODR را افزایش نمی‌دهند. تا پیش از baseline، instrument، cohort و analysis plan، threshold عددی اثربخشی تعیین نمی‌شود.

### نقشهٔ راه اجرایی

1. **Learning Science Foundation و Evidence Register:** ثبت منابع، کیفیت شواهد، محدودیت‌ها، کاربرد طراحی؛ تثبیت Outcome Taxonomy برای Reception، Production، Interaction و Mediation؛ تعریف success criteria قابل مشاهده.
2. **ممیزی baseline و قراردادها:** بررسی endpointهای واقعی authoring/review/publication/attempt/grading، انواع پاسخ backend-supported، schema و migrationها و invariants مالکیت/idempotency؛ طراحی typed contracts بدون migration مگر با gap اثبات‌شده.
3. **A2 vertical slice:** task پایه، delayed recall و transfer با مسیر objective موجود backend؛ transfer با context تازه و دشواری هم‌تراز؛ evidence دارای outcome/content/activity version، attempt، timestamp، provenance و limitations؛ تصمیم next-step نسخه‌دار، explainable و reversible. ادعا فقط درباره recognition/selection در همان task.
4. **سه pilot و governance:** توسعهٔ A1 و B1 پس از الگوی A2؛ چرخهٔ author → pedagogical/language review → validation → admin publication؛ نسخه‌های منتشرشده immutable.
5. **ارزیابی productive/interactive مشروط:** ابتدا evaluator workflow مجاز، rubric نسخه‌دار، provenance، access control و retention/deletion؛ سپس evidence برای writing/speaking/interaction.
6. **سنجش cohort و adaptive learning:** baseline و analysis plan پیش از threshold؛ گزارش EQODR همراه evidence coverage، delayed recall، transfer، insufficient evidence و missing follow-up؛ گسترش فقط بر اساس شواهد معتبر.
7. **گسترش تجربه و کانال‌ها:** توسعهٔ تدریجی متن/صوت/تصویر، فعالیت‌های بیشتر، وب و موبایل مستقل با reuse کردن learning core و API؛ افزودن زیرساخت جدید فقط با نیاز اثبات‌شده و بررسی هزینه/سهمیه.

### قیود فنی و عملیاتی

- حفظ Modular Monolith و stack موجود؛ backend مرجع identity، authorization، publication، answer keys، grading، attempts و progress است.
- فقط activity typeهایی وارد MVP می‌شوند که مسیر end-to-end آن‌ها واقعاً توسط backend پشتیبانی و آزموده شده باشد؛ وجود validator در learning-core به‌تنهایی کافی نیست.
- Telegram initData در سرور با HMAC-SHA-256، freshness و replay protection اعتبارسنجی می‌شود؛ initDataUnsafe قابل اعتماد نیست.
- migrationها forward-only هستند؛ migration اعمال‌شده rewrite نمی‌شود. D1 تغییر نکند مگر gap اثبات و Local D1 tests اضافه شود.
- Free-first: سرویس پولی، ارتقای پلن، افزایش سهمیه یا fallback هزینه‌زا بدون تأیید صریح مالک ممنوع است.
- شکست D1 باید attempt/evidence/progress write را fail-closed کند؛ موفقیت کاذب ممنوع و retry باید idempotent باشد.
- Production deploy، remote migration، تغییر production data/config و secret mutation نیازمند approval مستقل و مشخص‌اند.

**اولویت بلافاصله بعدی:** تکمیل Learning Science Foundation و Evidence Register، سپس Outcome Taxonomy و ممیزی دقیق backend، و بعد اجرای A2 vertical slice. این roadmap برنامهٔ اجراست؛ هیچ موردی تا زمان تغییر کد، تست و پذیرش مستند، پیاده‌سازی‌شده محسوب نمی‌شود.
- [Outcome backend integration design (proposed)](docs/backend/OUTCOME-INTEGRATION-DESIGN.md)
