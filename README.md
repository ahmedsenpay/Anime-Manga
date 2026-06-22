# Platform — حالة المشروع وخطوات التشغيل

## ⚠️ حالة الكود — اقرأ هذا أولًا

**لم يُشغَّل أي جزء من هذا الكود فعليًا بعد.** كل الكود كُتب وروجع يدويًا
(بدون اتصال إنترنت بالبيئة التي بُني فيها)، بدون تنفيذ حقيقي لـ
`npm install`، `tsc`، `prisma generate`، أو أي اختبار. هذا يعني:

- من المتوقع وجود أخطاء صغيرة (typos، استيرادات ناقصة، تفاصيل types)
  ستظهر فقط عند أول تشغيل فعلي.
- `pnpm-lock.yaml` غير موجود بعد — أول `pnpm install`/`docker compose build`
  سيولّده. بعد أول build ناجح، **يجب commit الـ lockfile الناتج**.
- لم تُطبَّق أي migration فعليًا على أي قاعدة بيانات حقيقية.

**أول خطوة قبل أي شيء آخر:**
```bash
pnpm install
pnpm db:generate
npx tsc --noEmit -p apps/api   # يكشف أخطاء النوع قبل أي تشغيل
```

## ما المُنجز فعليًا

- 🔴 **خلل حرج اكتُشف وأُصلح بهذي المرحلة**: `BigInt.prototype.toJSON`
  غير مُعرَّف افتراضيًا بـ JavaScript، وكل حقول `viewCount` بالـ schema
  (Anime/Manga/Novel/Episode/MangaChapter/NovelChapter) نوعها BigInt.
  هذا كان يعني **كل** طلب GET لأي محتوى سيفشل فعليًا بـ 500 وقت
  التشغيل الحقيقي (JSON.stringify يرمي TypeError على BigInt بدون
  معالجة خاصة). الخلل لم يُكتشف بمراجعات الـ backend السابقة (كود
  ثابت يبدو سليمًا تمامًا)، بل أثناء كتابة أنواع TypeScript بـ
  apps/admin ولاحظت تعارض النوع المتوقع. أُصلح بـ `apps/api/src/main.ts`
  عبر `BigInt.prototype.toJSON` عالمي يحوّله لسلسلة نصية. **هذا مثال
  مباشر على سبب أهمية التشغيل الفعلي** (`npm install && tsc && تشغيل
  حقيقي`) — هذا النوع من الأخطاء لا يظهر بمراجعة الكود الثابتة مهما
  كانت دقيقة.
- ✅ Backend API كامل (NestJS) — كل الوحدات المخطط لها بـ Phase 1-3
- ✅ Prisma schema كاملة + تعديلات Phase 6 (trendingScore)
- ✅ أول BullMQ worker (مزامنة عدّادات، trending، SEO hits)
- ✅ Docker Compose + Dockerfiles
- ✅ `apps/web` — صفحات قائمة وتفاصيل لـ anime/manga/novel، قارئ مانجا
  (vertical scroll)، قارئ نوفيل (نص نظيف). تربط فعليًا بالـ backend
  الحقيقي (لا بيانات وهمية).
- ✅ **Video player** — يدعم MP4 مباشر، HLS (عبر hls.js، تحميل ديناميكي)،
  iframe embeds، اختيار سيرفر/جودة/لغة، auto-next episode، تحكم لوحة
  مفاتيح أساسي (مسافة = تشغيل/إيقاف، أسهم = تقديم/إرجاع 10 ثوانٍ)،
  واستئناف تشغيل محلي (localStorage). الرابط من صفحة تفاصيل الأنمي
  (`/anime/[slug]/watch/[episode]`) **يعمل الآن فعليًا** (كان معطّلًا
  بمرحلة سابقة).
- ⚠️ **DASH غير مُطبَّق فعليًا** — يظهر placeholder واضح بدل محاولة
  تشغيل فاشلة صامتة. يحتاج تكامل مكتبة `dash.js` بنفس نمط hls.js.
- ✅ **Auth UI** — تسجيل دخول/حساب جديد (`/login`, `/register`)،
  `AuthContext` يدير الحالة عبر التطبيق، تجديد تلقائي عند تحميل
  الصفحة لو التوكن منتهٍ، تسجيل خروج. أول زر فعلي يستخدم مسارًا
  محميًا بـ JWT (`BookmarkButton` بصفحة تفاصيل الأنمي) — يثبت أن
  السلسلة كاملة (تسجيل دخول → تخزين توكن → إرفاقه بطلب → قبوله
  بالـ backend) تعمل منطقيًا من البداية للنهاية.
- ⚠️ **قرار أمني صريح غير مناسب للإنتاج**: التوكنات مخزَّنة بـ
  `localStorage`، عرضة لهجمات XSS. البديل الأكثر أمانًا (HttpOnly
  cookies عبر Next.js route handlers) يتطلب بنية إضافية لم تُبنَ بعد.
  لا يجب استخدام هذا التصميم كما هو لأي نشر إنتاجي حقيقي بدون معالجة
  XSS شاملة أولًا (CSP صارمة، تعقيم كل محتوى مستخدم يُعرض كـ HTML).
- ⚠️ تجديد التوكن (`refresh`) يحدث فقط عند تحميل الصفحة، ليس استباقيًا
  قبل كل طلب — لو انتهت الجلسة أثناء الاستخدام الفعلي، الطلب التالي
  يفشل بـ 401 ويتطلب تسجيل دخول يدوي مجددًا (لا إعادة محاولة تلقائية).
- ❌ لا توجد بعد صفحة "نسيت كلمة المرور"، تحقق بريد إلكتروني، أو أي
  تدفق أمان إضافي (الـ backend نفسه لا يدعمها بعد أيضًا).
- ⚠️ **مزامنة تقدم المشاهدة مع الـ backend (WatchHistory عبر API) غير
  مُطبَّقة** بالـ player — الحفظ محلي فقط (localStorage) رغم وجود
  Auth UI الآن فعليًا؛ ربط الـ player بـ WatchHistory API لم يُنجز بعد
  كخطوة منفصلة.
- ⚠️ تكامل `hls.js` بـ `video-player.tsx` لم يُختبر فعليًا (لا تشغيل
  حقيقي بهذي البيئة) — مكتوب وفق توثيق المكتبة المعروف، يستحق تحققًا
  إضافيًا أول تشغيل فعلي.
- ✅ **`apps/admin`** — تطبيق Next.js منفصل بالكامل (منفذ 3001)، مصادقة
  منفصلة بفحص دور إضافي (`RequireAdminAuth`، أدوار `MODERATOR`/`EDITOR`/
  `ADMIN`/`SUPER_ADMIN` فقط). أول شاشة CRUD كاملة: إدارة Anime (قائمة،
  إنشاء، تعديل، حذف) — تستخدم فعليًا مسارات `@Roles()` المحمية بـ
  `AnimeController`.
- ⚠️ **قيد معروف بصفحة تعديل Anime**: `GET /anime/:id` غير موجود
  بالـ backend (المسار العام يجلب بـ `:slug` فقط). صفحة التعديل تجلب
  أول 50 عنصر من القائمة وتفلتر يدويًا — يفشل لو كان عدد الأنميات أكبر
  من 50 أو احتاج تعديل عنصر خارج هذا النطاق. الحل الصحيح (إضافة
  endpoint مخصص بالـ backend) لم يُنجز بهذي المرحلة، موثَّق بالكود.
- ⚠️ صفحات إدارة **Manga/Novel/Users/Badges/Sites/SEO Redirects غير
  مبنية بعد** بلوحة الإدارة — فقط Anime كنموذج أولي يثبت النمط.
- ⚠️ نفس قيود الأمان بـ Auth UI (localStorage بدل HttpOnly cookies)
  تنطبق هنا أيضًا، بمفاتيح تخزين منفصلة (`admin-auth:*`).
- ⚠️ **كود مكرر متعمَّد** بين `apps/web` و`apps/admin` (api-client،
  decode-token، أنماط auth context) — `packages/shared-types`/
  `packages/ui` المذكورة بهيكل Phase 1 لم تُبنَ بعد؛ توحيد هذا الكود
  المشترك تحسين مستقبلي منطقي.
- ❌ تخصيص الخط بقارئ النوفيل (مذكور بالمواصفة الأصلية) — القارئ
  الحالي بإعدادات ثابتة، التخصيص يحتاج 'use client' + حالة، لم يُبنَ بعد
- ❌ User dashboard، البحث، صفحات Auth (تسجيل دخول/حساب) — لا توجد
  أي واجهة لها حتى الآن رغم اكتمال الـ backend الخاص بها

## التشغيل المحلي

### الطريقة 1: Docker Compose (موصى بها)

```bash
cd infra
cp ../.env.example .env
# عدّل .env وضع قيم JWT_ACCESS_SECRET / JWT_REFRESH_SECRET حقيقية
docker compose up --build
```

- API: http://localhost:4000
- Web: http://localhost:3000
- Postgres: localhost:5432 (user: platform / pass: platform_dev_password — للتطوير فقط)
- Redis: localhost:6379

أول تشغيل سينفّذ خدمة `migrate` تلقائيًا قبل بدء `api`/`worker` (انظر
`depends_on: condition: service_completed_successfully` بـ
`docker-compose.yml`).

### الطريقة 2: تشغيل يدوي (بدون Docker)

يتطلب Postgres وRedis مُشغَّلين محليًا مسبقًا (أو عبر
`docker compose up postgres redis` فقط).

```bash
pnpm install
cp apps/api/.env.example apps/api/.env   # عدّل DATABASE_URL/REDIS_URL/JWT secrets
pnpm db:generate
pnpm --filter @platform/database migrate:dev
pnpm dev:api      # طرفية منفصلة
pnpm --filter @platform/api worker   # طرفية أخرى، لتشغيل الـ background worker
pnpm dev:web      # طرفية ثالثة
```

## قيود معروفة موثَّقة بالكود (راجعها قبل النشر الفعلي)

- `revokeAllForUser` و`SeoHitSyncProcessor` يستخدمان Redis `KEYS` بدل
  `SCAN` — مقبول لحجم بيانات متوسط، يحتاج تحسين قبل إنتاج كبير الحجم.
- `Notification.isRead` على الإعلانات العامة (site-wide) هو حقل واحد
  لكل السجل، وليس لكل مستخدم — قيد بالـ schema المعتمدة بالمرحلة 2،
  موثَّق بالكامل بـ `NotificationsService`.
- `TrendingCalculatorService` يستخدم `ratingCount` كتقريب لـ "completion
  rate" لعدم وجود عمود مخصص بالـ schema المعتمدة.
- `apps/web/src/middleware.ts` يتصل بـ NestJS API عبر HTTP لكل طلب صفحة
  (وليس اتصال Redis مباشر من الـ edge) — يطابق القرار المعماري المعتمد
  حرفيًا، لكنه ليس الحل الأسرع نظريًا الممكن.
- `next.config.ts` يسمح بأي نطاق صور خارجي (`hostname: '**'`) — مطابق
  للمتطلب المعتمد، لكن يُستحسن تضييقه لقائمة نطاقات معروفة قبل الإنتاج.
- **قيد حقيقي بـ Next.js**: متغيرات `NEXT_PUBLIC_*` تُضمَّن وقت الـ
  **build**، وليس وقت التشغيل (runtime). تمريرها كـ `environment` بـ
  `docker-compose.yml` لخدمة `web` **لن يُغيّر فعليًا** القيمة المُضمّنة
  بالصورة المبنية مسبقًا عبر `Dockerfile.web` — `docker compose build`
  يبني الصورة بمعزل عن متغيرات compose، فالقيم الافتراضية المكتوبة
  بـ `api-client.ts` (`http://localhost:4000`) هي ما سيُستخدم فعليًا
  ما لم تُمرَّر كـ `--build-arg` بـ Dockerfile.web نفسه (غير مُطبَّق
  حاليًا). هذا يعمل بشكل صحيح للتطوير المحلي (API فعليًا على
  localhost:4000) لكنه يحتاج تعديلًا حقيقيًا (build args) لأي نشر غير محلي.
- المشروع يستخدم **Next.js 15 / React 19** تحديدًا (لا 14) — `params`
  بصفحات App Router مكتوب كـ `Promise<{...}>` (نمط 15+)، و`next.config.ts`
  بصيغة `.ts` (يتطلب 15+). إن احتجت التراجع لـ Next.js 14 لأي سبب،
  يلزم تعديل كل استخدامات `await params` لتصبح كائنًا مباشرًا بدل Promise.

## الخطوات التالية المقترحة (لم تُنجز)

1. تشغيل فعلي + إصلاح أي خطأ يظهر بـ `tsc`/الاختبار
2. بناء صفحات `apps/web` الفعلية (anime/manga/novel listing + detail + player + reader)
3. بناء `apps/admin`
4. كتابة اختبارات (unit + e2e) — لا يوجد أي اختبار حتى الآن
