# استراتژی محصول: Integrated Learning Intelligence

- **وضعیت:** راهبرد محصول مصوب برای هدایت طراحی و MVP
- **تاریخ:** ۲۹ نوامبر ۲۰۲۶
- **دامنه:** EnglishCodeApp
- **مخزن:** `bijanbijane/EnglishCodeApp`
- **محدودیت هزینه:** Free-first؛ هیچ سرویس پولی، ارتقای پلن یا مصرف هزینه‌زا بدون تأیید صریح مالک فعال نمی‌شود.
- **ماهیت سند:** تصمیم محصول و برنامه اجرا؛ ادعاهای اثربخشی تا زمان آزمایش محصول فرضیه‌اند، نه واقعیت اثبات‌شده.

## 1. هویت رقابتی

### نام جایگاه

**Integrated Learning Intelligence**

### تعریف

EnglishCodeApp یک سیستم یکپارچه و شواهد‌محور برای توسعه توانایی واقعی استفاده از زبان انگلیسی است. سیستم، هدف‌های یادگیری را به فعالیت‌های مناسب متصل می‌کند، شواهد عملکرد را ثبت می‌کند، محدودیت شواهد را آشکار می‌سازد و بر اساس آن‌ها قدم آموزشی بعدی را پیشنهاد می‌دهد.

### مزیت محوری

**Evidence-Based Adaptive Learning** — انتخاب قدم بعدی بر اساس شواهد معتبر و مرتبط با Outcome، نه صرفاً تکمیل درس، تعداد روزهای متوالی یا یک نمره کلی.

### قابلیت‌های مکمل

1. **Real-World Communication:** وظایف معنادار در بافت‌های زندگی، تحصیل، کار و تعامل اجتماعی.
2. **Psychology-Informed Learning:** استفاده محتاطانه و قابل سنجش از retrieval practice، spacing، cognitive-load management، بازخورد مشخص، اختیار و تعامل اجتماعی.
3. **Bilingual Cognitive Support:** پشتیبانی فارسیِ اختیاری و تدریجی برای فهم، noticing و رفع سوءبرداشت؛ انگلیسی زبان هدف باقی می‌ماند.

این‌ها چهار محصول یا چهار موتور مستقل نیستند. همه در یک چرخه قرار می‌گیرند:

`Outcome → Activity → Observation → Evidence → Decision → Next Activity`

### وعده محصول به زبان کاربر

«بدان در چه نوع وظیفه‌ای چه عملکردی نشان داده‌ای، شواهد ما چه محدودیتی دارند و چرا این فعالیت قدم بعدی توست.»

این وعده درباره عملکرد مشاهده‌شده در زمینه مشخص است؛ نه ادعای سنجش قطعی توانایی کلی یا گواهی سطح CEFR.

### ضدجایگاه‌یابی

ما در MVP با این ادعاها رقابت نمی‌کنیم:
- بیشترین تعداد درس یا واژه؛
- بهترین بازی‌سازی یا بیشترین engagement؛
- ارزیابی کاملاً خودکار مکالمه با هوش مصنوعی؛
- مدرک رسمی یا CEFR certification؛
- تشخیص قطعی mastery از یک آزمون یا یک نمره؛
- شخصی‌سازی بر پایه شخصیت، تیپ یادگیری یا پروفایل روان‌شناختی اثبات‌نشده.

## 2. مخاطب و مسئله اولیه بازار

### مخاطب اولیه

فارسی‌زبانانی که انگلیسی را برای استفاده واقعی در زندگی، کار، تحصیل و ارتباطات بین‌المللی می‌خواهند و از آموزش پراکنده یا سنجش سطحی پیشرفت ناراضی‌اند.

### مسئله‌ای که حل می‌کنیم

زبان‌آموز معمولاً می‌بیند چند درس را تمام کرده یا چند پاسخ درست داده است؛ اما نمی‌داند:
- کدام توانایی ارتباطی را واقعاً نشان داده است؛
- آیا آن توانایی پس از فاصله زمانی باقی مانده است؛
- آیا می‌تواند آن را در یک موقعیت تازه به کار ببرد؛
- چرا باید یک تمرین را قبل از تمرین دیگر انجام دهد.

### فرضیه ارزش

اگر محصول پیشرفت را به شکل توانایی‌های قابل مشاهده و شواهد محدودشده نمایش دهد و قدم بعدی را با دلیل پیشنهاد کند، زبان‌آموز بهتر می‌تواند مسیر خود را درک و پیگیری کند. این فرضیه باید با آزمایش usability، یادگیری و retention بررسی شود.

## 3. اصول غیرقابل مذاکره محصول

1. **Outcome-first:** هر درس/فعالیت به یک یا چند Outcome مشخص و قابل مشاهده متصل باشد.
2. **Evidence before inference:** مشاهده خام، تفسیر و تصمیم آموزشی از هم جدا باشند.
3. **No false mastery:** عملکرد لحظه‌ای، retention، transfer و mastery مترادف نیستند.
4. **Uncertainty is visible:** نبود شواهد کافی با «ضعف» اشتباه نشود.
5. **Backend authority:** پاسخ معتبر، grading، ownership، publication و progress سمت سرور تعیین شوند.
6. **Published immutability:** محتوای منتشرشده و snapshot تلاش‌ها تغییرناپذیر باقی بمانند.
7. **Bilingual by design, not by duplication:** متن محلی‌سازی‌شده در یک محتوای canonical نگهداری شود؛ فارسی کمک اختیاری است، نه ترجمه اجباری همه ورودی‌ها.
8. **No psychological profiling:** از برچسب‌زدن شخصیت، هوش، سبک یادگیری یا وضعیت روانی کاربران اجتناب شود.
9. **No manipulative retention:** streak اضطراب‌زا، شرمسارسازی عمومی و dark patterns ابزار رشد نیستند.
10. **Free-first and graceful degradation:** توقف AI یا رسیدن به quota نباید داده معتبر یادگیری را از بین ببرد یا مسیر اصلی یادگیری را به سرویس پولی منتقل کند.
11. **Accessibility and mobile-first:** RTL/LTR، صفحه‌خوان، کنتراست، اندازه لمس و وضعیت شبکه ضعیف در طراحی لحاظ شوند.
12. **Evidence register:** ادعاهای علمی، منبع، کیفیت شواهد، محدودیت، تصمیم محصول و معیار ارزیابی ثبت شوند.

## 4. مدل یادگیری محصول

### 4.1 ساختار مفهومی

- Program
- CEFR level
- Course
- Module
- Unit
- Lesson
- Activity

این سلسله‌مراتب سازمان‌دهی محتواست؛ نه فرض اینکه مسیر رشد هر زبان‌آموز یک درخت ثابت است. Outcomeها و پیش‌نیازها باید در صورت نیاز به شکل گراف مدل شوند.

### 4.2 حوزه‌های توانایی

- Reception: Reading, Listening
- Production: Writing, Speaking
- Interaction: گفت‌وگو، همکاری و مذاکره معنا
- Mediation: توضیح، بازگویی و انتقال معنا

Vocabulary، Grammar، Pronunciation، Pragmatics، Discourse و Culture حوزه‌های دانش و توانایی cross-cutting هستند؛ جایگزین چهار حوزه بالا نیستند.

### 4.3 سه مرحله تجربه کاربر

- **Learn:** Context، Input، Noticing
- **Practice:** Guided Practice، Feedback، Spaced Recall
- **Apply:** Production، Interaction، Mediation و Assessment

این سه مرحله navigation و الگوی تجربه‌اند، نه قاعده اجباری برای ترتیب تمام فعالیت‌ها. چرخه هشت‌مرحله‌ای موجود در learning-core حفظ می‌شود و فعالیت‌ها می‌توانند در صورت نیاز تکرار یا جابه‌جا شوند.

### 4.4 چهار وضعیت که باید جدا بمانند

- **Performance:** عملکرد در یک تلاش مشخص.
- **Retention:** یادآوری/اجرا پس از فاصله زمانی.
- **Transfer:** استفاده از توانایی در موقعیت یا محرک جدید.
- **Mastery:** سازه‌ای گسترده‌تر از عملکرد یک وظیفه است و برای ادعای آن به چندین شاهد معتبر، نمونه‌گیری از زمینه‌ها و ابزار/معیار ارزیابی معتبر نیاز است.

یک پاسخ درست، یک درصد یا self-assessment به‌تنهایی اثبات mastery نیست. **MVP وضعیت mastery یا CEFR proficiency صادر نمی‌کند**؛ فقط عملکرد/شواهد مربوط به Outcome و وظیفه مشخص را گزارش می‌کند.

## 5. محدوده MVP

### هدف MVP

اثبات اینکه یک چرخه محدود Outcome → Activity → Evidence → Decision را می‌توان روی معماری فعلی، بدون سرویس پولی و بدون تکیه به AI اجرا و ممیزی کرد. **این MVP به‌تنهایی اثربخشی کل Integrated Learning Intelligence یا توانایی مکالمه واقعی را اثبات نمی‌کند.** تا زمانی که ارزیابی معتبر Writing/Speaking و تعامل اضافه نشده، شواهد objective عمدتاً درک/تشخیص در وظایف مشخص را پوشش می‌دهند.

### مخاطب و دامنه آزمایشی

- رابط: Telegram Mini App فعلی.
- زبان: انگلیسی هدف، فارسی به‌عنوان کمک اختیاری.
- سطح: نمونه‌های محدود A1، A2 و B1 برای آزمایش تفاوت Outcomeها؛ نه ادعای پوشش کامل A1–C2.
- دامنه اولیه: سه درس/وظیفه نماینده:
  1. A1: معرفی خود و تبادل اطلاعات شخصی.
  2. A2: درخواست اطلاعات و رفع سوءتفاهم.
  3. B1: بیان نظر، ارائه دلیل و پاسخ به دیدگاه مخالف.

### قابلیت‌های داخل MVP

1. Outcomeهای versioned با domain، skill، CEFR target، observable action، success criteria، prerequisites و evidence requirements.
2. یک Content/Activity contract نوع‌دار و اعتبارسنجی‌شده؛ نه JSON آزاد و مبهم.
3. محتوای دو‌زبانه canonical با پشتیبانی locale و RTL/LTR.
4. فعالیت‌های objective که با attempt pipeline و server-side grading موجود سازگارند؛ در نسخه اول، انواعی که backend واقعاً پشتیبانی می‌کند.
5. فعالیت Apply متنی می‌تواند برای تجربه و usability نمایش داده شود، اما تا وقتی مسیر ارزیابی انسانی مجاز، rubric نسخه‌دار، ثبت evaluator و سیاست نگهداری داده ساخته نشده، پاسخ آزاد **شاهد نمره‌دار یا مبنای proficiency نیست**.
6. ثبت Evidence فقط برای فعالیت‌هایی که backend واقعاً پشتیبانی و ارزیابی می‌کند؛ با ارجاع به outcome، نسخه محتوا/فعالیت، attempt، timestamp، نوع شاهد، evaluator/provenance و محدودیت.
7. نمایه شواهد با وضعیت‌های محدود و زمینه‌مند: insufficient_evidence، emerging_evidence، demonstrated_in_defined_context و reassessment_required. این وضعیت‌ها «mastery» یا CEFR certification نیستند.
8. پیشنهاد قدم بعدی محدود و rule-based: continue، practice، review، remediate یا reassess؛ هر تصمیم دارای rationale، evidence references و policy version.
9. حداقل یک delayed-recall check و یک transfer task با محرک تازه و معیار هم‌تراز. این‌ها فقط در صورتی evidence محسوب می‌شوند که scoring و ذخیره‌سازی‌شان از مسیر backend معتبر انجام شود.
10. صفحه پیشرفت که نشان دهد «در این وظیفه چه عملکردی داشتم / چه شواهدی داریم / قدم بعدی چیست / چه چیزی هنوز نامعلوم است».

### خارج از MVP

- AI tutor یا AI grading.
- Speech recognition، pronunciation scoring و ارزیابی خودکار speaking.
- ضبط یا نگهداری صدای کاربران.
- تولید محتوای نامحدود با مدل زبانی.
- سیستم recommendation آماری/ML.
- social feed، leaderboard عمومی و رقابت‌های دست‌کاری‌گر.
- marketplace یا دوره‌ساز عمومی.
- پرداخت، subscription و پلن پولی.
- R2، Queues، KV یا Durable Objects به‌عنوان وابستگی جدید، مگر نیاز اثبات‌شده و بررسی هزینه/تأیید جداگانه.
- ادعای گواهی رسمی CEFR.

### محدودیت مهم baseline و دامنه ادعا

`packages/learning-core` دارای validatorهای ساختاری برای هفت نوع exercise و یک الگوی هشت‌مرحله‌ای lesson است؛ این validatorها به معنی پشتیبانی API بک‌اند از همه انواع exercise نیستند. README این بسته نیز صریحاً می‌گوید validatorها ساختار محتوا را بررسی می‌کنند، نه submission یا grading پاسخ زبان‌آموز. Authoring API فعلی فقط نسخه سؤال multiple-choice را پشتیبانی می‌کند.

بنابراین اولین vertical slice باید به یک مسیر objective که backend فعلی واقعاً author، publish، attempt و grade می‌کند محدود شود. برای نمونه، A2 می‌تواند سنجش انتخاب عبارت مناسب برای درخواست clarification را در یک گفت‌وگوی نو و هم‌سطح بسنجد؛ این شاهد فقط انتخاب/درک در آن وظیفه را نشان می‌دهد، نه توانایی مکالمه شفاهی.

پاسخ آزاد Writing/Speaking تا زمان ساخت مسیر evaluator مجاز، rubric نسخه‌دار، ثبت provenance، اعتراض/بازبینی و سیاست retention/deletion، در MVP فقط فعالیت تمرینی بدون نمره و بدون اثر بر وضعیت proficiency خواهد بود. Content reviewer در workflow انتشار محتوا، خودبه‌خود نقش ارزیاب عملکرد زبان‌آموز را ندارد. Answer key و grading هرگز به frontend منتقل نمی‌شوند.

## 6. مدل سنجش مزیت رقابتی

هیچ آستانه اثربخشی عددی پیش از تعیین baseline، ابزار سنجش، نمونه و تحلیل مناسب، معیار قبولی محسوب نمی‌شود. اعداد اولیه صرفاً برای برنامه‌ریزی usability می‌توانند استفاده شوند و نباید به ادعای یادگیری یا برتری محصول تبدیل شوند.

### 6.1 North Star Metric

**Evidence-Qualified Outcome Demonstration Rate (EQODR):** نسبت زوج‌های «زبان‌آموز × Outcome هدف‌گذاری‌شده» که معیارهای شواهد از پیش ثبت‌شده را در همان زمینه و نسخه وظیفه برآورده کرده‌اند، به کل زوج‌های واجد شرایط در cohort و بازه سنجش.

فرمول:

`EQODR = qualifying learner-outcome pairs / eligible assigned learner-outcome pairs`

قواعد:
- فهرست Outcomeهای واجد شرایط و evidence requirements باید پیش از شروع cohort تثبیت شود تا denominator بعداً دست‌کاری نشود.
- completion درس، login، تعداد پاسخ و self-assessment به‌تنهایی صورت کسر را افزایش نمی‌دهند.
- demonstrated یعنی «معیار این وظیفه/زمینه مشخص برآورده شد»؛ نه mastery عمومی یا سطح CEFR.
- نتایج بر حسب Outcome، سطح، نوع فعالیت و دشواری گزارش شوند؛ مقایسه خام بین Outcomeهای ناهمسان ممنوع است.
- insufficient evidence، missing follow-up و reassessment جداگانه گزارش شوند.
- این شاخص در MVP فقط Outcomeهایی را شامل می‌شود که evidence آن‌ها از مسیر backend معتبر ثبت شده باشد.

### 6.2 شاخص‌های یادگیری

| شاخص | تعریف عملیاتی | معیار اولیه آزمایش |
|---|---|---|
| Delayed Recall Rate | پاسخ صحیح در آزمون هم‌تراز پس از فاصله زمانی از پیش تعیین‌شده | baseline و فاصله زمانی/فرم آزمون از پیش ثبت شود؛ بدون هدف عددی تا baseline |
| Transfer Success | موفقیت در وظیفه تازه با Outcome یکسان و دشواری هم‌تراز | محرک جدید باید واقعاً متفاوت باشد؛ نتیجه فقط به همان نوع انتقال محدود شود |
| Evidence Coverage | سهم زوج‌های learner–outcome که شواهد الزامی‌شان کامل است | پایش توصیفی؛ target بعد از baseline و ممیزی کیفیت تعیین شود |
| Reassessment Rate | سهم تصمیم‌هایی که به علت شواهد متناقض/قدیمی نیازمند ارزیابی مجددند | پایش؛ نرخ پایین‌تر لزوماً بهتر نیست |
| Feedback Actionability | سهم کاربران که پس از feedback اقدام اصلاحی مناسب را تشخیص می‌دهند | usability metric؛ آستانه پس از تعریف task و rubric تعیین شود |

### 6.3 شاخص‌های محصول

| شاخص | تعریف | آستانه اولیه |
|---|---|---|
| Activation | کاربر جدید که اولین فعالیت را شروع و یک پاسخ معتبر ثبت می‌کند | baseline و سپس بهبود cohort به cohort |
| First Outcome Evidence | زمان از شروع تا اولین شاهد معتبر | کاهش بدون کاهش کیفیت |
| Next-step comprehension | کاربر دلیل پیشنهاد قدم بعدی را درست توضیح می‌دهد | معیار usability؛ آستانه پس از تعریف پروتکل و rubric تعیین شود |
| Weekly meaningful learning | حداقل یک فعالیت معنادار همراه شاهد معتبر در هفته | گزارش cohort؛ نه بهینه‌سازی کور برای streak |
| 7/28-day retention | بازگشت cohort در روز ۷/۲۸ | baseline؛ مقایسه نسخه‌های محصول |
| Accessibility defects | خطاهای مانع استفاده در RTL/LTR، کیبورد و screen reader | صفر مانع بحرانی شناخته‌شده در release pilot |

### 6.4 شاخص‌های اعتماد و کیفیت

- نرخ خطای grading و اختلاف پاسخ/نمره.
- نرخ evidence با provenance ناقص.
- نرخ تغییر/ابطال تصمیم‌های تطبیقی پس از ورود شواهد جدید.
- نرخ انتشار محتوای دارای نقص یا گزارش‌شده.
- درصد تصمیم‌های تطبیقی دارای rationale قابل فهم.
- تعداد رخدادهای نشت answer key یا دسترسی cross-user؛ هدف صفر.
- حذف/خروجی داده و درخواست‌های حریم خصوصی باید قابل پیگیری و مطابق سیاست باشند.

### 6.5 شاخص‌های هزینه و ظرفیت

- Worker requests/day و CPU time per request.
- D1 rows_read/day، rows_written/day، query duration و database size.
- D1 storage/account total.
- نرخ خطای quota و overload.
- تعداد query و subrequest در هر مسیر یادگیری.
- هزینه واقعی هر زبان‌آموز فعال در صورت تغییر مجاز پلن؛ تا آن زمان هزینه پولی هدف صفر است.
- آستانه‌های هشدار داخلی ۵۰٪، ۷۵٪ و ۹۰٪ سهمیه؛ در ۷۵٪ قابلیت‌های اختیاری محدود و در ۹۰٪ عملیات غیرضروری متوقف/کاهش یابد. این‌ها آستانه‌های سیاست محصول‌اند، نه Cloudflare hard limits.

### 6.6 طرح آزمایش

1. ابتدا ۵ تا ۱۰ کاربر فقط برای usability و کشف خطا؛ این نمونه برای ادعای اثربخشی یا تعیین نرخ یادگیری کافی نیست.
2. سپس cohort با baseline و پروتکل از پیش ثبت‌شده؛ اندازه نمونه بر اساس اثر مورد انتظار، پراکندگی داده و توان آماری تعیین شود.
3. مقایسه باید Outcome، سطح دشواری، نوع پاسخ، زمان مواجهه و دسترسی به محتوا را تا حد ممکن همسان نگه دارد.
4. delayed recall و transfer با فرم‌های موازی و rubric یکسان سنجیده شوند؛ novelty صرف یا تغییر واژه‌ها به‌تنهایی transfer را اثبات نمی‌کند.
5. نتایج بر حسب Outcome، سطح و نوع evidence گزارش شوند؛ از نتیجه‌گیری کلی بر اساس یک درس یا cohort کوچک پرهیز شود.
6. معیار توقف: grading نامعتبر، نشت داده، نقض حریم خصوصی، شکاف دسترسی یا مصرفی که سلامت داده‌های اصلی را تهدید کند.

## 7. معماری اجرایی MVP

### مرزهای منطقی

1. Experience: Telegram Mini App؛ در آینده Web/Mobile.
2. Learning Experience: Learn / Practice / Apply.
3. Learning Domain: Outcomes، Content Library، Activity contracts، Curriculum graph، bilingual layer.
4. Learning Evidence & Decisions: Evidence، Proficiency view، rule-based next-step policy.
5. Governance: author/reviewer/publisher، validation، immutable publication.
6. Platform: React + TypeScript، Workers + Hono، D1، learning-core.

### راهبرد ذخیره‌سازی

- D1 موجود برای داده‌های تراکنشی و شواهد ساختاریافته؛ قبل از هر schema change، schema و migrations واقعی بررسی شوند.
- محتوای عمومی منتشرشده می‌تواند پس از بررسی cacheability و invalidation از مسیر static/cache استفاده کند؛ داده خصوصی کاربر cache عمومی نشود.
- صوت/تصویر در MVP وابستگی جدید نمی‌سازند؛ metadata قرارداد آینده مستند شود، اما R2 بدون نیاز اثبات‌شده و approval فعال نشود.
- فایل باینری هرگز در D1 ذخیره نشود.
- analytics اولیه با aggregateهای حداقلی و queryهای کم‌هزینه انجام شود؛ event stream پرحجم یا warehouse جدید نسازیم.
- event/evidence تراکنشی فقط در حدی ذخیره شود که برای audit، retention و deletion policy لازم است.

### قواعد D1/Workers

- queryها parameterized و index-backed باشند؛ از full table scan در مسیرهای پرتکرار اجتناب شود.
- چند query مرتبط در صورت حفظ atomicity و semantics با `batch()` ترکیب شوند.
- pagination محدود و deterministic باشد.
- پاسخ API حداقل داده لازم را برگرداند.
- الگوریتم تطبیقی در MVP deterministic و کم‌هزینه باشد؛ نه model inference.
- هر درخواست فقط داده موردنیاز همان کاربر را بخواند؛ مالکیت از session احراز‌شده مشتق شود.
- اگر quota یا D1 unavailable شد، پاسخ‌ها نباید موفق اعلام شوند یا به‌صورت جعلی در کلاینت به progress تبدیل شوند. retry فقط برای خطاهای transient، با idempotency و backoff.
- دادهٔ attempt، grading و progress مطابق invariantهای موجود backend باقی بماند.

## 8. سیاست Free-first و Cloudflare

سقف‌های مستند رسمی در زمان تدوین (۲۹ نوامبر ۲۰۲۶)؛ پیش از هر milestone باید دوباره بررسی شوند:

| سرویس | محدودیت Free مرتبط | تصمیم محصول |
|---|---|---|
| Workers | ۱۰۰٬۰۰۰ درخواست در روز؛ ۱۰ ms CPU برای هر درخواست HTTP؛ ۵۰ subrequest در هر invocation | API سبک، بدون پردازش سنگین و بدون AI synchronous |
| D1 | ۵ میلیون ردیف خوانده‌شده در روز؛ ۱۰۰٬۰۰۰ ردیف نوشته‌شده در روز؛ ۵۰۰ MB برای هر DB؛ ۵ GB مجموع storage؛ ۱۰ DB؛ ۵۰ query در هر invocation | index، pagination، projectionهای محدود، batch و پایش row metrics |
| D1 concurrency | هر دیتابیس ذاتاً single-threaded و queryها sequential | اندازه‌گیری query latency و queueing؛ ظرفیت جهانی فرض نشود |
| D1 Time Travel | ۷ روز در Free | backup/export و recovery عملیاتی جداگانه طراحی و تمرین شود؛ Time Travel تنها برنامه بازیابی نیست |
| Workers AI | در MVP استفاده نمی‌شود | هیچ وابستگی به AI یا هزینه/سهمیه آن وجود ندارد |
| R2 / Queues / KV / Durable Objects | در MVP به‌عنوان وابستگی فعال استفاده نمی‌شوند | تنها با نیاز اثبات‌شده، بررسی رسمی سهمیه و ADR/approval بعدی |

منابع رسمی:
- Workers limits: https://developers.cloudflare.com/workers/platform/limits/
- D1 limits: https://developers.cloudflare.com/d1/platform/limits/
- D1 pricing: https://developers.cloudflare.com/d1/platform/pricing/
- Workers pricing: https://developers.cloudflare.com/workers/platform/pricing/
- D1 free quota enforcement: https://developers.cloudflare.com/changelog/post/2026-09-01-d1-free-tier-limit-enforcement/

نکته عملیاتی: از ۱ سپتامبر ۲۰۲۶، عبور حساب از سقف روزانه D1 Free برای rows read یا rows written باعث خطای queryها تا reset در نیمه‌شب UTC می‌شود؛ داده ذخیره‌شده حذف نمی‌شود. در این وضعیت، readهای عمومیِ cacheable ممکن است ادامه یابند، اما attempt/evidence/progress write که در D1 ثبت نشده نباید موفق اعلام شود. MVP باید عملیات وابسته به write را fail-closed کند، خطای قابل فهم بدهد و retry idempotent را پس از رفع محدودیت ممکن سازد؛ صف محلیِ غیرقابل‌اعتماد نباید به‌عنوان progress قطعی معرفی شود. هیچ ارتقای خودکار یا fallback پولی مجاز نیست.

## 9. نقشه راه مبتنی بر گیت

زمان‌بندی تقویمی تا زمانی که وضعیت تست و حجم کار روشن نیست، تعهد داده نمی‌شود. هر فاز با معیار پذیرش بسته می‌شود.

### Phase 0 — Baseline & Evidence Audit

- بررسی وضعیت واقعی main، API، migrations و learning-core.
- ثبت اینکه کدام exerciseها فقط validator دارند و کدام واقعاً backend-supported هستند.
- بررسی security، attempt snapshot، grading و progress invariants.
- ثبت baseline مصرف Workers/D1 و اجرای Local D1 tests.

**Gate:** هیچ تناقضی بین سند و کد؛ مسیرهای موجود با تست بازتولید شوند.

### Phase 1 — Learning Science & Outcome Taxonomy

- تدوین Evidence Register با منبع، کیفیت شواهد، مرز اعتبار و تصمیم محصول.
- تعریف Outcome schema نسخه‌دار.
- تعریف رابطه‌های prerequisite، recommended preparation، related outcome و evidence dependency.
- طراحی success criteria و evidence requirements برای سه pilot.

**Gate:** هر Outcome با task و evidence قابل مشاهده قابل آزمون باشد.

### Phase 2 — Evidence & Assessment Contracts

- تعریف typed contracts برای evidence، provenance، evaluation و limitation.
- جداسازی performance، retention، transfer و mastery.
- تعریف policyهای وضعیت proficiency و rule-based next step.
- تست unit و property/edge cases برای داده ناقص، متناقض، قدیمی و تکراری.

**Gate:** هیچ mastery بدون evidence requirements و policy قابل نسخه‌بندی ثبت نشود.

### Phase 3 — Minimal Vertical Slice

- ابتدا routeهای موجود و نوع سؤال پشتیبانی‌شده در API بررسی شوند؛ از ساخت قرارداد UI قبل از اثبات backend support خودداری شود.
- اولین Outcome از A2 انتخاب شود: تشخیص و انتخاب عبارت مناسب برای درخواست clarification در یک گفت‌وگوی نو.
- سؤال پایه، delayed-recall و محرک transfer همگی از مسیر objective پشتیبانی‌شده backend عبور کنند؛ transfer باید context و wording تازه اما دشواری هم‌تراز داشته باشد.
- ادعا فقط درباره تشخیص/انتخاب عبارت مناسب در این نوع وظیفه است؛ نه speaking، مکالمه روان یا mastery سطح A2.
- evidence و rationale تصمیم بعدی به attempt و version دقیق متصل شوند.
- پاسخ آزاد تولیدی در این slice نمره یا proficiency ایجاد نمی‌کند.
- بدون migration مگر پس از اثبات gap در schema فعلی؛ اگر migration لازم شد، forward-only و با تست Local D1.

**Gate:** مسیر end-to-end، cross-user isolation، idempotency، grading correctness و fail-closed در خطای D1 تست شوند.

### Phase 4 — Three Pilot Contexts

- تکمیل contextهای A1، A2 و B1 با Outcome و taskهای صریحاً تعریف‌شده.
- هر نوع evidence که backend grading آن را پشتیبانی نمی‌کند، صرفاً formative/unscored باقی بماند.
- delayed recall و transfer با فرم‌های هم‌تراز و معیارهای از پیش ثبت‌شده اضافه شوند.
- مسیر evaluator انسانی فقط در فاز مستقل با نقش مجاز، rubric نسخه‌دار، provenance، کنترل دسترسی و retention/deletion طراحی شود.
- تست RTL/LTR، دسترسی‌پذیری و شبکه ضعیف؛ بازبینی محتوایی و زبانی توسط انسان.

**Gate:** coverage شواهد معتبر، محدودیت ادعاها، فهم دلیل پیشنهاد بعدی و صحت ارزیابی قابل ممیزی باشند.

### Phase 5 — Controlled Cohort

- usability pilot کوچک؛ سپس cohort با baseline.
- سنجش VOP، delayed recall، transfer، retention، trust و quota.
- ثبت خطاها و بازنگری policy؛ نه دست‌کاری threshold برای زیباتر شدن نمودار.

**Gate:** شواهد کافی برای تصمیم ادامه/توقف/تغییر مسیر وجود داشته باشد.

### Phase 6 — Expansion

فقط پس از عبور از Gate:
- گسترش Outcome graph و پوشش CEFR.
- توسعه backend exercise support بر اساس نیاز واقعی.
- بررسی صوت، تصویر و R2 در ADR مستقل.
- بررسی AI فقط با benchmark کیفیت، privacy، quota و approval هزینه.
- بررسی کانال Web مستقل پس از تثبیت تجربه Mini App.

## 10. معیارهای release MVP

- Outcomeها و فعالیت‌ها versioned و validated باشند.
- public DTO هیچ answer key یا private grading rule نداشته باشد.
- attempt snapshot و publication immutability حفظ شوند.
- server-side grading مرجع نهایی باشد.
- evidence به outcome و version دقیق متصل باشد.
- تصمیم تطبیقی rationale و policy version داشته باشد.
- delayed recall و transfer در سه pilot قابل اجرا باشند.
- حداقل یک vertical slice در Local D1 و backend integration tests موفق باشد.
- cross-user، role، idempotency، retry و concurrency تست شوند.
- query/row usage و Worker request/CPU قابل مشاهده باشد.
- graceful degradation در quota exhaustion آزمایش شود.
- هیچ secret، token، initData خام یا PII غیرضروری در log/Frontend ذخیره نشود.
- هیچ Production deploy، remote migration یا تغییر secret بدون approval مجزا انجام نشود.

## 11. مزیت رقابتی قابل دفاع در بلندمدت

مزیت پایدار، یک feature منفرد نیست؛ ترکیب این دارایی‌هاست:
1. Outcome graph باکیفیت و قابل توسعه.
2. بانک فعالیت‌های pedagogically reviewed و متصل به Outcome.
3. داده‌های شواهد یادگیری با provenance و محدودیت مشخص.
4. سیاست‌های تصمیم آموزشی که با نتایج واقعی ارزیابی شده‌اند.
5. تجربه دوزبانه و زمینه‌مند برای کاربران فارسی‌زبان.
6. چرخه governance و versioning قابل اعتماد.

هرگونه استفاده تحلیلی از داده باید privacy-preserving، حداقلی، قابل توضیح و مطابق retention/deletion policy باشد. داده شخصی کاربر دارایی قابل فروش یا هدف جمع‌آوری بی‌حد نیست.

## 12. وضعیت پیاده‌سازی و مرز ادعاها

### در baseline کد موجود (نیازمند تست مجدد روی commit کاری)

- React/Vite Mini App، Workers/Hono backend و D1.
- احراز هویت Telegram server-side، attempt/grading و progress.
- author/reviewer/publisher governance.
- learning-core با validatorهای هفت exercise و الگوی lesson هشت‌مرحله‌ای.
- نمونه درس A2.

### تصمیم/پیشنهاد این سند؛ هنوز نباید پیاده‌سازی‌شده فرض شود

- Outcome graph کامل.
- Evidence model و EQODR.
- Learner proficiency profile مبتنی بر evidence.
- Rule-based adaptive decision engine.
- delayed recall/transfer pipeline سراسری.
- سه pilot درس به‌عنوان یک بسته end-to-end.
- داشبورد مزیت رقابتی و شاخص‌های cohort.

## 13. تصمیم‌های بعدی

1. تکمیل Learning Science Foundation و Evidence Register.
2. تعریف Outcome Taxonomy و success criteria برای سه pilot context.
3. ممیزی endpointهای واقعی authoring/publish/attempt/grading و ثبت دقیق انواع پاسخ backend-supported.
4. طراحی Evidence model و statusهای زمینه‌مند؛ بدون ادعای mastery.
5. اجرای یک vertical slice objective و سنجش مصرف واقعی.
6. افزودن productive evidence فقط پس از طراحی و تست مسیر evaluator مجاز.
7. تصمیم‌گیری درباره ادامه pilot بر اساس شواهد، نه سلیقه.

