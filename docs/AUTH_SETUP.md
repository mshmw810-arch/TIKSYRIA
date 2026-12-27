# TIKSYRIA — إعداد المصادقة باستخدام Supabase Auth

هذا الدليل يشرح تشغيل المصادقة الحقيقية في TIKSYRIA: التسجيل بالبريد وكلمة المرور، تأكيد البريد، استعادة كلمة المرور، وتسجيل الدخول عبر Google. الواجهة تستخدم Supabase JS Client بالـ **anon public key**، وكل مستخدم يملك صفوفه الخاصة في Postgres بفضل Row Level Security (RLS).

| الملف | الغرض |
|---|---|
| `supabase/migrations/20260101000000_tiksyria_auth.sql` | ينشئ الجداول والسياسات والـ triggers وbucket الصور |
| `docs/AUTH_SETUP.md` | هذا الدليل |

> **قبل البدء:** أنشئ مشروع Supabase واحدًا للتطوير وآخر للإنتاج إن أمكن. لا تخلط مفاتيح المشروعين.

---

## 1) إنشاء مشروع Supabase وأخذ المفاتيح

1. اذهب إلى <https://supabase.com> وأنشئ حسابًا مجانيًا.
2. اضغط **New project**، واختر المؤسسة (Organization)، واسمًا للمشروع، وكلمة مرور قوية لقاعدة البيانات، وأقرب منطقة (Region) لمستخدميك.
3. انتظر حتى ينتهي تجهيز المشروع.
4. من **Project Settings → API** (أو **Settings → API**) انسخ:
   - **Project URL** — مثال: `https://abcdefghijklmnop.supabase.co`
   - **anon public key** — المفتاح العام الذي سيتصل به المتصفح.

الجزء `abcdefghijklmnop` من عنوان المشروع هو **project-ref**، وستحتاجه في إعداد Google OAuth.

> **تحذير أمني مهم:** لا تضع مفتاح `service_role` أبدًا في الواجهة، ولا في أي متغيّر يبدأ بـ `VITE_`، ولا في Vercel. مفتاح `service_role` يتجاوز RLS ويمنح صلاحية كاملة على قاعدة البيانات. مفتاح `anon` عام بطبيعته ومصمّم للاستخدام في المتصفح، وهو آمن **طالما أن RLS مفعّل** كما في الـ migration.

---

## 2) تشغيل ملف الـ migration

### الطريقة الأولى: SQL Editor

1. من لوحة Supabase افتح **SQL Editor → New query**.
2. افتح الملف `supabase/migrations/20260101000000_tiksyria_auth.sql` وانسخ محتواه كاملًا.
3. الصقه في المحرر واضغط **Run**.
4. يجب أن ينتهي التنفيذ بدون أخطاء. قد يظهر إشعار `storage setup skipped` إذا تعذّر إعداد التخزين (مثلًا لأن مخطط `storage` غير متاح لدور التنفيذ)؛ راجع قسم استكشاف الأخطاء.

### الطريقة الثانية: Supabase CLI

```bash
supabase init   # مرة واحدة فقط إذا لم يكن المجلد مهيأ بعد
supabase link --project-ref <project-ref>
supabase db push
```

إذا كان `supabase/config.toml` موجودًا بالفعل، تخطَّ أمر `supabase init`. الملف **idempotent**، أي أنه آمن للتشغيل أكثر من مرة: يستخدم `if not exists` و`create or replace` ويحذف الـ policies والـ triggers قبل إعادة إنشائها.

ما الذي ينشئه؟

| العنصر | الوظيفة |
|---|---|
| `public.profiles` | ملف تعريف لكل مستخدم: الاسم، الصورة، اللغة |
| `public.user_settings` | إعدادات لوحة التحكم لكل مستخدم كوثيقة JSONB |
| RLS policies | كل مستخدم يقرأ ويكتب صفوفه فقط |
| `handle_new_user()` | ينشئ profile تلقائيًا عند التسجيل |
| `set_updated_at()` | يحدّث `updated_at` تلقائيًا |
| bucket `avatars` | صور شخصية عامة القراءة، والكتابة لصاحب المجلد فقط |

للتحقق من أن RLS مفعّل:

```sql
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in ('profiles', 'user_settings');
```

يجب أن تكون `rowsecurity` مساوية لـ `true` للجدولين.

---

## 3) تفعيل البريد الإلكتروني وتأكيد الحساب

1. افتح **Authentication → Providers → Email**.
2. فعّل **Enable Email provider**.
3. فعّل **Confirm email** حتى لا يستطيع أحد استخدام بريد لا يملكه.
4. اضغط **Save**.

### البريد الافتراضي (Built-in SMTP)

خدمة البريد المدمجة في Supabase مخصّصة **للتجربة فقط**، وحدودها منخفضة جدًا (رسالتان في الساعة افتراضيًا حسب إعدادات المشروع). قد تتأخر الرسائل أو لا تصل إلى بعض النطاقات. لا تعتمد عليها في الإنتاج.

### إضافة SMTP مخصص للإنتاج

من **Authentication → SMTP Settings** (وقد تظهر باسم **Project Settings → Auth → SMTP**) أدخل بيانات مزوّد البريد، ثم أرسل رسالة تجريبية.

| المزوّد | Host | Port | Username | Password |
|---|---|---|---|---|
| Resend | `smtp.resend.com` | `465` (SSL) أو `587` | `resend` | API key |
| SendGrid | `smtp.sendgrid.net` | `587` | `apikey` | API key |
| Amazon SES | `email-smtp.<region>.amazonaws.com` | `587` | SMTP username | SMTP password |

ملاحظات:

- استخدم بريد مرسل من نطاق تملكه ووثّقته لدى المزوّد (SPF وDKIM).
- في Resend وSendGrid تحقق من النطاق قبل الإرسال إلى أي مستخدم.
- في SES قد يلزم الخروج من وضع Sandbox والتحقق من النطاق.
- بعد نجاح SMTP المخصص يمكنك رفع حدود الإرسال من **Authentication → Rate Limits** عند الحاجة.

---

## 4) إعدادات Redirect URLs

افتح **Authentication → URL Configuration**.

1. **Site URL**: ضع عنوان الإنتاج:

   ```text
   https://<your-vercel-domain>
   ```

2. **Redirect URLs**: أضف العناوين التالية، كل عنوان في سطر منفصل:

   ```text
   http://localhost:5173/
   http://localhost:5173/verify-email
   http://localhost:5173/reset-password
   https://<your-vercel-domain>/
   https://<your-vercel-domain>/verify-email
   https://<your-vercel-domain>/reset-password
   ```

3. اضغط **Save**.

   أضفنا الجذر `/` أيضًا لأن زر Google في التطبيق يستخدم `redirectTo` افتراضيًا إلى `/` (أو إلى `nextPath` الذي يمرره المستدعي)، بينما تأكيد البريد واستعادة كلمة المرور يستخدمان `/verify-email` و`/reset-password`. إذا أضفت لاحقًا مسارات أخرى كقيمة لـ `nextPath`، أضفها إلى القائمة نفسها.

### ماذا يحدث بعد تأكيد البريد؟

Supabase يتحقق من الرابط ثم يعيد التوجيه إلى أحد عناوينك أعلاه ويضيف إلى نهايته الـ hash:

```text
https://<your-vercel-domain>/verify-email#access_token=...&refresh_token=...&type=signup
```

وفي استعادة كلمة المرور:

```text
https://<your-vercel-domain>/reset-password#access_token=...&refresh_token=...&type=recovery
```

التطبيق يقرأ هذا الـ hash تلقائيًا عبر Supabase JS Client وينشئ الجلسة. لذلك:

- لا تحذف الـ hash من الرابط قبل أن يعالجه العميل.
- لا تعتمد على `?code=` أو query parameters فقط.
- تأكد أن مساري `/verify-email` و`/reset-password` موجودان في التطبيق قبل فتح الرابط.

> **مطابقة دقيقة:** أضف العناوين حرفيًا. الفرق بين `http` و`https`، أو بين `localhost` و`127.0.0.1`، أو في رقم المنفذ، يسبّب رفض إعادة التوجيه. لا تضع `/` زائدة في نهاية العنوان إلا إذا كان التطبيق يستخدمها فعلًا.

إذا كنت تستخدم Vercel Preview Deployments، فأضف عناوين الـ preview التي تحتاجها أيضًا، أو نمطًا آمنًا يغطيها. لا تفتح `*` على كل النطاقات في الإنتاج.

---

## 5) إعداد Google OAuth خطوة بخطوة

### في Google Cloud Console

1. افتح <https://console.cloud.google.com> وأنشئ مشروعًا جديدًا (أو اختر مشروعًا موجودًا).
2. من **APIs & Services → OAuth consent screen**:
   - اختر **External**.
   - أدخل اسم التطبيق، وبريد الدعم، وبريد جهة الاتصال.
   - أضف النطاقات (Scopes): `.../auth/userinfo.email` و`.../auth/userinfo.profile` و`openid`.
   - أضف حساباتك في **Test users** أثناء التطوير.
   - انشر التطبيق (Publish) قبل الإنتاج، وإلا فلن يسجّل الدخول إلا مستخدمو الاختبار.
3. من **APIs & Services → Credentials → Create credentials → OAuth client ID**:
   - Application type: **Web application**.
   - **Authorized JavaScript origins**:

     ```text
     http://localhost:5173
     https://<your-vercel-domain>
     ```

     لا تضع مسارًا أو `/` في نهاية الأصل.

   - **Authorized redirect URIs**:

     ```text
     https://<project-ref>.supabase.co/auth/v1/callback
     ```

     هذا هو العنوان الوحيد المطلوب لـ Supabase، ويجب أن يطابق تمامًا.
4. اضغط **Create** وانسخ **Client ID** و**Client Secret**.

### في Supabase

5. افتح **Authentication → Providers → Google**.
6. فعّل **Enable Google provider**.
7. الصق **Client ID** و**Client Secret**، ثم اضغط **Save**.
8. ارجع إلى **Authentication → URL Configuration** وأضف نفس عناوين التطبيق من القسم 4 (بما فيها الجذر `/`) مرة أخرى إن لم تكن موجودة.
9. جرّب زر **Continue with Google** من التطبيق.

> إذا تغيّر عنوان Vercel أو أضفت نطاقًا مخصصًا، حدّث **Authorized JavaScript origins** في Google و**Redirect URLs** في Supabase معًا.

---

## 6) متغيرات البيئة

### محليًا

أنشئ ملف `.env` في جذر المشروع:

```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-public-key>
```

- استخدم **anon public key** فقط.
- لا تضع `service_role` هنا.
- لا ترفع `.env` إلى Git، وتأكد أنه مستبعد في `.gitignore`.
- بعد أي تغيير في `.env` أعد تشغيل خادم التطوير:

  ```bash
  npm run dev
  ```

### على Vercel

1. افتح المشروع في Vercel.
2. **Project → Settings → Environment Variables**.
3. أضف المتغيّرين نفسيهما:

   | Name | Value | Environments |
   |---|---|---|
   | `VITE_SUPABASE_URL` | `https://<project-ref>.supabase.co` | Production + Preview |
   | `VITE_SUPABASE_ANON_KEY` | `<anon-public-key>` | Production + Preview |

4. احفظ، ثم أعد النشر (**Redeploy**).

> **مهم:** Vite يستبدل متغيّرات `VITE_` وقت البناء، وليس وقت التشغيل. لذلك تغيير متغيّر على Vercel لا يكفي؛ يجب إعادة بناء ونشر المشروع. كذلك لا تضع المفتاح في `vercel.json` أو في الكود.

إذا كانت المتغيّرات ناقصة، يعرض التطبيق شاشة إعداد واضحة بدل محاولة تسجيل دخول وهمية.

---

## 7) الأمان

- **RLS مفعّل** على `profiles` و`user_settings`، والسياسات تسمح للمستخدم المصادق فقط بقراءة/إنشاء/تحديث/حذف الصف الذي يملكه (`auth.uid() = id` أو `auth.uid() = user_id`).
- **bucket الصور** عام القراءة (لأن الصور تظهر في الواجهة)، لكن الإدراج والتحديث والحذف مسموح فقط إذا كان أول جزء من مسار الملف يساوي UUID المستخدم.
- **الجلسات** يديرها Supabase JS Client: يحفظ الجلسة ويجدّد الـ access token تلقائيًا عبر refresh token. مدة صلاحية الـ JWT الافتراضية ساعة واحدة، ويمكن تعديلها من **Authentication → Sessions**.
- **`service_role`** يبقى على الخادم فقط (Edge Functions أو سكربتات إدارية). لا يوضع في المتصفح ولا في `VITE_*`.
- التطبيق يرفض الإقلاع إذا اكتشف أن المفتاح يبدو كـ `service_role`، ويعرض شاشة إعداد بدل تنفيذ طلبات إدارية.
- استخدم **HTTPS** في الإنتاج. لا تعطّل **Confirm email** في الإنتاج.
- لا تسجّل روابط المصادقة الكاملة (التي تحتوي `access_token`) في أدوات التحليلات أو الـ console.
- إذا أردت تغيير كلمة مرور المستخدم أو حذفه إداريًا، استخدم لوحة Supabase أو خدمة خادمية بمفتاح `service_role`، وليس الواجهة العامة.

---

## 8) الاختبار

1. شغّل التطبيق محليًا:

   ```bash
   npm run dev
   ```

2. افتح `http://localhost:5173` وأنشئ حسابًا بالبريد وكلمة المرور.
3. افتح رسالة التأكيد واضغط الرابط. يجب أن تصل إلى `/verify-email#access_token=...` ثم تدخل الجلسة.
4. سجّل الخروج ثم سجّل الدخول بالحساب نفسه.
5. عدّل إعدادات في اللوحة (الاسم، اللغة، الأليرتات...)، ثم أعد تحميل الصفحة وتأكد من بقاء الإعدادات.
6. أنشئ حسابًا ثانيًا وتأكد أن كل حساب يرى إعداداته فقط.
7. جرّب **Forgot password**: يجب أن يصل رابط يعيدك إلى `/reset-password#access_token=...&type=recovery`، ثم عيّن كلمة مرور جديدة.
8. جرّب **Continue with Google**.
9. سجّل الخروج وتأكد من حذف الجلسة من الواجهة.

### ما الذي تتحقق منه في Supabase؟

- **Authentication → Users**: المستخدم موجود، `Email confirmed` صحيح، وآخر تسجيل دخول محدّث.
- **Authentication → Logs**: أحداث التسجيل والتأكيد وتسجيل الدخول، وأي أخطاء إرسال بريد.
- **Storage → avatars**: المجلد `avatars/<user-id>/` والملفات المرفوعة.
- استعلامات مفيدة من **SQL Editor** (تنفّذ بصلاحية إدارية، لذلك ترى كل الصفوف):

```sql
select id, email, email_confirmed_at, last_sign_in_at,
       raw_app_meta_data->>'provider' as provider
from auth.users
order by created_at desc;

select id, full_name, locale, created_at, updated_at
from public.profiles
order by created_at desc;

select user_id, updated_at, jsonb_pretty(data) as settings
from public.user_settings;
```

تذكّر أن هذه الاستعلامات الإدارية تتجاوز RLS؛ التطبيق نفسه لا يرى إلا صفوف المستخدم الحالي.

---

## 9) استكشاف الأخطاء

| العرض / الرسالة | السبب المحتمل | الحل |
|---|---|---|
| `Email not confirmed` | المستخدم لم يضغط رابط التأكيد، أو **Confirm email** مفعّل. | افتح رابط التأكيد، وتحقق من مجلد Spam. في التطوير فقط يمكنك تأكيد المستخدم من **Users → ⋯ → Confirm email**. لا تعطّل التأكيد في الإنتاج. |
| `Email link is invalid or has expired` | الرابط استُخدم سابقًا أو انتهت صلاحيته. | اطلب رسالة جديدة من شاشة تسجيل الدخول، وتأكد أن **Site URL** و**Redirect URLs** صحيحة. |
| خطأ `redirect mismatch` أو رفض العودة إلى التطبيق | العنوان غير مسجّل حرفيًا، أو اختلاف `http/https` أو `localhost/127.0.0.1` أو المنفذ. | أضف العنوان الدقيق إلى **Authentication → URL Configuration → Redirect URLs**، وتحقق من **Site URL**. |
| `redirect_uri_mismatch` من Google | **Authorized redirect URI** في Google لا يطابق `https://<project-ref>.supabase.co/auth/v1/callback` تمامًا، أو أصل JavaScript خاطئ. | صحّح الـ URI، وتأكد أن الأصل بلا مسار، وانتظر دقائق ثم أعد المحاولة. |
| رسائل لا تصل أو نطاق محجوب | استخدام SMTP الافتراضي، أو نطاق مرسل غير موثّق، أو رفض من مزوّد البريد. | أضف SMTP مخصصًا، ووثّق النطاق (SPF/DKIM)، وتحقق من **Authentication → Logs**. |
| `over_email_send_rate_limit` أو `rate limit exceeded` | تجاوز حد إرسال البريد (الافتراضي رسالتان في الساعة). | انتظر، أو استخدم SMTP مخصصًا، أو ارفع الحدود من **Authentication → Rate Limits**. |
| `Invalid API key` أو شاشة إعداد | `VITE_SUPABASE_URL` أو `VITE_SUPABASE_ANON_KEY` ناقص/خاطئ، أو لم يُعد البناء. | صحّح `.env` وأعد تشغيل `npm run dev`، أو أعد نشر Vercel بعد تعديل المتغيّرات. |
| `permission denied` أو 401 عند قراءة الإعدادات | لا توجد جلسة، أو RLS تمنع الصف، أو `user_id` لا يطابق `auth.uid()`. | تأكد من تسجيل الدخول، ومن أن الـ migration يعمل، ومن إرسال `user_id` الصحيح عند الـ upsert. |
| `Database error saving new user` | فشل trigger إنشاء الـ profile، غالبًا بسبب صلاحيات أو جدول مفقود. | تحقق من تنفيذ الـ migration كاملًا، وراجع **Logs** ورسالة الخطأ، ثم أعد تشغيل الملف (آمن). |
| إشعار `storage setup skipped` | تعذّر إنشاء bucket `avatars` أو سياسات التخزين (مخطط `storage` غير متاح أو صلاحيات غير كافية). | أعد تنفيذ قسم التخزين بصلاحية إدارية، أو أنشئ bucket `avatars` والسياسات يدويًا. باقي جداول المصادقة تعمل. |

---

# English Setup Guide

TIKSYRIA uses Supabase Auth for email/password sign-up, email verification, password reset, and Google OAuth. The browser talks to Supabase with the public **anon key**; every user's rows are protected by Row Level Security.

## 1. Create a Supabase project and copy the keys

1. Create a free project at <https://supabase.com>.
2. Choose an organization, project name, database password, and the region closest to your users.
3. Open **Project Settings → API** (or **Settings → API**) and copy:
   - **Project URL**, e.g. `https://abcdefghijklmnop.supabase.co`
   - **anon public key**

The subdomain `abcdefghijklmnop` is your **project-ref**.

> **Security warning:** never put the `service_role` key in the frontend, in a `VITE_*` variable, or in Vercel. It bypasses RLS and grants full database access. The `anon` key is public by design and safe in the browser **because RLS is enabled**.

## 2. Run the migration

### SQL Editor

1. Open **SQL Editor → New query**.
2. Paste the complete contents of `supabase/migrations/20260101000000_tiksyria_auth.sql`.
3. Click **Run**.

### Supabase CLI

```bash
supabase init   # only once, if this folder is not initialized yet
supabase link --project-ref <project-ref>
supabase db push
```

Skip `supabase init` if `supabase/config.toml` already exists. The migration is idempotent. It creates `public.profiles`, `public.user_settings`, owner-only RLS policies, the `handle_new_user()` and `set_updated_at()` trigger functions, and the public `avatars` bucket with owner-scoped write policies.

Verify RLS:

```sql
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in ('profiles', 'user_settings');
```

Both rows must show `rowsecurity = true`.

## 3. Enable email/password and email confirmation

1. Go to **Authentication → Providers → Email**.
2. Enable the email provider.
3. Enable **Confirm email**.
4. Save.

The built-in SMTP service is for testing only and is heavily rate-limited (two messages per hour by default). For production, configure a custom SMTP provider under **Authentication → SMTP Settings** (or **Project Settings → Auth → SMTP**).

| Provider | Host | Port | Username | Password |
|---|---|---|---|---|
| Resend | `smtp.resend.com` | `465` or `587` | `resend` | API key |
| SendGrid | `smtp.sendgrid.net` | `587` | `apikey` | API key |
| Amazon SES | `email-smtp.<region>.amazonaws.com` | `587` | SMTP username | SMTP password |

Verify your sending domain (SPF/DKIM) before going live.

## 4. Configure redirect URLs

Open **Authentication → URL Configuration**.

Set **Site URL** to:

```text
https://<your-vercel-domain>
```

Add these **Redirect URLs** (one per line):

```text
http://localhost:5173/
http://localhost:5173/verify-email
http://localhost:5173/reset-password
https://<your-vercel-domain>/
https://<your-vercel-domain>/verify-email
https://<your-vercel-domain>/reset-password
```

After confirmation or recovery, Supabase redirects to one of these URLs and appends a hash such as:

```text
#access_token=...&refresh_token=...&type=signup
#access_token=...&refresh_token=...&type=recovery
```

The Supabase JS client reads that hash and establishes the session. Keep the hash intact, make sure `/verify-email` and `/reset-password` exist, and match the URLs exactly: scheme, host, port, and path all matter.

The root URLs are included because the Google button uses `redirectTo` set to `/` by default (or to the `nextPath` supplied by the caller). Confirmation and recovery use `/verify-email` and `/reset-password`. Add any additional `nextPath` values you introduce later.

## 5. Set up Google OAuth

1. Create or select a project in <https://console.cloud.google.com>.
2. **APIs & Services → OAuth consent screen**: choose **External**, fill in the app name and contact emails, add the `openid`, `email`, and `profile` scopes, and add test users while developing. Publish the app for production.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID → Web application**.
4. **Authorized JavaScript origins**:

   ```text
   http://localhost:5173
   https://<your-vercel-domain>
   ```

5. **Authorized redirect URIs**:

   ```text
   https://<project-ref>.supabase.co/auth/v1/callback
   ```

6. Create the client and copy the **Client ID** and **Client Secret**.
7. In Supabase, open **Authentication → Providers → Google**, enable it, paste both values, and save.
8. In **Authentication → URL Configuration**, make sure all app redirect URLs from section 4 (including the root `/`) are present.
9. Test **Continue with Google**.

If the Vercel domain changes, update both the Google JavaScript origin and the Supabase redirect URLs.

## 6. Environment variables

Create `.env` in the project root:

```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-public-key>
```

Do not commit `.env`. Restart `npm run dev` after changing it.

On Vercel:

1. Open **Project → Settings → Environment Variables**.
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for **Production** and **Preview**.
3. Redeploy.

Vite inlines `VITE_*` values at build time, so changing an environment variable without redeploying has no effect. Never add `service_role` to any of these variables.

## 7. Security model

- RLS is enabled on `profiles` and `user_settings`; users can only select, insert, update, and delete their own rows.
- Avatar reads are public, but writes are restricted to `avatars/<auth.uid()>/...`.
- Supabase JS stores the session and refreshes the access token automatically. The default JWT lifetime is one hour (configurable under **Authentication → Sessions**).
- If the Supabase environment variables are missing, the app shows a clear setup screen instead of pretending that sign-in worked.
- Keep `service_role` server-side only, use HTTPS in production, and leave email confirmation enabled.
- The app refuses to boot if the supplied key looks like a `service_role` key and shows the setup screen instead.

## 8. Test checklist

1. Run `npm run dev` and open `http://localhost:5173`.
2. Sign up with email/password; open the confirmation email and follow the link to `/verify-email#access_token=...`.
3. Sign out, then sign back in.
4. Change dashboard settings, reload, and confirm they persist.
5. Create a second account and verify that each account sees only its own settings.
6. Use **Forgot password**, open `/reset-password#access_token=...&type=recovery`, set a new password, and sign in.
7. Test Google sign-in.
8. Sign out and verify the session is cleared.

Check **Authentication → Users** (confirmed state, last sign-in), **Authentication → Logs** (auth events and email errors), and **Storage → avatars**. Useful SQL:

```sql
select id, email, email_confirmed_at, last_sign_in_at,
       raw_app_meta_data->>'provider' as provider
from auth.users
order by created_at desc;

select user_id, updated_at, jsonb_pretty(data) as settings
from public.user_settings;
```

## 9. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| `Email not confirmed` | The user has not clicked the confirmation link. | Open the link, check spam, or confirm the user manually from **Users → ⋯ → Confirm email** during development. Keep confirmation enabled in production. |
| `Email link is invalid or has expired` | The link was already used or has expired. | Request a new email and verify the Site URL and redirect URLs. |
| Redirect mismatch / invalid redirect | The URL is not allowlisted, or the scheme/host/port differs. | Add the exact URL under **Authentication → URL Configuration → Redirect URLs**. |
| `redirect_uri_mismatch` (Google) | The Google redirect URI is not exactly `https://<project-ref>.supabase.co/auth/v1/callback`. | Fix the URI, ensure JavaScript origins contain no path, wait a few minutes, and retry. |
| Email not delivered / domain blocked | Built-in SMTP limits, unverified sender domain, or provider rejection. | Configure custom SMTP, verify SPF/DKIM, and inspect **Authentication → Logs**. |
| `over_email_send_rate_limit` | The default email rate limit was exceeded. | Wait, configure custom SMTP, or raise the limit under **Authentication → Rate Limits**. |
| `Invalid API key` or setup screen | Missing/wrong `VITE_SUPABASE_*` values, or no rebuild after changing them. | Fix `.env` and restart the dev server, or update Vercel variables and redeploy. |
| `permission denied` / 401 | No session, RLS rejection, or a `user_id` that does not match `auth.uid()`. | Sign in again, verify the migration, and send the correct `user_id` on upsert. |
| `Database error saving new user` | The `handle_new_user` trigger failed. | Confirm the full migration ran, then inspect the database logs and retry. |
| `storage setup skipped` notice | The `avatars` bucket or storage policies could not be created (missing schema or insufficient privileges). | Re-run the storage section with an admin role, or create the `avatars` bucket and policies manually. The auth tables still work. |
