'use client';

import { useMemo, useState } from 'react';
import { Icon } from '../ui/icon';
import { PageHeader } from '../ui/page-header';
import { RoleBadge } from '../ui/chips';
import { EmptyState, ErrorState, LoadingBlock } from '../ui/states';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { ApiError } from '@/lib/data/api';
import { useUsers } from '@/lib/data/hooks';
import { dataService } from '@/lib/data/service';
import { useIsPhone } from '@/lib/hooks/ui';
import { useLocale } from '@/lib/i18n/locale-provider';
import type { MessageKey } from '@/lib/i18n/messages';
import { ROLES, type AdminUser, type Role } from '@/lib/types';
import { cn } from '@/lib/utils';

type RoleFilter = Role | 'all';
type SortKey = 'nom' | 'role';
type SortState = { key: SortKey; direction: 'asc' | 'desc' };

const ROLE_FILTER_LABELS: Record<RoleFilter, MessageKey> = {
  all: 'users.filterAll',
  admin: 'users.filterAdmins',
  conducteur: 'users.filterDrivers',
};
const ROLE_FILTERS = Object.keys(ROLE_FILTER_LABELS) as RoleFilter[];

const AVATAR_TONES = [
  'bg-primary-container text-on-primary-container',
  'bg-secondary-container text-on-secondary-container',
  'bg-tertiary-container text-on-tertiary-container',
  'bg-success-container text-on-success-container',
  'bg-error-container text-on-error-container',
  'bg-surface-container-highest text-on-surface',
] as const;

function normalize(value: string): string {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

function initialsOf(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase();
}

function toneOf(name: string): string {
  const hash = [...name].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

function csvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

function failureKey(error: unknown): MessageKey {
  if (error instanceof ApiError && error.status === 400) return 'users.err400';
  if (error instanceof ApiError && error.status === 403) return 'users.err403';
  return 'users.updateFailed';
}

export function UsersPanel() {
  const { t, format } = useLocale();
  const users = useUsers();
  const isPhone = useIsPhone();

  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [sort, setSort] = useState<SortState>({ key: 'nom', direction: 'asc' });
  const [editing, setEditing] = useState<AdminUser | null>(null);
  const [draftRole, setDraftRole] = useState<Role>('conducteur');
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<MessageKey | null>(null);
  const [message, setMessage] = useState('');

  const everyone = users.data ?? [];
  const adminCount = everyone.filter((user) => user.role === 'admin').length;

  const visible = useMemo(() => {
    const needle = normalize(query.trim());
    const matches = everyone.filter(
      (user) =>
        (roleFilter === 'all' || user.role === roleFilter) &&
        (!needle || normalize(user.nom).includes(needle) || normalize(user.email).includes(needle)),
    );
    const sign = sort.direction === 'asc' ? 1 : -1;
    return [...matches].sort((a, b) => {
      const left = sort.key === 'nom' ? a.nom : `${a.role}`;
      const right = sort.key === 'nom' ? b.nom : `${b.role}`;
      return sign * left.localeCompare(right, 'fr');
    });
  }, [everyone, query, roleFilter, sort]);

  const lastAdminBlocked = editing !== null && editing.role === 'admin' && draftRole !== 'admin' && adminCount <= 1;
  const unchanged = editing !== null && draftRole === editing.role;

  function toggleSort(key: SortKey) {
    setSort((current) =>
      current.key === key
        ? { key, direction: current.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: 'asc' },
    );
  }

  function sortIcon(key: SortKey): string {
    if (sort.key !== key) return 'unfold_more';
    return sort.direction === 'asc' ? 'arrow_upward' : 'arrow_downward';
  }

  function ariaSort(key: SortKey): 'ascending' | 'descending' | 'none' {
    if (sort.key !== key) return 'none';
    return sort.direction === 'asc' ? 'ascending' : 'descending';
  }

  function resetFilters() {
    setQuery('');
    setRoleFilter('all');
  }

  function openEditor(user: AdminUser) {
    setEditing(user);
    setDraftRole(user.role);
    setConfirming(false);
    setFailure(null);
    setMessage('');
  }

  function closeEditor() {
    setEditing(null);
    setConfirming(false);
    setFailure(null);
  }

  async function saveRole() {
    if (!editing) return;
    const { id, nom } = editing;
    const nextRole = draftRole;
    const withNextRole = (list: AdminUser[] | undefined) =>
      list?.map((user) => (user.id === id ? { ...user, role: nextRole } : user));

    setSaving(true);
    setFailure(null);
    try {
      await users.mutate(
        async (current) => {
          await dataService.setUserRole(id, nextRole);
          return withNextRole(current);
        },
        { optimisticData: (current) => withNextRole(current) ?? [], rollbackOnError: true, revalidate: true },
      );
      setMessage(t('users.updated', { name: nom }));
      closeEditor();
    } catch (error) {
      setFailure(failureKey(error));
    } finally {
      setSaving(false);
    }
  }

  function exportUsers() {
    const rows = visible.map((user) => [user.nom, t(`role.${user.role}`)]);
    const csv = [[t('table.name'), t('table.role')], ...rows]
      .map((row) => row.map(csvCell).join(','))
      .join('\r\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'roadsight-utilisateurs.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const editingName = editing?.nom ?? '';

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader
        title={t('users.title')}
        subtitle={t('users.subtitle')}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            {users.data && (
              <span className="type-label tabular-nums text-on-surface-variant">
                {t('users.count', { n: format.number(everyone.length) })}
              </span>
            )}
            <Button variant="outline" size="sm" disabled={visible.length === 0} onClick={exportUsers}>
              <Icon name="download" size={20} />
              {t('users.export')}
            </Button>
          </div>
        }
      />

      <section role="note" className="flex items-center gap-2 rounded-xl bg-primary-container p-4 text-on-primary-container">
        <Icon name="lock" size={20} />
        <p className="type-label">{t('users.rule')}</p>
      </section>

      {isPhone && (
        <p role="note" className="type-label text-on-surface-variant">
          {t('users.phoneNotice')}
        </p>
      )}

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-2 md:max-w-md md:flex-1">
          <Label htmlFor="users-search" className="sr-only">
            {t('users.search')}
          </Label>
          <Input
            id="users-search"
            type="search"
            placeholder={t('users.search')}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <div role="group" aria-label={t('table.role')} className="flex flex-wrap gap-2">
          {ROLE_FILTERS.map((value) => {
            const active = roleFilter === value;
            return (
              <Button
                key={value}
                size="sm"
                variant={active ? 'default' : 'outline'}
                aria-pressed={active}
                onClick={() => setRoleFilter(value)}
              >
                {t(ROLE_FILTER_LABELS[value])}
              </Button>
            );
          })}
        </div>
      </div>

      {users.data && (
        <p role="status" className="type-label tabular-nums text-on-surface-variant">
          {t('users.result', { shown: format.number(visible.length), total: format.number(everyone.length) })}
        </p>
      )}
      <p role="status" aria-live="polite" className="sr-only">
        {message}
      </p>

      {users.error && <ErrorState onRetry={() => void users.mutate()} />}
      {!users.error && !users.data && <LoadingBlock lines={5} />}
      {users.data && visible.length === 0 && (
        <EmptyState icon="group" title={t('users.empty')}>
          <Button variant="outline" size="sm" onClick={resetFilters}>
            {t('users.reset')}
          </Button>
        </EmptyState>
      )}

      {users.data && visible.length > 0 && (
        <div className="overflow-x-auto rounded-xl bg-surface-container">
          <Table>
            <caption className="sr-only">{t('users.title')}</caption>
            <TableHeader>
              <TableRow>
                <TableHead aria-sort={ariaSort('nom')}>
                  <button
                    type="button"
                    onClick={() => toggleSort('nom')}
                    className="inline-flex items-center gap-1 rounded-md font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {t('table.name')}
                    <Icon name={sortIcon('nom')} size={16} />
                  </button>
                </TableHead>
                <TableHead scope="col">{t('table.email')}</TableHead>
                <TableHead aria-sort={ariaSort('role')}>
                  <button
                    type="button"
                    onClick={() => toggleSort('role')}
                    className="inline-flex items-center gap-1 rounded-md font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {t('table.role')}
                    <Icon name={sortIcon('role')} size={16} />
                  </button>
                </TableHead>
                <TableHead>
                  <span className="sr-only">{t('table.actions')}</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-3">
                      <span
                        aria-hidden="true"
                        className={cn(
                          'flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold',
                          toneOf(user.nom),
                        )}
                      >
                        {initialsOf(user.nom)}
                      </span>
                      <span className="type-body font-medium text-on-surface">{user.nom}</span>
                      {user.est_moi && (
                        <span className="type-label rounded-md bg-surface-container-highest px-2 py-0.5 text-on-surface-variant">
                          {t('users.you')}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <span dir="ltr" className="type-label break-all text-on-surface-variant">
                      {user.email}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <RoleBadge role={user.role} />
                      {user.est_moi && <Icon name="lock" size={16} />}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end">
                      {user.est_moi ? (
                        <Tooltip>
                          <TooltipTrigger render={<span tabIndex={0} className="inline-flex rounded-full" />}>
                            <Button variant="outline" size="sm" disabled aria-describedby={`locked-${user.id}`}>
                              <Icon name="lock" size={20} />
                              {t('users.change')}
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent id={`locked-${user.id}`}>{t('users.locked')}</TooltipContent>
                        </Tooltip>
                      ) : (
                        <Button variant="outline" size="sm" disabled={isPhone} onClick={() => openEditor(user)}>
                          <Icon name="edit" size={20} />
                          {t('users.change')}
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={editing !== null && !confirming} onOpenChange={(open) => !open && closeEditor()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('users.dialogTitle', { name: editingName })}</DialogTitle>
            <DialogDescription>{t('users.dialogBody')}</DialogDescription>
          </DialogHeader>
          {editing && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-2">
                <Label htmlFor="role-select">{t('table.role')}</Label>
                <Select value={draftRole} onValueChange={(value) => value && setDraftRole(value as Role)}>
                  <SelectTrigger id="role-select" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLES.map((role) => (
                      <SelectItem key={role} value={role}>
                        {t(`role.${role}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="type-label text-on-surface-variant">
                  {t(draftRole === 'admin' ? 'users.roleAdminDesc' : 'users.roleDriverDesc')}
                </p>
                <p className="type-label text-on-surface-variant">
                  {t('users.current', { role: t(`role.${editing.role}`) })}
                </p>
              </div>
              {lastAdminBlocked && (
                <p role="alert" className="type-label text-error">
                  {t('users.lastAdmin')}
                </p>
              )}
            </div>
          )}
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>{t('common.cancel')}</DialogClose>
            <Button disabled={!editing || unchanged || lastAdminBlocked} onClick={() => setConfirming(true)}>
              {t('users.continue')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={editing !== null && confirming}
        onOpenChange={(open) => !open && !saving && setConfirming(false)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('users.confirmTitle', { name: editingName })}</DialogTitle>
            <DialogDescription>
              {t(draftRole === 'admin' ? 'users.toAdmin' : 'users.toDriver', { name: editingName })}
            </DialogDescription>
          </DialogHeader>
          {failure && (
            <p role="alert" className="type-label text-error">
              {t(failure)}
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" disabled={saving} onClick={() => setConfirming(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant={draftRole === 'admin' ? 'default' : 'destructive'}
              disabled={saving}
              onClick={() => void saveRole()}
            >
              {t('users.confirmAction')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
