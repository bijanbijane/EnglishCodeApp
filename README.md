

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
