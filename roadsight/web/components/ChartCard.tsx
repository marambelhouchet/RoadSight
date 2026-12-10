'use client';

import { useState, type ReactNode } from 'react';
import { useT } from '@/lib/i18n';
import { Button, Card } from './ui';

export interface TableColumn { key: string; label: string; }

/** Graphique + alternative textuelle accessible (tableau masquable). */
export function ChartCard({
  title, children, columns, rows,
}: { title: string; children: ReactNode; columns: TableColumn[]; rows: Record<string, string | number>[] }) {
  const t = useT();
  const [showTable, setShowTable] = useState(false);
  return (
    <Card className="grid gap-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold">{title}</h3>
        <Button variant="ghost" size="md" onClick={() => setShowTable((s) => !s)} aria-expanded={showTable}>
          {showTable ? t('hideTable') : t('showTable')}
        </Button>
      </div>
      {showTable ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="sr-only">{title}</caption>
            <thead>
              <tr className="border-b border-edge text-start text-muted">
                {columns.map((c) => <th key={c.key} scope="col" className="py-2 pe-3 text-start font-medium">{c.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-b border-edge last:border-0">
                  {columns.map((c) => <td key={c.key} className="py-2 pe-3 tabular-nums">{r[c.key]}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="h-64 w-full" role="img" aria-label={title}>{children}</div>
      )}
    </Card>
  );
}
