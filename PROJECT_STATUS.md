# وضعیت واقعی پروژه i-Drill (راستی‌آزمایی‌شده)

تاریخ راستی‌آزمایی: 2026-07-12

این سند جایگزین تمام گزارش‌های وضعیت/خلاصهٔ قبلی است که در پوشهٔ `docs/archive/status-reports/` آرشیو شده‌اند. برخلاف آن اسناد که با یکدیگر در تناقض بودند (مثلاً امتیاز امنیتی هم ۶.۵ از ۱۰ و هم ۹ از ۱۰ گزارش شده بود، یا تکمیل پروژه هم ۸۵٪ و هم ۹۵٪ اعلام شده بود)، هر مورد این سند مستقیماً از کد فعلی مخزن راستی‌آزمایی شده و رفرنس دقیق فایل:خط شاهد آن ذکر شده است. هیچ ادعایی از اسناد قدیمی بدون بازبینی مستقیم کد کپی نشده است.

## امنیت

| مورد | وضعیت واقعی | فایل:خط شاهد |
|---|---|---|
| ذخیرهٔ توکن احراز هویت | توکن‌ها در `localStorage` ذخیره **نمی‌شوند**. توکن‌ها httpOnly cookie هستند؛ فقط شیء کاربر (`i_drill_user`) در localStorage نگه‌داری می‌شود. درخواست‌ها با `withCredentials: true` ارسال می‌شوند. | `frontend/src/services/api.ts:10`, `frontend/src/context/AuthContext.tsx:29-33, 96-104` |
| احراز هویت WebSocket | تابع `authenticate_websocket()` واقعاً وجود دارد و در روت WebSocket فراخوانی می‌شود؛ توکن را از کوکی یا query param می‌گیرد، بلک‌لیست/انقضا/قفل بودن حساب را بررسی می‌کند. در محیط production بدون توکن معتبر، اتصال با کد 1008 بسته می‌شود. در development بدون توکن اتصال ناشناس مجاز است. | `src/backend/api/dependencies.py:92-187` (تعریف)، فراخوانی در `src/backend/api/routes/sensor_data.py:302` |
| مقادیر پیش‌فرض در Docker Compose | `SECRET_KEY`, `POSTGRES_PASSWORD`, `DEFAULT_ADMIN_PASSWORD` هیچ مقدار پیش‌فرض (fallback) ندارند — اگر در `.env` ست نشوند، Compose با خطا متوقف می‌شود. فقط `REDIS_PASSWORD` مقدار پیش‌فرض خالی (`:-`) دارد که اختیاری در نظر گرفته شده. | `docker-compose.yml:42, 48, 55, 110` |
| زمان انقضای Access Token | مقدار واقعی در کد پیش‌فرض **۳۰ دقیقه** است (کاهش‌یافته برای امنیت بهتر)، نه ۱۴۴۰ دقیقه. اما فایل نمونهٔ `config.env.remote.example` هنوز مقدار قدیمی و منسوخ `1440` را به عنوان نمونه دارد — این یک ناسازگاری واقعی بین کد و فایل نمونهٔ env است که باید اصلاح شود. | کد: `src/backend/services/auth_service.py:32` (`ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv(..., "30"))`)؛ نمونهٔ env: `config.env.remote.example:70` (`ACCESS_TOKEN_EXPIRE_MINUTES=1440`) |
| هدرهای امنیتی (Security Headers) | واقعی و فعال است، نه stub. تابع `get_security_headers()` هدرهای `X-Content-Type-Options`, `X-Frame-Options: DENY`, `X-XSS-Protection`, `Referrer-Policy`, `Content-Security-Policy`, `Permissions-Policy` را برمی‌گرداند و در production+HTTPS هدر `Strict-Transport-Security` (HSTS) نیز اضافه می‌شود. این هدرها در `app.py` واقعاً روی پاسخ‌ها اعمال می‌شوند. | `src/backend/utils/security.py:306-361`؛ اعمال در `src/backend/app.py:535-539` |
| CORS | Middleware واقعی با `CORSMiddleware` فعال است. در development، مبدأهای مجاز همیشه به‌صورت اجباری از لیست ثابت `DEFAULT_ALLOWED_ORIGINS` (`localhost:3000/3001/5173` و معادل‌های 127.0.0.1) استفاده می‌شوند و متغیر محیطی `ALLOWED_ORIGINS` در dev نادیده گرفته می‌شود. در production مقدار `ALLOWED_ORIGINS`/`CORS_ORIGINS` از env خوانده می‌شود و اگر برابر مقادیر پیش‌فرض localhost باشد، برنامه با خطا بالا نمی‌آید (اجبار به تنظیم صریح در production). **ناسازگاری واقعی یافت‌شده:** `docker-compose.yml` مقدار پیش‌فرض `ALLOWED_ORIGINS=http://localhost:5173,http://localhost:5175` را ست می‌کند، اما پورت واقعی frontend طبق `frontend/vite.config.ts:144,160` و `README.md:81` برابر **3001** است، نه 5175. یعنی مقدار پیش‌فرض docker-compose با پورت واقعی frontend هم‌خوانی ندارد (در dev این مشکلی ایجاد نمی‌کند چون override اجباری اعمال می‌شود، اما در production در صورت استفاده از این مقدار پیش‌فرض، frontend واقعی مسدود خواهد شد). | `src/backend/app.py:84-91, 324-338, 350-356`؛ `docker-compose.yml:43`؛ `frontend/vite.config.ts:144`؛ `README.md:81` |
| `execute_raw_sql` | کد مرده تأیید شد — تابع فقط در `database.py:303` تعریف شده و در سراسر `src/`, `tests/`, `frontend/` **هیچ فراخوانی واقعی‌ای ندارد** (فقط در docstring نمونهٔ خودش در همان فایل ذکر شده). تمام ارجاعات دیگر به این تابع صرفاً در اسناد وضعیت آرشیوشده است، نه در کد. | `src/backend/database.py:303-324` (تعریف و docstring)؛ جست‌وجوی سراسری در `src/`, `tests/`, `frontend/` نتیجه‌ای جز تعریف نداشت |

## نسخه‌های وابستگی‌ها (frontend/package.json — راستی‌آزمایی‌شده)

| بسته | نسخهٔ فعلی واقعی |
|---|---|
| tailwindcss | ^4.1.17 |
| eslint | ^9.0.0 |
| react-router-dom | ^6.20.0 |
| date-fns | ^2.30.0 |
| lucide-react | ^0.294.0 |
| recharts | ^2.10.3 |
| vitest | ^2.1.8 |
| @testing-library/react | ^14.1.2 |
| react / react-dom | ^19.2.0 |
| vite | ^7.2.2 |
| typescript | ^5.7.0 |

نتیجه: مهاجرت Tailwind 4 / ESLint 9 در `frontend/package.json` **واقعاً انجام شده** (نسخه‌های فعلی تأییدشده بالا). اسناد آرشیوشده‌ای که این مهاجرت را «هنوز در انتظار» توصیف می‌کردند، منسوخ بوده‌اند.

فایل `i-drill/frontend/package.json` (پوشهٔ تودرتوی نسخهٔ دیگر) با `frontend/package.json` ریشه از نظر شمارهٔ نسخهٔ تمام وابستگی‌ها **یکسان** است — هیچ drift ای بین این دو فایل مشاهده نشد.

## قابلیت‌های ایمنی حفاری (Emergency Stop / Stuck Pipe / Kick Detection)

هر سه قابلیت دارای منطق واقعی تشخیص/کنترل هستند، نه صرفاً stub:

- **Emergency Stop**: `src/backend/api/routes/safety.py:28-80` روت `/safety/emergency-stop` را با `EmergencyStopRequest`/`EmergencyStopResponse` پیاده می‌کند و به `safety_service.emergency_stop()` واقعی متصل است که RPM را متوقف، WOB را صفر و رویداد ایمنی را ثبت می‌کند (`src/backend/services/safety_service.py:51-`).
- **Kick Detection**: `src/backend/services/safety_service.py:170-` تابع `detect_kick()` را با آستانه‌های عددی واقعی پیاده‌سازی کرده است، مثلاً:
  ```python
  self.KICK_FLOW_DIFFERENTIAL_THRESHOLD = 50.0  # gpm
  self.KICK_PIT_VOLUME_CHANGE_THRESHOLD = 10.0  # bbl
  ...
  if flow_differential > self.KICK_FLOW_DIFFERENTIAL_THRESHOLD:
      kick_detected = True
  ```
  (`src/backend/services/safety_service.py:44-46, 222-223`)
- **Stuck Pipe Detection**: `src/backend/services/safety_service.py:318-` تابع `detect_stuck_pipe()` با منطق مشابه (مقایسه با داده‌های تاریخی) پیاده‌سازی شده است.
- فایل‌های جداگانه‌ای به نام `stuck_pipe_detector*.py` یا `kick_detector*.py` در مخزن وجود ندارند — منطق تشخیص در همان `safety_service.py` (۵۶۹ خط) و نسخهٔ پیشرفته‌تر `enhanced_safety_service.py` (۶۰۴ خط) قرار دارد، همراه با روت‌های اختصاصی `src/backend/api/routes/enhanced_safety.py` (۱۱ endpoint).

نتیجه: این سه قابلیت **پیاده‌سازی واقعی** دارند، نه placeholder — اما این راستی‌آزمایی فقط وجود منطق کد را تأیید می‌کند، نه صحت مهندسی/کالیبراسیون آستانه‌ها در شرایط عملیاتی واقعی حفاری که نیازمند اعتبارسنجی میدانی جداگانه است.

## API و معماری

- **تعداد واقعی endpoint**: با شمارش مستقیم دکوریتورهای `@router.get/post/put/delete/patch/websocket` در تمام ۲۵ فایل روت زیر `src/backend/api/routes/*.py`، مجموعاً **۱۷۹ endpoint** یافت شد، به‌علاوه ۳ مورد در `src/backend/app.py` (health/root). **مجموع واقعی: ۱۸۲ endpoint** در سراسر بک‌اند. این عدد به‌طور قطعی تناقض «۳ endpoint در برابر ۲۵+ endpoint» را حل می‌کند — هر دو عدد قدیمی فاحش کمتر از واقعیت بوده‌اند (۲۵+ در واقع به تعداد فایل‌های روت نزدیک‌تر بوده، نه تعداد endpoint).
- **CI/CD**: پوشهٔ `.github/workflows/` واقعاً وجود دارد و شامل ۱۱ فایل workflow فعال است:
  - `ci.yml` (CI Pipeline)، `cd.yml` (CD Pipeline)، `tests.yml` (Run Tests)، `security.yml` (Security Checks)، `codeql.yml` (CodeQL Analysis)، `docker-compose-test.yml` (Docker Compose Integration Tests)، `dependabot-auto-merge.yml`، و چهار workflow برای MLOps: `mlops-train.yml`, `mlops-validate.yml`, `mlops-deploy.yml`, `mlops-retrain.yml` (اکثراً `workflow_dispatch` دستی).
  - نتیجه: CI/CD **واقعاً پیاده‌سازی شده** است، نه صرفاً برنامه‌ریزی‌شده.

## مسائل شناخته‌شدهٔ باز (Known Issues) — فقط مواردی که واقعاً بررسی و تأیید شدند

1. **ناسازگاری مقدار نمونهٔ ACCESS_TOKEN_EXPIRE_MINUTES**: `config.env.remote.example:70` مقدار `1440` (منسوخ) دارد در حالی که کد واقعی از `30` دقیقه استفاده می‌کند. نیاز به به‌روزرسانی فایل نمونه.
2. **ناسازگاری پورت CORS در docker-compose**: مقدار پیش‌فرض `ALLOWED_ORIGINS` در `docker-compose.yml:43` شامل پورت `5175` است اما پورت واقعی frontend طبق `vite.config.ts` و `README.md` برابر `3001` است؛ `5175` در هیچ کجای پیکربندی frontend یافت نشد. باید هماهنگ شود.
3. **Volume یتیم `influxdb_data`**: در `docker-compose.yml:216-217` volume به نام `influxdb_data` تعریف شده اما هیچ سرویس `influxdb` در بخش `services:` این فایل وجود ندارد (سرویس‌های موجود: fastapi, zookeeper, kafka, postgres, redis, mlflow, producer, consumer). این volume مرده/یتیم است و باید حذف یا مستندسازی شود که چرا نگه داشته شده.
4. **کد مرده `execute_raw_sql`**: تابع تعریف‌شده در `database.py:303` در هیچ‌کجای runtime واقعی فراخوانی نمی‌شود. یا باید حذف شود یا اگر برای استفادهٔ آتی نگه داشته می‌شود، این تصمیم باید مستند شود.

## محدودیت این راستی‌آزمایی (چه‌چیزهایی بررسی نشد و چرا)

- **اجرای کامل مجموعهٔ تست‌ها (pytest) انجام نشد.** با اجرای `pytest --collect-only` در `src/backend/` مشخص شد که import مجموعهٔ تست حتی در مرحلهٔ collection با خطا متوقف می‌شود، چون `conftest.py` و ماژول‌های وارد شده از آن (`processing/dvr.py`) در زمان import به متغیر محیطی `DB_PASSWORD` نیاز دارند و بدون آن exception می‌دهند (`ValueError: DB_PASSWORD environment variable must be set`). این یک محدودیت محیطی است (نیاز به دیتابیس/Kafka زنده و متغیرهای محیطی)، نه لزوماً یک باگ در کد تست‌ها — اما به این معناست که در این راستی‌آزمایی نرخ عبور واقعی تست‌ها (pass rate) و پوشش واقعی (coverage) تأیید **نشد**.
- **آستانهٔ coverage پیکربندی‌شده**: `src/backend/pytest.ini:17` مقدار `--cov-fail-under=70` را تنظیم کرده است (یعنی حداقل ۷۰٪ پوشش کد الزامی است در صورت اجرای موفق تست‌ها)، اما چون تست‌ها اجرا نشدند، پوشش واقعی فعلی تأیید نشد.
- به‌عنوان یک شاخص تقریبی (نه معیار پوشش واقعی): تعداد فایل‌های تست در `src/backend/tests/` برابر ۱۵ فایل `test_*.py` است (۱۹ آیتم شامل conftest و فایل‌های مستندات) در برابر ۴۴ فایل سرویس در `src/backend/services/`. این شکاف عددی نشان‌دهندهٔ این است که ممکن است برخی سرویس‌ها فاقد تست اختصاصی باشند، اما بدون اجرای واقعی coverage نمی‌توان این را قطعی دانست. یک پوشهٔ `tests/` جداگانه هم در ریشهٔ مخزن با ۲۹ فایل وجود دارد که مربوط به تست‌های frontend/E2E (Playwright) است و بررسی محتوایی نشد.
- کالیبراسیون میدانی آستانه‌های تشخیص Kick/Stuck Pipe (آیا اعداد ۵۰ gpm / ۱۰ bbl و مشابه برای شرایط واقعی دکل‌های حفاری صحیح‌اند) بررسی نشد — این نیازمند دادهٔ میدانی و نظر مهندسی حفاری است، نه بازبینی کد.
- ورژن‌های عمیق‌تر backend (`requirements.txt`) و صحت عملکرد end-to-end هر ۱۸۲ endpoint به‌صورت زنده تست نشد؛ فقط وجود کد و ساختار آن‌ها راستی‌آزمایی شد.

## بخش تکمیلی: اصلاحات اعمال‌شده (این پاس)

تاریخ این پاس: 2026-07-12. تمام موارد زیر مستقیماً در کد اعمال و در بیشتر موارد با اجرای واقعی pytest تأیید شدند. هیچ `git commit`/`git add`/`git push` ای انجام نشد؛ همه چیز به‌صورت تغییرات uncommitted در working tree باقی مانده تا کاربر بازبینی کند.

### A. اصلاحات امنیتی

1. **`ACCESS_TOKEN_EXPIRE_MINUTES`**: `config.env.remote.example:70` از `1440` به `30` تغییر یافت تا با مقدار واقعی کد (`src/backend/services/auth_service.py:32`) هم‌خوانی داشته باشد.
2. **ناسازگاری پورت CORS**: مقدار پیش‌فرض `ALLOWED_ORIGINS` در `docker-compose.yml:43` از `http://localhost:5173,http://localhost:5175` به مجموعه کامل `DEFAULT_ALLOWED_ORIGINS` در `src/backend/app.py:84-91` تغییر یافت: `http://localhost:3000,http://localhost:3001,http://localhost:5173,http://127.0.0.1:3000,http://127.0.0.1:3001,http://127.0.0.1:5173`. **تأیید نشده در runtime واقعی**: docker-compose اجرا نشد تا این تغییر عملاً تست شود؛ فقط فایل YAML بازخوانی شد تا از صحت syntax اطمینان حاصل شود.
3. **حذف volume یتیم `influxdb_data`**: از `docker-compose.yml` (بخش `volumes:`) حذف شد. پیش از حذف، `docker-compose.remote.yml` و `docker-compose.monitoring.yml` نیز grep شدند و هیچ ارجاعی به `influxdb_data` در آن‌ها یافت نشد — حذف بی‌خطر تأیید شد.
4. **حذف `execute_raw_sql`**: تابع کامل (بدنه + docstring، سابقاً `database.py:303-324`) حذف شد. پیش از حذف مجدداً در `src/`, `tests/`, `frontend/` جست‌وجو شد و هیچ فراخوانی واقعی یافت نشد.

### B. نظم‌دهی مخزن (Repo Hygiene)

1. پوشه `docs/archive/dev-tools/` ساخته شد و ۱۷ فایل ابزار یک‌بارمصرف بازنویسی تاریخچه گیت (`auto_commit_editor.sh`, `auto_rebase_commits.ps1`, `auto_rebase_editor.sh`, `change_commits_simple.ps1`, `change_commit_messages.ps1`, `commit_msg_filter.sh`, `do_rebase.ps1`, `fix_commit_messages.ps1`, `msg_55c0e0d.txt`, `msg_696ad60.txt`, `msg_8a934b1.txt`, `msg_editor.sh`, `rebase_script.sh`, `rebase_todo.txt`, `seq_editor.sh`, `HOW_TO_CHANGE_COMMITS.md`, `REBASE_GUIDE.md`, `COMMIT_MESSAGES_EN.txt`) با `git mv` به آنجا منتقل شدند، به‌همراه `docs/archive/dev-tools/README.md` توضیحی.
2. `package-lock.json` ریشه با `git rm` حذف شد. پیش از حذف با `git log --follow --oneline` تأیید شد که این فایل فقط در یک commit (ایجاد اولیه) ظاهر شده و همیشه همان stub بی‌معنای ۹۲ بایتی بوده — تاریخچه‌ای برای حفظ کردن نداشت، بنابراین حذف (نه آرشیو) صحیح تشخیص داده شد.
3. `dataset/README.md` بازنویسی شد تا صریحاً بگوید فایل‌های CSV دیتاست (`newone.csv`, `sensor_extended_processed.csv`, `sensor_readings_extended.csv`, `sensor_readings_noisy.csv`) از قبل در مخزن commit شده‌اند و اجرای `Scripts/Dataset.py`/`Scripts/Advanced_Dataset.py` فقط برای بازتولید/به‌روزرسانی لازم است، نه برای دریافت اولیه.

### C. پوشش تست برای سرویس‌های پرچم‌گذاری‌شده

هر ۴ سرویس بررسی و برای هرکدام تست واقعی نوشته شد. **تمام ۹۹ تست با اجرای واقعی `pytest` (نه صرفاً نوشته‌شده) سبز شدند** — خروجی نهایی: `======================= 99 passed, 4 warnings in 1.19s ========================` (اجرا با `cd src/backend && python -m pytest tests/test_dvr_service.py tests/test_ml_retraining_service.py tests/test_model_validation_service.py tests/test_rl_service.py -v --no-cov`، با `DB_PASSWORD`, `SECRET_KEY`, `DEFAULT_ADMIN_PASSWORD` ست‌شده به مقادیر dummy امن چون `conftest.py` در زمان import کل اپ را بار می‌کند).

1. **`src/backend/tests/test_dvr_service.py`** — یافته مهم: فایل تست قبلی (۱۷۸ خط) عملاً **خراب** بود؛ ۹ از ۱۰ تست آن متدهایی مثل `validate_sensor_data`, `reconcile_data`, `detect_anomalies`, `calculate_quality_metrics`, `calculate_completeness` را فراخوانی می‌کردند که هرگز روی کلاس واقعی `DVRService` (`src/backend/services/dvr_service.py`) وجود نداشته‌اند (API واقعی: `process_record`, `get_recent_stats`, `get_anomaly_snapshot`, `evaluate_record_anomaly`, `get_history`, `update_history_entry`, `delete_history_entry`, `export_history_csv`, `export_history_pdf`). با اجرای مستقیم این خرابی تأیید شد (`AttributeError: 'DVRService' object has no attribute 'validate_sensor_data'` و مشابه). فایل کاملاً با ۳۴ تست جدید که API واقعی را با mock کردن `db_manager` و توابع ماژول `processing.*` پوشش می‌دهند بازنویسی شد. همه ۳۴ تست سبز.
2. **`src/backend/tests/test_model_validation_service.py`** (جدید، ۲۱ تست) — این سرویس فایل تست نداشت. منطق آن تقریباً کاملاً pure (numpy/scikit-learn) است، پس تست‌ها بدون هیچ mock زیرساختی روی آرایه‌های واقعی اجرا می‌شوند: `validate_regression_model`, `validate_classification_model`, `detect_data_drift` (شامل مسیر «scipy موجود نیست»)، `validate_prediction_consistency`، `validate_model_metrics`، `generate_validation_report`. همه ۲۱ تست سبز.
   - **باگ جانبی واقعی پیدا و اصلاح شد**: `generate_validation_report` در `src/backend/services/model_validation_service.py` (سابقاً خط ۳۹۸) فایل خروجی را با `open(output_path, "w")` بدون `encoding` مشخص باز می‌کرد. روی این ماشین ویندوز با locale پیش‌فرض غیر UTF-8 (`cp1256`)، نوشتن ایموجی‌های ✅/❌ گزارش باعث `UnicodeEncodeError` واقعی می‌شد. اصلاح: افزوده شدن `encoding="utf-8"` به فراخوانی `open`. این یک باگ portability واقعی بود که با نوشتن تست کشف شد، نه صرفاً یک فرض.
3. **`src/backend/tests/test_ml_retraining_service.py`** (جدید، ۱۶ تست) — سرویس فایل تست نداشت. `BackgroundScheduler` و `TrainingPipelineService` mock شدند تا هیچ cron job واقعی یا اتصال MLflow لازم نباشد. پوشش: مسیرهای init (MLflow در دسترس/نبود، `ENABLE_AUTO_RETRAINING` روشن/خاموش، شکست در initialize)، `start`/`stop` (شامل مدیریت exception)، `retrain_models` (موفقیت کامل، شکست جزئی یک مدل از سه مدل)، `retrain_model_on_demand` (موفقیت، نبود training service، exception). همه ۱۶ تست سبز.
4. **`src/backend/tests/test_rl_service.py`** (جدید، ۲۸ تست) — سرویس فایل تست نداشت. `RL_AVAILABLE` (بسته `drilling_env` نصب نیست) و `mlflow_service` (None) در این محیط واقعاً غیرفعال هستند؛ تست‌ها هم مسیر «واقعی امروز» (RL/MLflow غیرفعال) و هم مسیر «RL فعال» (با mock کردن `_env` و patch کردن `RL_AVAILABLE`) را پوشش می‌دهند: `_PolicyWrapper.act` (clipping، خطای PyTorch نبود، خطای اندازه اکشن)، `reset`/`step`/`auto_step`/`get_config`/`get_history`، بارگذاری Policy از MLflow و از فایل (`.pt`)، `set_policy_mode`، `get_policy_status`.
   - **باگ بحرانی واقعی (deadlock) پیدا و اصلاح شد**: در `src/backend/services/rl_service.py` (سابقاً خط ۱۴۰)، `self._lock` یک `threading.Lock()` معمولی (غیر reentrant) بود. متد `auto_step()` این قفل را می‌گیرد و سپس از همان thread متد `self.step()` را صدا می‌زند که **دوباره همان قفل را می‌گیرد** — این یک deadlock واقعی و قطعی است که هر بار `auto_step()` با یک policy بارگذاری‌شده اجرا شود رخ می‌دهد (یعنی حالت "auto" کنترل خودکار RL در production عملاً کل تابع را برای همیشه هنگ می‌کند). این باگ مستقیماً حین نوشتن تست کشف شد: تست `test_auto_step_success` واقعاً برای دقایق متعدد hang کرد (نه صرفاً کند بود) و فرآیند pytest باید به‌صورت دستی kill می‌شد. اصلاح: تغییر `threading.Lock()` به `threading.RLock()` (خط ۱۴۰-۱۴۴، با کامنت توضیحی). پس از اصلاح، هر ۲۸ تست از جمله ۴ تست کلاس `TestAutoStep` در ۱.۳۳ ثانیه سبز شدند.

**نتیجه بخش C**: هر ۴ سرویس پرچم‌گذاری‌شده (`ml_retraining_service.py`, `model_validation_service.py`, `rl_service.py`, `dvr_service.py`) اکنون تست واقعی و سبز دارند؛ هیچ‌کدام نیاز به دیتابیس/Kafka/MLflow زنده ندارند. هیچ سرویسی آنقدر به زیرساخت زنده وابسته نبود که نتوان آن را unit-test کرد.

### D. یکپارچگی معماری/زیرساخت

1. **نسخه Python**: ground truth واقعی از `Dockerfile:1` = `python:3.12-slim` (و کامنت‌های `Dockerfile:3-4` که صراحتاً ۳.۱۲+ را الزامی می‌دانند). بررسی شد که `README.md:5,65`, `SETUP.md:9`, `USER GUIDE/SETUP.md:9`, `docs/DEVELOPER_GUIDE.md:22`, `docs/GETTING_STARTED.md:25`, `docs/TROUBLESHOOTING.md:31,33`, `docs/DEPLOYMENT_GUIDE.md:9,33,38`, `docs/FASTAPI_UPGRADE_GUIDE.md:55`, `START_HERE_FA.md:13`, `START_DASHBOARD_LIVE_README.md:40`, `START_DASHBOARD_LIVE.ps1:129`, `DASHBOARD_SETUP_EN.md:230`, `DASHBOARD_COMPLETE_GUIDE_FA.md:328`, `QUICK_UPGRADE_GUIDE.md:85`, `src/predictive_maintenance/README.md:54`, `src/backend/DEVELOPER_GUIDE.md:18`, `src/backend/CRITICAL_SETUP_GUIDE.md:77`, `src/backend/docs/DEVELOPMENT.md:9` **از قبل** به‌درستی Python 3.12+ را ذکر می‌کردند — نیاز به تغییر نداشتند. تنها ناسازگاری واقعی یافت‌شده: `TROUBLESHOOTING_DASHBOARD.md:139` که «Python 3.10+» منسوخ داشت؛ به «Python 3.12+» اصلاح شد.
   - **یافته جانبی (اصلاح‌نشده، خارج از scope فایل‌های doc)**: `.pre-commit-config.yaml:19` هوک black را با `language_version: python3.11` پیکربندی کرده — این یک فایل ابزار CI است نه سند، و تغییر آن می‌تواند رفتار pre-commit را در محیط‌هایی که Python 3.11 نصب‌شده تغییر دهد؛ عمداً دست‌نخورده باقی گذاشته شد و اینجا فقط به‌عنوان یک ناسازگاری جزئی گزارش می‌شود.
   - فایل‌های آرشیوشده در `docs/archive/status-reports/` (که خودشان تاریخچه‌ای از migration نسخه پایتون‌اند) عمداً بازبینی/ویرایش نشدند چون سند تاریخی منجمدند، نه مستندات فعال.
2. **URL هارد-کدشدهٔ WebSocket**: بازبینی مجدد نشان داد ادعای «قبلاً با `VITE_WS_URL` رفع شده» **هنوز صحیح است** — هیچ تغییری لازم نبود. `frontend/src/pages/RealTimeMonitoring/RealTimeMonitoring.tsx:81` و `frontend/src/pages/Data/tabs/RealTimeDataTab.tsx:58` هر دو از الگوی `import.meta.env.VITE_WS_URL || 'ws://localhost:8001/api/v1'` استفاده می‌کنند (fallback فقط برای dev، نه hardcode واقعی). جست‌وجوی کامل `ws://`/`wss://`/`new WebSocket(` در سراسر `frontend/src/` (به‌جز `i-drill/` که خارج از scope است) هیچ مورد دیگری نیافت. `frontend/README.md` نیز متغیر `VITE_WS_URL` را مستند کرده است.

### موارد ناتمام یا تأییدنشده در این پاس

- **اجرای `docker-compose up` واقعی برای تأیید تغییرات بخش A.2 (CORS) انجام نشد.** تغییرات YAML صرفاً با بازخوانی فایل بررسی شدند، نه با بالا آوردن واقعی سرویس‌ها.
- **مجموعه کامل تست‌های backend (تمام ۱۹ فایل `tests/`) اجرا نشد** — فقط ۴ فایل مرتبط با این پاس (`test_dvr_service.py`, `test_ml_retraining_service.py`, `test_model_validation_service.py`, `test_rl_service.py`) اجرا و تأیید شدند. احتمال دارد سایر فایل‌های تست موجود مشکلات مشابهی (تست‌های خراب/API نامنطبق مثل نمونهٔ قدیمی `test_dvr_service.py`) داشته باشند که در این پاس بررسی نشد.
- **`.pre-commit-config.yaml:19`** (پین `python3.11` برای هوک black) عمداً اصلاح نشد — به بخش D.1 در بالا مراجعه کنید.
- محتوای پوشهٔ `tests/` جداگانه در ریشهٔ مخزن (تست‌های frontend/E2E با Playwright) در این پاس بررسی یا اجرا نشد.
