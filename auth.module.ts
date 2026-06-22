import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { PasswordService } from './password.service';
import { TokenService } from './token.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';

@Module({
  imports: [
    // JwtModule مُسجَّل بدون secret افتراضي مشترك — كل من
    // access وrefresh يستخدمان secret مختلف، يُمرَّر صراحة عند كل
    // sign/verify في TokenService وJwtAuthGuard. هذا يمنع استخدام
    // refresh token كـ access token عرضيًا حتى لو تطابق الشكل.
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: () => ({}), // الإعدادات الفعلية تُمرَّر لكل عملية sign/verify على حدة
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    PasswordService,
    TokenService,
    // مُسجَّلان كـ APP_GUARD عالميًا: JwtAuthGuard يعمل أولًا
    // (يملأ req.user)، ثم RolesGuard يعتمد عليه. الترتيب في هذه
    // المصفوفة هو ترتيب التنفيذ الفعلي في Nest.
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
  exports: [AuthService, TokenService],
})
export class AuthModule {}
