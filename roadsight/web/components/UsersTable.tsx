'use client';

import { useState } from 'react';
import { useT } from '@/lib/i18n';
import { useAsync } from '@/lib/hooks';
import { data } from '@/lib/data';
import { ROLES, type Role, type UserRow } from '@/lib/domain';
import type { Dict } from '@/lib/dict';
import { Card, ErrorState, Modal, Notice, Skeleton, Button, PageHeader, Select } from './ui';

const ROLE_KEY: Record<Role, keyof Dict> = { conducteur: 'roleConducteur', admin: 'roleAdmin' };

export function UsersTable() {
  const t = useT();
  const users = useAsync(() => data.users(), []);
  const me = useAsync(() => data.me(), []);
  const [pending, setPending] = useState<{ user: UserRow; role: Role } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const confirmChange = async () => {
    if (!pending) return;
    setError(null);
    try {
      await data.setRole(pending.user.id, pending.role);
      setNotice(t('roleUpdated'));
      users.reload();
    } catch {
      setError(t('statusError'));
    } finally {
      setPending(null);
    }
  };

  return (
    <div className="grid gap-6">
      <PageHeader eyebrow={t('sectionSupervision')} title={t('usersTitle')} subtitle={t('usersSub')} />
      {notice && <Notice tone="success">{notice}</Notice>}
      {error && <Notice tone="danger">{error}</Notice>}
      {users.error && <ErrorState message={users.error} onRetry={users.reload} />}

      {users.loading && !users.data ? (
        <Skeleton className="h-64" />
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[640px] text-sm">
            <caption className="sr-only">{t('usersTitle')}</caption>
            <thead>
              <tr className="border-b border-edge text-muted">
                <th scope="col" className="px-4 py-3 text-start font-medium">{t('colName')}</th>
                <th scope="col" className="px-4 py-3 text-start font-medium">{t('colEmail')}</th>
                <th scope="col" className="px-4 py-3 text-start font-medium">{t('colRole')}</th>
              </tr>
            </thead>
            <tbody>
              {users.data?.map((u) => {
                const isMe = me.data?.id === u.id;
                return (
                  <tr key={u.id} className="border-b border-edge last:border-0">
                    <td className="px-4 py-3 font-medium">
                      {u.nom} {isMe && <span className="ms-2 rounded-full border border-edge px-2 text-xs">{t('you')}</span>}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs" dir="ltr">{u.email}</td>
                    <td className="px-4 py-3">
                      {isMe ? (
                        <span title={t('roleLocked')} className="text-muted">{t(ROLE_KEY[u.role])}</span>
                      ) : (
                        <>
                          <label className="sr-only" htmlFor={`role-${u.id}`}>{t('colRole')} — {u.nom}</label>
                          <Select
                            id={`role-${u.id}`}
                            value={u.role}
                            onChange={(e) => setPending({ user: u, role: e.target.value as Role })}
                            className="min-w-[180px]"
                          >
                            {ROLES.map((r) => <option key={r} value={r}>{t(ROLE_KEY[r])}</option>)}
                          </Select>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      <Modal
        open={pending !== null}
        onClose={() => setPending(null)}
        title={t('roleChangeTitle')}
        footer={
          <>
            <Button onClick={() => setPending(null)}>{t('cancel')}</Button>
            <Button variant="primary" onClick={confirmChange}>{t('confirm')}</Button>
          </>
        }
      >
        <p>{t('roleChangeBody', { nom: pending?.user.nom ?? '' })}</p>
      </Modal>
    </div>
  );
}
