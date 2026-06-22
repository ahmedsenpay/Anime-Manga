import { SetMetadata } from '@nestjs/common';
import { UserRole } from '@prisma/client';

export const ROLES_KEY = 'roles';

/**
 * يحدد الأدوار المسموح لها بالوصول لراوت/controller معين.
 * يُستخدم مع RolesGuard. مثال:
 *
 *   @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
 *   @Delete(':id')
 *   remove() { ... }
 */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
