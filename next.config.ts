import type { NextConfig } from 'next';

/**
 * remotePatterns بدل domains المهجور — يسمح بأي مضيف عبر https
 * لأن مصادر المحتوى المرخّص (وروابط الـ CDN الخاصة بها) ليست
 * معروفة مسبقًا بثبات؛ هذا أوسع مما يُنصح به عادة لتطبيق إنتاجي
 * نموذجي، لكنه مطابق صراحة للمتطلب المعتمد بـ Phase 1 ("dynamically
 * accept and optimize images from any external domain"). تضييق
 * هذا لقائمة نطاقات محددة لاحقًا (بعد معرفة شركاء الترخيص
 * الفعليين) خطوة أمان مستقبلية معقولة.
 */
const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ protocol: 'https', hostname: '**' }],
  },
};

export default nextConfig;
