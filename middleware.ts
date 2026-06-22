import { NextRequest, NextResponse } from 'next/server';

/**
 * يعمل عند الـ Edge (قبل أي رندر)، ويعترض كل طلب صفحة محتمل أن
 * يكون رابطًا قديمًا من قبل الهجرة. يستدعي endpoint داخلي بـ
 * NestJS API (`/seo-redirects/lookup`)، والذي بدوره يتحقق من
 * Redis أولًا (راجع SeoRedirectService.lookup) — لا اتصال مباشر
 * بـ Postgres من هذا الملف، تمامًا حسب القرار المعماري الأصلي
 * المعتمد بـ Phase 1 ("queries the ledger via Redis for extreme
 * speed").
 *
 * ملاحظة صريحة: هذا الملف مستقل تقنيًا ومكتوب وفق نمط Next.js
 * القياسي لإصدار Edge Middleware، لكن apps/web الكامل (بقية صفحات
 * الموقع، next.config.ts، إلخ) لم يُبنَ بعد بهذا المشروع — هذا
 * الملف وحده لا يكفي لتشغيل تطبيق Next.js فعلي بمعزل عن باقي
 * apps/web.
 */

const API_BASE_URL = process.env.INTERNAL_API_URL ?? 'http://localhost:4000';

// مسارات لا تحتاج فحص إعادة توجيه إطلاقًا — تفادي استدعاء الـ API
// لكل أصل ثابت (صورة، فونت، ملف Next.js داخلي).
const EXEMPT_PREFIXES = ['/_next', '/api', '/favicon.ico', '/robots.txt', '/sitemap.xml'];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (EXEMPT_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return NextResponse.next();
  }

  const siteDomain = request.headers.get('host') ?? '';

  let redirectInfo: { newPath: string; statusCode: number } | null = null;
  try {
    const lookupUrl = new URL('/seo-redirects/lookup', API_BASE_URL);
    lookupUrl.searchParams.set('path', pathname);

    const response = await fetch(lookupUrl, {
      headers: { 'X-Site-Domain': siteDomain },
      // لا cache هنا — Redis بالـ backend هو طبقة الـ cache
      // الفعلية، تكرار التخزين المؤقت بمستويين يعقّد إبطال الـ
      // cache دون فائدة حقيقية (lookup أصلًا سريع جدًا بفضل Redis).
      cache: 'no-store',
    });

    if (response.ok) {
      redirectInfo = await response.json();
    }
  } catch {
    // فشل الاتصال بالـ API لا يجب أن يُسقط الموقع بالكامل — يُكمل
    // الطلب بشكل طبيعي (المستخدم يحصل على 404 عادي بدل توجيه، أهون
    // من توقف الموقع كله لو الـ API كان مؤقتًا غير متاح).
    return NextResponse.next();
  }

  if (!redirectInfo) {
    return NextResponse.next();
  }

  const destination = request.nextUrl.clone();
  destination.pathname = redirectInfo.newPath;

  return NextResponse.redirect(destination, redirectInfo.statusCode);
}

export const config = {
  // يستثني الأصول الثابتة على مستوى الـ matcher نفسه أيضًا
  // (تحسين أداء إضافي فوق فحص EXEMPT_PREFIXES اليدوي) — يمنع
  // تشغيل الـ middleware من الأساس لهذي المسارات.
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
