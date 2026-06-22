import { Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';

/**
 * argon2id بدل bcrypt — مقاوم بشكل أفضل لهجمات GPU/ASIC وهو
 * التوصية الحالية لتجزئة كلمات المرور (OWASP). معزول في خدمة
 * مستقلة حتى يسهل تبديل الخوارزمية لاحقًا دون لمس AuthService.
 */
@Injectable()
export class PasswordService {
  private readonly hashOptions: argon2.Options = {
    type: argon2.argon2id,
    memoryCost: 19456, // 19 MiB، توصية OWASP الحالية
    timeCost: 2,
    parallelism: 1,
  };

  async hash(plainPassword: string): Promise<string> {
    return argon2.hash(plainPassword, this.hashOptions);
  }

  async verify(hash: string, plainPassword: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, plainPassword);
    } catch {
      // hash تالف أو بصيغة غير متوافقة — يُعامل كفشل تحقق
      return false;
    }
  }
}
