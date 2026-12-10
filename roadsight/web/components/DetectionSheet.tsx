'use client';

import { useState } from 'react';
import { Camera, Flag, Pencil, ShieldCheck, Ban } from 'lucide-react';
import { useT, useI18n } from '@/lib/i18n';
import { data } from '@/lib/data';
import { formatDateTime, formatConfidence } from '@/lib/format';
import type { Detection, Role } from '@/lib/domain';
import { Button, Modal, Notice } from './ui';
import { ClassLabel, ConfidenceChip, SeverityBadge, StatusBadge } from './Severity';

interface Props {
  detection: Detection | undefined;
  role: Role;
  onChanged: () => void;
}

/** Fiche détaillée d'une détection. Les actions dépendent du rôle ; l'API applique la règle réelle. */
export function DetectionSheet({ detection, role, onChanged }: Props) {
  const t = useT();
  const { lang } = useI18n();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  const [confirmReject, setConfirmReject] = useState(false);

  if (!detection) {
    return <p className="text-muted">{t('detailNone')}</p>;
  }

  const isAdmin = role === 'admin';
  const canDecide = isAdmin && detection.statut === 'a_valider';

  const decide = async (statut: 'valide' | 'rejete') => {
    setBusy(true);
    setMsg(null);
    try {
      await data.setStatus(detection.id, statut);
      setMsg({ tone: 'success', text: t('statusUpdated') });
      onChanged();
    } catch {
      setMsg({ tone: 'danger', text: t('statusError') });
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="grid gap-4" aria-labelledby="detail-title">
      <div className="grid aspect-video place-items-center rounded-card border border-edge bg-bg text-muted">
        <span className="flex items-center gap-2 text-sm"><Camera size={18} aria-hidden />{t('thumbMissing')}</span>
      </div>
      <p className="flex items-center gap-2 text-xs text-muted"><ShieldCheck size={14} aria-hidden />{t('blurred')}</p>

      <div>
        <h2 id="detail-title" className="text-xl font-semibold"><ClassLabel classe={detection.classe} /></h2>
        <div className="mt-2 flex flex-wrap gap-2">
          <SeverityBadge gravite={detection.gravite} />
          <StatusBadge statut={detection.statut} />
          <ConfidenceChip value={detection.confiance} />
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <dt className="text-muted">{t('detailRoute')}</dt>
        <dd className="font-medium">{detection.route ?? '—'}</dd>
        <dt className="text-muted">{t('detailPk')}</dt>
        <dd className="font-mono">{detection.pk ?? '—'}</dd>
        <dt className="text-muted">{t('detailTime')}</dt>
        <dd>{formatDateTime(detection.horodatage, lang)}</dd>
        <dt className="text-muted">{t('detailSpeed')}</dt>
        <dd className="tabular-nums">{detection.vitesse != null ? `${detection.vitesse} km/h` : t('unavailable')}</dd>
        <dt className="text-muted">{t('detailHeading')}</dt>
        <dd className="tabular-nums">{detection.cap != null ? `${detection.cap}°` : t('unavailable')}</dd>
        <dt className="text-muted">{t('detailConf')}</dt>
        <dd className="tabular-nums">{formatConfidence(detection.confiance)}</dd>
        <dt className="text-muted">{t('detailCoords')}</dt>
        <dd className="font-mono text-xs" dir="ltr">{detection.lat.toFixed(5)}, {detection.lon.toFixed(5)}</dd>
      </dl>

      {msg && <Notice tone={msg.tone === 'success' ? 'success' : 'danger'}>{msg.text}</Notice>}

      {isAdmin ? (
        <div className="grid gap-2">
          <Button variant="primary" disabled={!canDecide || busy} onClick={() => decide('valide')}>
            <ShieldCheck size={18} aria-hidden />{t('validate')}
          </Button>
          <Button variant="danger" disabled={!canDecide || busy} onClick={() => setConfirmReject(true)}>
            <Ban size={18} aria-hidden />{t('reject')}
          </Button>
          <Button variant="secondary" disabled title={t('notAvailableApi')}>
            <Pencil size={18} aria-hidden />{t('correct')}
            <span className="sr-only"> ({t('notAvailableApi')})</span>
          </Button>
          {!canDecide && detection.statut !== 'a_valider' && (
            <p className="text-sm text-muted">{t('readOnly')}</p>
          )}
        </div>
      ) : (
        <Button variant="secondary" disabled title={t('notAvailableApi')}>
          <Flag size={18} aria-hidden />{t('reportError')}
        </Button>
      )}

      <Modal
        open={confirmReject}
        onClose={() => setConfirmReject(false)}
        title={t('rejectTitle')}
        footer={
          <>
            <Button onClick={() => setConfirmReject(false)}>{t('cancel')}</Button>
            <Button
              variant="danger"
              onClick={() => { setConfirmReject(false); decide('rejete'); }}
            >
              {t('reject')}
            </Button>
          </>
        }
      >
        <p>{t('rejectBody')}</p>
      </Modal>
    </article>
  );
}
