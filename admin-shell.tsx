'use client';

import { RequireAdminAuth } from '@/lib/require-admin-auth';
import { Sidebar } from './sidebar';
import { DecodedAccessToken } from '@/lib/decode-token';

export function AdminShell({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles?: DecodedAccessToken['role'][];
}) {
  return (
    <RequireAdminAuth allowedRoles={allowedRoles}>
      <div style={{ display: 'flex' }}>
        <Sidebar />
        <div style={{ flex: 1, padding: '24px 32px', minWidth: 0 }}>{children}</div>
      </div>
    </RequireAdminAuth>
  );
}
