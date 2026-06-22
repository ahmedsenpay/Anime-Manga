import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

/**
 * إصلاح حرج: حقول viewCount بالـ schema (Anime/Manga/Novel/Episode/
 * MangaChapter/NovelChapter) نوعها BigInt. JSON.stringify (المستخدم
 * ضمنيًا من NestJS لكل استجابة) **يرمي TypeError فعليًا** عند
 * تسلسل أي كائن يحتوي BigInt بدون معالجة خاصة — هذا يعني كل طلب
 * GET لأي محتوى كان سيفشل بـ 500 وقت التشغيل الحقيقي، خلل لم يُكتشف
 * بمراجعة الـ backend نفسه بل لاحقًا أثناء كتابة أنواع TypeScript
 * بالـ admin frontend ولاحظت تعارض النوع.
 *
 * الحل القياسي: تعريف BigInt.prototype.toJSON عالميًا، يحوّل كل
 * BigInt تلقائيًا لسلسلة نصية عند التسلسل — متّسق مع النوع
 * `viewCount: string` المُفترَض بالـ frontend (BigInt كرقم خام لا
 * يصلح لـ JSON أصلًا، التحويل لسلسلة نصية هو الممارسة المعيارية).
 */
(BigInt.prototype as unknown as { toJSON: () => string }).toJSON = function () {
  return this.toString();
};

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,           // strips properties not defined in the DTO
      forbidNonWhitelisted: true, // rejects payloads containing unknown properties
      transform: true,            // applies @Type() coercions (e.g. ISO strings -> validated)
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  const port = process.env.PORT ?? 4000;
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`API listening on :${port}`);
}

bootstrap();
