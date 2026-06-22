/**
 * عميل API مركزي بسيط — كل استدعاء لـ NestJS backend يمر من هنا
 * بدل تكرار منطق fetch/headers/error-handling بكل صفحة.
 *
 * ملاحظة صريحة: لا يوجد بعد أي آلية لتمرير X-Site-Id فعليًا (نظام
 * تحديد الموقع الحالي بالواجهة لم يُبنَ بعد — هذا أول استهلاك حقيقي
 * للـ API من الـ frontend، بافتراض موقع واحد افتراضي مبدئيًا عبر
 * متغير بيئة). نظام اختيار/تبديل الموقع للواجهة المتعددة المستأجرين
 * خطوة مستقبلية منفصلة.
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
const DEFAULT_SITE_DOMAIN = process.env.NEXT_PUBLIC_SITE_DOMAIN ?? 'localhost:3000';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface ApiFetchOptions extends RequestInit {
  /** توكن JWT يُرفق كـ Authorization: Bearer — اختياري، للطلبات المحمية فقط. */
  accessToken?: string;
}

export async function apiFetch<T>(path: string, init?: ApiFetchOptions): Promise<T> {
  const { accessToken, ...rest } = init ?? {};
  // typeof window فحص حاسم هنا — هذا الملف يُستدعى من Server
  // Components (بناء الصفحة على السيرفر) ومن Client Components
  // (طلبات بعد تفاعل المستخدم) على حد سواء. next.revalidate خيار
  // خاص بـ fetch المُطعَّم من Next.js على السيرفر فقط؛ تمريره
  // لـ fetch العادي بالمتصفح بلا معنى وقد يولّد سلوكًا غير معرَّف.
  const isServer = typeof window === 'undefined';

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      'X-Site-Domain': DEFAULT_SITE_DOMAIN,
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...rest.headers,
    },
    ...(isServer ? { next: { revalidate: 60 } } : {}),
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({ message: response.statusText }));
    throw new ApiError(response.status, body.message ?? 'Request failed');
  }

  // 204 No Content (logout/logout-all بالـ backend) ليس له جسم JSON
  // قابل للتحليل — محاولة .json() عليه كانت سترمي خطأ تحليل صامت.
  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}
