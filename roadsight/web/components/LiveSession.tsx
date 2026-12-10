'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Battery, Camera, CameraOff, Gauge, MapPin, RefreshCw, Sun, Square, Volume2, VolumeX, Wifi, WifiOff } from 'lucide-react';
import { useT } from '@/lib/i18n';
import { data } from '@/lib/data';
import { demoDetector, type Detection2D, type Detector } from '@/lib/vision';
import { Button, Modal } from './ui';

type CamState = 'starting' | 'live' | 'denied' | 'unavailable' | 'insecure';

const GRAV_BG = { elevee: '#be123c', moyenne: '#f59e0b', faible: '#15803d' } as const;
const GRAV_TXT = { elevee: '#ffffff', moyenne: '#1c1f1b', faible: '#ffffff' } as const;

interface Props {
  id: number;
  soundOn: boolean;
  /** Détecteur branché. Par défaut : démonstration, en attendant le modèle IA. */
  detector?: Detector;
}

/**
 * Session de détection en direct.
 * - La caméra arrière est ouverte réellement (getUserMedia).
 * - Chaque image est envoyée au détecteur (lib/vision.ts) ; les cadres sont superposés.
 * - Aujourd'hui le détecteur est une démonstration ; le modèle IA remplacera `demoDetector`.
 */
export function LiveSession({ id, soundOn, detector = demoDetector }: Props) {
  const t = useT();
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lastBeep = useRef(0);
  const keySeq = useRef(0);

  const [cam, setCam] = useState<CamState>('starting');
  const [attempt, setAttempt] = useState(0);
  const [boxes, setBoxes] = useState<(Detection2D & { key: number })[]>([]);
  const [count, setCount] = useState(0);
  const [speed, setSpeed] = useState(42);
  const [online, setOnline] = useState(true);
  const [sound, setSound] = useState(soundOn);
  const [wake, setWake] = useState(false);
  const [confirmStop, setConfirmStop] = useState(false);
  const [stopping, setStopping] = useState(false);

  // 1. Ouverture de la caméra arrière.
  useEffect(() => {
    let cancelled = false;
    if (!window.isSecureContext) { setCam('insecure'); return; }
    if (!navigator.mediaDevices?.getUserMedia) { setCam('unavailable'); return; }
    setCam('starting');
    navigator.mediaDevices
      .getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
      .then((stream) => {
        if (cancelled) { stream.getTracks().forEach((tr) => tr.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {});
        }
        setCam('live');
      })
      .catch((err: DOMException) => {
        if (cancelled) return;
        setCam(err?.name === 'NotAllowedError' || err?.name === 'SecurityError' ? 'denied' : 'unavailable');
      });
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    };
  }, [attempt]);

  // 2. Boucle de détection : image réduite envoyée au détecteur (~8 images/s).
  useEffect(() => {
    if (cam !== 'live') return;
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 180;
    const ctx = canvas.getContext('2d');
    let busy = false;
    const iv = setInterval(async () => {
      if (busy) return;
      const v = videoRef.current;
      if (v && ctx && v.videoWidth > 0) ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
      busy = true;
      try {
        const found = await detector.detect(canvas);
        if (found.length) {
          setBoxes((b) => [...found.map((d) => ({ ...d, key: ++keySeq.current })), ...b].slice(0, 4));
          setCount((c) => c + found.length);
          if (sound && Date.now() - lastBeep.current > 3000) { lastBeep.current = Date.now(); beep(); }
        }
      } finally {
        busy = false;
      }
    }, 125);
    return () => clearInterval(iv);
  }, [cam, detector, sound]);

  // 3. Indicateurs : vitesse (simulée en attendant le GPS), réseau, écran actif.
  useEffect(() => {
    const iv = setInterval(() => setSpeed((s) => Math.max(15, Math.min(95, s + (Math.random() - 0.5) * 8))), 1500);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    addEventListener('online', update);
    addEventListener('offline', update);
    return () => { removeEventListener('online', update); removeEventListener('offline', update); };
  }, []);

  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    (async () => {
      try {
        const nav = navigator as Navigator & { wakeLock?: { request: (k: 'screen') => Promise<{ release: () => Promise<void> }> } };
        if (nav.wakeLock) { lock = await nav.wakeLock.request('screen'); setWake(true); }
      } catch { /* non supporté ou refusé */ }
    })();
    return () => { lock?.release().catch(() => {}); };
  }, []);

  const stop = async () => {
    setStopping(true);
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    try {
      await data.endSession(id, Math.round(count * 0.4 * 10) / 10);
    } finally {
      router.push('/driver/history');
      router.refresh();
    }
  };

  const camMessage: Record<Exclude<CamState, 'live'>, string> = {
    starting: t('camStarting'),
    denied: t('camDenied'),
    unavailable: t('camUnavailable'),
    insecure: t('camInsecure'),
  };

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-night text-white">
      <header className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-white/10 bg-night/80 px-4 py-3 text-base backdrop-blur-md" role="status" aria-live="polite">
        <span className="flex items-center gap-2 font-semibold">
          <span className="relative flex h-3 w-3" aria-hidden>
            <span className="rs-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 motion-reduce:hidden" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-rose-500" />
          </span>
          {t('liveRec')}
        </span>
        <span className="flex items-center gap-2"><MapPin size={18} aria-hidden />{t('liveGps')} {t('gpsOk')}</span>
        <span className="flex items-center gap-2 tabular-nums"><Gauge size={18} aria-hidden />{Math.round(speed)} {t('liveSpeed')}</span>
        <span className="flex items-center gap-2 tabular-nums"><Battery size={18} aria-hidden />{t('liveBattery')} 82 %</span>
        <span className="flex items-center gap-2">
          {online ? <Wifi size={18} aria-hidden /> : <WifiOff size={18} aria-hidden />}
          {online ? t('liveOnline') : t('liveOffline')}
        </span>
        {wake && <span className="flex items-center gap-2 text-white/70"><Sun size={16} aria-hidden />{t('liveWakeLock')}</span>}
        <button
          type="button"
          onClick={() => setSound((s) => !s)}
          aria-pressed={sound}
          aria-label={sound ? t('liveSoundOn') : t('liveSoundOff')}
          className="ms-auto grid min-h-[48px] min-w-[48px] place-items-center rounded-input border border-white/20 transition-colors hover:bg-white/10"
        >
          {sound ? <Volume2 size={22} aria-hidden /> : <VolumeX size={22} aria-hidden />}
        </button>
      </header>

      {!online && (
        <div className="bg-amber-400 px-4 py-2 text-center text-base font-semibold text-night">
          {t('liveQueued', { n: 0 })}
        </div>
      )}

      <div className="relative flex-1 overflow-hidden bg-black">
        {/* Flux caméra arrière */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          aria-label={t('liveCamera')}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${cam === 'live' ? 'opacity-100' : 'opacity-0'}`}
        />

        {cam !== 'live' && (
          <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_50%_40%,#1f3a2e,#0a1410_70%)] p-6 text-center">
            <div className="grid max-w-md justify-items-center gap-4">
              <span className="grid h-16 w-16 place-items-center rounded-full bg-white/10">
                {cam === 'starting' ? <Camera size={28} aria-hidden className="animate-pulse" /> : <CameraOff size={28} aria-hidden />}
              </span>
              <p className="text-lg text-white/90">{camMessage[cam]}</p>
              {(cam === 'denied' || cam === 'unavailable') && (
                <Button variant="secondary" size="lg" onClick={() => setAttempt((a) => a + 1)} className="border-white/30 bg-white/10 text-white hover:bg-white/20">
                  <RefreshCw size={18} aria-hidden />{t('camRetry')}
                </Button>
              )}
            </div>
          </div>
        )}

        {cam === 'live' && (
          <div className="absolute start-4 top-4 flex items-center gap-2 rounded-full bg-black/50 px-3 py-1.5 text-sm font-medium backdrop-blur">
            <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden />
            {t('camLive')} · {detector.name === 'demo' ? t('camDemoDetector') : detector.name}
          </div>
        )}

        {/* Cadres de détection */}
        {boxes.map((b, i) => (
          <div
            key={b.key}
            className="absolute rounded-[6px] border-[3px] transition-opacity duration-300"
            style={{
              left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%`,
              borderColor: GRAV_BG[b.gravite], opacity: i === 0 ? 1 : 0.5,
              boxShadow: `0 0 18px ${GRAV_BG[b.gravite]}66`,
            }}
          >
            <span
              className="absolute -top-8 start-0 whitespace-nowrap rounded-[6px] px-2 py-0.5 text-sm font-semibold"
              style={{ background: GRAV_BG[b.gravite], color: GRAV_TXT[b.gravite] }}
            >
              {t(`cls_${b.classe}` as const)} {b.score.toFixed(2)}
            </span>
          </div>
        ))}

        <p className="absolute bottom-4 start-4 rounded-full bg-black/50 px-3 py-1 text-lg font-semibold tabular-nums backdrop-blur">
          {t('liveDetections', { n: count })}
        </p>
      </div>

      <div className="p-4">
        <Button variant="danger" size="xl" onClick={() => setConfirmStop(true)} className="min-h-[88px] text-2xl">
          <Square size={24} aria-hidden fill="currentColor" />
          {t('liveStop')}
        </Button>
      </div>

      <Modal
        open={confirmStop}
        onClose={() => setConfirmStop(false)}
        title={t('liveStopTitle')}
        footer={
          <>
            <Button size="lg" onClick={() => setConfirmStop(false)}>{t('liveStopCancel')}</Button>
            <Button variant="danger" size="lg" loading={stopping} onClick={stop}>{t('liveStopConfirm')}</Button>
          </>
        }
      >
        <p>{t('liveStopBody')}</p>
      </Modal>
    </div>
  );
}

/** Bip court via Web Audio (aucun fichier audio à charger). */
function beep() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    o.frequency.value = 880;
    o.connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.12);
  } catch { /* audio indisponible */ }
}
