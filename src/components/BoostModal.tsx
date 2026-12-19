import { useEffect, useRef, useState } from 'react';
import {
  X,
  Check,
  Zap,
  ExternalLink,
  Timer,
  ShieldCheck,
  Wifi,
  Sun,
} from 'lucide-react';
import { PRESET_META, PRE_GAME_CHECKLIST } from '../data/defaults';
import { measureLatencySample, measureStableFps } from '../hooks/useFrameMonitor';
import type { BoostPreset, GameProfile, SessionRecord } from '../types';

interface BoostModalProps {
  isOpen: boolean;
  games: GameProfile[];
  initialGameId: string;
  activePreset: BoostPreset;
  checklistState: Record<string, boolean>;
  keepAwakeOnSession: boolean;
  isWakeLockSupported: boolean;
  isWakeLockActive: boolean;
  onRequestWakeLock: () => Promise<boolean>;
  onReleaseWakeLock: () => Promise<void>;
  onToggleCheck: (id: string) => void;
  onChangePreset: (preset: BoostPreset) => void;
  onSaveSession: (record: SessionRecord) => void;
  onClose: () => void;
}

type Stage = 'ready' | 'scanning' | 'active' | 'rate';

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function BoostModal({
  isOpen,
  games,
  initialGameId,
  activePreset,
  checklistState,
  keepAwakeOnSession,
  isWakeLockSupported,
  isWakeLockActive,
  onRequestWakeLock,
  onReleaseWakeLock,
  onToggleCheck,
  onChangePreset,
  onSaveSession,
  onClose,
}: BoostModalProps) {
  const [stage, setStage] = useState<Stage>('ready');
  const [selectedGameId, setSelectedGameId] = useState(initialGameId);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanStatus, setScanStatus] = useState('');
  const [measuredFps, setMeasuredFps] = useState<number | null>(null);
  const [measuredPing, setMeasuredPing] = useState<number | null>(null);
  const [jitterMs, setJitterMs] = useState<number | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [rating, setRating] = useState<'fluido' | 'aceptable' | 'tirones'>('fluido');

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedGameId(initialGameId);
      setStage('ready');
      setScanProgress(0);
      setScanStatus('');
      setElapsedSec(0);
      setMeasuredFps(null);
      setMeasuredPing(null);
      setJitterMs(null);
      setRating('fluido');
    } else if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, [isOpen, initialGameId]);

  useEffect(() => {
    if (stage !== 'active') return;
    timerRef.current = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [stage]);

  if (!isOpen) return null;

  const myGames = games.filter((g) => g.installed);
  const displayGames = myGames.length > 0 ? myGames : games;
  const game = displayGames.find((g) => g.id === selectedGameId) ?? displayGames[0];
  const presetInfo = PRESET_META[activePreset];
  const checkedCount = PRE_GAME_CHECKLIST.filter((i) => checklistState[i.id]).length;

  const runRealWarmupScan = async () => {
    setStage('scanning');
    setScanProgress(18);
    setScanStatus('Midiendo tasa real de pantalla...');

    const fpsResult = await measureStableFps(1200, 250);
    setMeasuredFps(fpsResult.avgFps);

    setScanProgress(62);
    setScanStatus('Comprobando latencia y jitter de red...');
    const pingResult = await measureLatencySample(3);
    setMeasuredPing(pingResult.avgMs);
    setJitterMs(pingResult.jitterMs);

    setScanProgress(88);
    if (keepAwakeOnSession && isWakeLockSupported) {
      setScanStatus('Activando pantalla activa durante sesión...');
      await onRequestWakeLock();
    } else {
      setScanStatus('Aplicando perfil recomendado...');
      await new Promise((r) => setTimeout(r, 200));
    }

    setScanProgress(100);
    setStage('active');
  };

  const handleFinishSession = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setStage('rate');
  };

  const handleSave = () => {
    const record: SessionRecord = {
      id: `sess-${Date.now()}`,
      gameId: game.id,
      gameName: game.name,
      preset: activePreset,
      durationSec: Math.max(elapsedSec, 1),
      avgPingMs: measuredPing,
      measuredFps,
      rating,
      timestamp: new Date().toISOString(),
    };
    onSaveSession(record);
    if (isWakeLockActive) {
      onReleaseWakeLock();
    }
    onClose();
  };

  const handleClose = () => {
    if (isWakeLockActive) {
      onReleaseWakeLock();
    }
    onClose();
  };

  const externalLaunchHref = game.launchUrl
    ? game.launchUrl
    : game.androidPackage
      ? `https://play.google.com/store/apps/details?id=${encodeURIComponent(game.androidPackage)}`
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Preparar sesión de juego"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-white/10 bg-[#13161B]">
        {/* Mobile grab handle */}
        <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-white/15 sm:hidden" />

        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4 sm:px-6">
          <h2 className="font-display text-lg font-semibold text-[#F1F3F5]">
            {stage === 'ready' && 'Preparar sesión'}
            {stage === 'scanning' && 'Comprobando equipo'}
            {stage === 'active' && 'Sesión en curso'}
            {stage === 'rate' && 'Guardar resultado'}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Cerrar"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-[#9AA3B0] hover:bg-white/5 hover:text-[#F1F3F5] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6">
          {stage === 'ready' && (
            <div className="space-y-5">
              <div>
                <label htmlFor="boost-game-select" className="block text-xs font-medium text-[#9AA3B0] mb-2">
                  Juego seleccionado
                </label>
                <select
                  id="boost-game-select"
                  value={game.id}
                  onChange={(e) => setSelectedGameId(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-white/10 bg-[#0B0D10] px-3.5 text-sm text-[#F1F3F5] focus:border-[#C6F432] focus:outline-none"
                >
                  {displayGames.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name} ({g.genre} · {g.targetFps} FPS)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-xs font-medium text-[#9AA3B0] mb-2">
                  Perfil para esta partida
                </span>
                <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#0B0D10] p-1">
                  {(['ultra_fluid', 'balanced', 'battery_saver'] as BoostPreset[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onChangePreset(key)}
                      className={`min-h-[40px] rounded-md px-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        activePreset === key
                          ? 'bg-[#1A1F27] text-[#C6F432]'
                          : 'text-[#9AA3B0] hover:text-[#F1F3F5]'
                      }`}
                    >
                      {PRESET_META[key].shortLabel}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-xs text-[#9AA3B0]">
                  {presetInfo.graphicsTip} · {presetInfo.effectsTip}
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-[#9AA3B0]">
                    Lista rápida previa
                  </span>
                  <span className="font-mono text-xs tabular-nums text-[#6E7785]">
                    {checkedCount}/{PRE_GAME_CHECKLIST.length}
                  </span>
                </div>
                <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#0B0D10]/60">
                  {PRE_GAME_CHECKLIST.map((item) => {
                    const checked = Boolean(checklistState[item.id]);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onToggleCheck(item.id)}
                        className="flex w-full min-h-[52px] items-center gap-3 px-4 py-3 text-left cursor-pointer hover:bg-white/[0.03] transition-colors"
                      >
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                            checked
                              ? 'border-[#C6F432] bg-[#C6F432] text-[#0B0D10]'
                              : 'border-white/20 bg-transparent'
                          }`}
                        >
                          {checked && <Check className="h-3.5 w-3.5" strokeWidth={2.5} />}
                        </span>
                        <div className="min-w-0">
                          <div className={`text-sm font-medium ${checked ? 'text-[#9AA3B0] line-through' : 'text-[#F1F3F5]'}`}>
                            {item.label}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={runRealWarmupScan}
                className="flex w-full min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#C6F432] px-5 text-sm font-semibold text-[#0B0D10] hover:bg-[#D3FA52] active:scale-[0.98] transition-all cursor-pointer"
              >
                <Zap className="h-4 w-4" strokeWidth={2.25} />
                <span>Medir equipo e iniciar</span>
              </button>
              <p className="text-center text-xs text-[#6E7785]">
                Comprueba fluidez de fotogramas y latencia real sin cerrar procesos del sistema de forma agresiva.
              </p>
            </div>
          )}

          {stage === 'scanning' && (
            <div className="py-6 space-y-6">
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-sm font-medium text-[#F1F3F5]">{scanStatus}</p>
                  <p className="mt-1 text-xs text-[#9AA3B0]">
                    Mantén esta pantalla visible durante un momento.
                  </p>
                </div>
                <span className="font-mono text-2xl font-semibold tabular-nums text-[#C6F432]">
                  {scanProgress}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#0B0D10]">
                <div
                  className="h-full bg-[#C6F432] transition-all duration-200"
                  style={{ width: `${scanProgress}%` }}
                />
              </div>
            </div>
          )}

          {stage === 'active' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#0B0D10] p-4">
                <div>
                  <div className="text-xs text-[#9AA3B0]">{game.name} · {presetInfo.label}</div>
                  <div className="mt-1 flex items-center gap-2 font-mono text-3xl font-semibold tabular-nums text-[#F1F3F5]">
                    <Timer className="h-6 w-6 text-[#C6F432]" />
                    <span>{formatTimer(elapsedSec)}</span>
                  </div>
                </div>
                <div className="text-right font-mono text-xs tabular-nums space-y-1">
                  <div className="text-[#F1F3F5]">{measuredFps ?? '--'} FPS base</div>
                  <div className="text-[#9AA3B0]">
                    {measuredPing !== null ? `${measuredPing} ms ping` : 'Sin lectura'}
                    {jitterMs !== null ? ` · ±${jitterMs}` : ''}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="rounded-lg border border-white/[0.06] bg-[#1A1F27]/60 p-3">
                  <ShieldCheck className="h-4 w-4 text-[#C6F432] mb-1.5" />
                  <div className="text-[#F1F3F5] font-medium">
                    {isWakeLockActive ? 'Pantalla activa' : 'Modo normal'}
                  </div>
                  <div className="text-[#9AA3B0] mt-0.5">
                    {game.resolutionScale}% escala
                  </div>
                </div>
                <div className="rounded-lg border border-white/[0.06] bg-[#1A1F27]/60 p-3">
                  <Wifi className="h-4 w-4 text-[#C6F432] mb-1.5" />
                  <div className="text-[#F1F3F5] font-medium">
                    {measuredPing !== null && measuredPing < 70 ? 'Red estable' : 'Revisar red'}
                  </div>
                  <div className="text-[#9AA3B0] mt-0.5">
                    {measuredPing ?? '--'} ms
                  </div>
                </div>
                <div className="rounded-lg border border-white/[0.06] bg-[#1A1F27]/60 p-3">
                  <Sun className="h-4 w-4 text-[#C6F432] mb-1.5" />
                  <div className="text-[#F1F3F5] font-medium">Gráficos</div>
                  <div className="text-[#9AA3B0] mt-0.5">
                    {game.shadowsOff ? 'Sin sombras' : 'Estándar'}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-white/[0.08] bg-[#0B0D10]/60 p-4 text-xs text-[#9AA3B0] leading-relaxed">
                <span className="font-semibold text-[#F1F3F5]">Ajuste sugerido: </span>
                {game.notes}
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                {externalLaunchHref && (
                  <a
                    href={externalLaunchHref}
                    target="_blank"
                    rel="noreferrer"
                    className="flex flex-1 min-h-[46px] items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#1A1F27] px-4 text-sm font-medium text-[#F1F3F5] hover:bg-[#232933] transition-colors"
                  >
                    <ExternalLink className="h-4 w-4" />
                    <span>{game.launchUrl ? 'Abrir juego' : 'Ver en Play Store'}</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={handleFinishSession}
                  className="flex flex-1 min-h-[46px] items-center justify-center rounded-lg bg-[#C6F432] px-4 text-sm font-semibold text-[#0B0D10] hover:bg-[#D3FA52] transition-colors cursor-pointer"
                >
                  Finalizar sesión
                </button>
              </div>
            </div>
          )}

          {stage === 'rate' && (
            <div className="space-y-5">
              <p className="text-sm text-[#9AA3B0]">
                ¿Cómo funcionó <span className="text-[#F1F3F5] font-medium">{game.name}</span> con el perfil <span className="text-[#F1F3F5] font-medium">{presetInfo.label}</span>?
              </p>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'fluido', label: 'Fluido', desc: 'Estable' },
                  { id: 'aceptable', label: 'Aceptable', desc: 'Leves bajones' },
                  { id: 'tirones', label: 'Con tirones', desc: 'Bajar calidad' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setRating(opt.id as 'fluido' | 'aceptable' | 'tirones')}
                    className={`min-h-[64px] rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                      rating === opt.id
                        ? 'border-[#C6F432] bg-[#C6F432]/10 text-[#F1F3F5]'
                        : 'border-white/10 bg-[#0B0D10] text-[#9AA3B0] hover:text-[#F1F3F5]'
                    }`}
                  >
                    <div className="text-sm font-semibold">{opt.label}</div>
                    <div className="text-[11px] text-[#9AA3B0] mt-0.5">{opt.desc}</div>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleSave}
                className="w-full min-h-[48px] rounded-lg bg-[#C6F432] text-sm font-semibold text-[#0B0D10] hover:bg-[#D3FA52] transition-colors cursor-pointer"
              >
                Guardar en historial
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
