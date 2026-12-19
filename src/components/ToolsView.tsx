import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Wifi,
  Maximize2,
  HardDrive,
  Play,
  Square,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import { measureLatencySample, type FrameStats } from '../hooks/useFrameMonitor';
import { Sparkline } from './Sparkline';
import { PWAInstallButton } from './PWAInstallButton';
import type { DeviceInfo, UserPreferences } from '../types';

interface ToolsViewProps {
  device: DeviceInfo;
  preferences: UserPreferences;
  frameStats: FrameStats;
  isMonitoring: boolean;
  isWakeLockSupported: boolean;
  isWakeLockActive: boolean;
  onToggleMonitor: () => void;
  onRequestWakeLock: () => Promise<boolean>;
  onReleaseWakeLock: () => Promise<void>;
  onUpdatePrefs: (partial: Partial<UserPreferences>) => void;
  onRefreshStorage: () => Promise<void>;
  onClearHistory: () => void;
}

const SCALE_OPTIONS = [100, 85, 75, 65, 50] as const;

export function ToolsView({
  device,
  preferences,
  frameStats,
  isMonitoring,
  isWakeLockSupported,
  isWakeLockActive,
  onToggleMonitor,
  onRequestWakeLock,
  onReleaseWakeLock,
  onUpdatePrefs,
  onRefreshStorage,
  onClearHistory,
}: ToolsViewProps) {
  const [stressLoad, setStressLoad] = useState<0 | 120 | 320>(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pingResult, setPingResult] = useState<{
    samples: number[];
    avgMs: number;
    minMs: number;
    maxMs: number;
    jitterMs: number;
  } | null>(null);
  const [pingLoading, setPingLoading] = useState(false);
  const [selectedScale, setSelectedScale] = useState<number>(65);
  const [confirmClear, setConfirmClear] = useState(false);

  // Lightweight canvas stress test to measure real CPU/GPU draw stability
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || stressLoad === 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const particles = Array.from({ length: stressLoad }, (_, i) => ({
      x: (i * 37) % w,
      y: (i * 53) % h,
      vx: ((i % 7) - 3) * 0.9 || 0.8,
      vy: ((i % 5) - 2) * 0.9 || -0.7,
    }));

    let rafId = 0;
    const draw = () => {
      ctx.fillStyle = '#0B0D10';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#C6F432';
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
        ctx.fillRect(p.x, p.y, 4, 4);
      }
      rafId = requestAnimationFrame(draw);
    };
    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [stressLoad]);

  const runPingTest = async () => {
    setPingLoading(true);
    const result = await measureLatencySample(5);
    setPingResult(result);
    setPingLoading(false);
  };

  const nativeW = Math.round(device.screenWidth * device.dpr);
  const nativeH = Math.round(device.screenHeight * device.dpr);
  const nativePixels = nativeW * nativeH;
  const scaledW = Math.round(nativeW * (selectedScale / 100));
  const scaledH = Math.round(nativeH * (selectedScale / 100));
  const scaledPixels = scaledW * scaledH;
  const savedPct = Math.round(((nativePixels - scaledPixels) / Math.max(1, nativePixels)) * 100);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F1F3F5]">
          Herramientas y ajustes
        </h1>
        <p className="mt-1 text-sm text-[#9AA3B0]">
          Pruebas reales de fluidez, latencia de red, carga de pantalla y control de modo ligero.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 1. Real FPS & Canvas Load Test */}
        <section className="flex flex-col rounded-2xl border border-white/[0.08] bg-[#13161B]/82 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <Activity className="mt-0.5 h-5 w-5 text-[#C6F432] shrink-0" />
              <div>
                <h2 className="font-display text-lg font-semibold text-[#F1F3F5]">
                  Monitor de FPS y carga
                </h2>
                <p className="text-xs text-[#9AA3B0] mt-0.5">
                  Pantalla ~{frameStats.detectedHz} Hz · Mide caídas del navegador con carga visual.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleMonitor}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/10 bg-[#1A1F27] px-3 text-xs font-medium text-[#F1F3F5] hover:bg-[#232933] cursor-pointer whitespace-nowrap shrink-0"
            >
              {isMonitoring ? (
                <>
                  <Square className="h-3.5 w-3.5" />
                  <span>Detener</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  <span>Iniciar</span>
                </>
              )}
            </button>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-3 text-xs">
            <div className="rounded-lg bg-[#0B0D10] p-3 border border-white/[0.06]">
              <div className="text-[#6E7785]">Promedio</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#F1F3F5]">
                {frameStats.avgFps || '--'}
              </div>
            </div>
            <div className="rounded-lg bg-[#0B0D10] p-3 border border-white/[0.06]">
              <div className="text-[#6E7785]">Mínimo</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#F1F3F5]">
                {frameStats.minFps || '--'}
              </div>
            </div>
            <div className="rounded-lg bg-[#0B0D10] p-3 border border-white/[0.06]">
              <div className="text-[#6E7785]">Estabilidad</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#C6F432]">
                {frameStats.avgFps ? `${frameStats.stabilityPct}%` : '--'}
              </div>
            </div>
          </div>

          <div className="mt-4 rounded-xl bg-[#0B0D10] p-3 border border-white/[0.06]">
            {stressLoad > 0 ? (
              <canvas
                ref={canvasRef}
                width={320}
                height={96}
                className="h-24 w-full rounded"
              />
            ) : (
              <Sparkline
                values={frameStats.history}
                max={frameStats.detectedHz}
                height={96}
              />
            )}
          </div>

          <div className="mt-4 space-y-2">
            <span className="block text-xs text-[#9AA3B0]">Carga visual de prueba</span>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#0B0D10] p-1">
              {[
                { val: 0 as const, label: 'Reposo' },
                { val: 120 as const, label: 'Media' },
                { val: 320 as const, label: 'Alta' },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => {
                    setStressLoad(opt.val);
                    if (!isMonitoring) onToggleMonitor();
                  }}
                  className={`min-h-[40px] rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    stressLoad === opt.val
                      ? 'bg-[#1A1F27] text-[#C6F432]'
                      : 'text-[#9AA3B0] hover:text-[#F1F3F5]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 2. Real Latency / Jitter Probe */}
        <section className="flex flex-col rounded-2xl border border-white/[0.08] bg-[#13161B]/82 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <Wifi className="mt-0.5 h-5 w-5 text-[#C6F432] shrink-0" />
              <div>
                <h2 className="font-display text-lg font-semibold text-[#F1F3F5]">
                  Test de latencia y jitter
                </h2>
                <p className="text-xs text-[#9AA3B0] mt-0.5">
                  Envía 5 peticiones ligeras para detectar variaciones de red antes de entrar a partida.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-3 text-xs">
            <div className="rounded-lg bg-[#0B0D10] p-3 border border-white/[0.06]">
              <div className="text-[#6E7785]">Ping medio</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#F1F3F5]">
                {pingResult ? `${pingResult.avgMs}` : '--'}
                <span className="ml-0.5 text-xs text-[#6E7785]">ms</span>
              </div>
            </div>
            <div className="rounded-lg bg-[#0B0D10] p-3 border border-white/[0.06]">
              <div className="text-[#6E7785]">Jitter</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#F1F3F5]">
                {pingResult ? `±${pingResult.jitterMs}` : '--'}
              </div>
            </div>
            <div className="rounded-lg bg-[#0B0D10] p-3 border border-white/[0.06]">
              <div className="text-[#6E7785]">Red</div>
              <div className="mt-1 font-mono text-lg font-semibold uppercase text-[#F1F3F5]">
                {device.isOnline ? (device.effectiveType ?? 'OK') : 'OFF'}
              </div>
            </div>
          </div>

          <div className="mt-4 flex-1 rounded-xl border border-white/[0.06] bg-[#0B0D10] p-4 flex flex-col justify-between min-h-[112px]">
            {pingResult ? (
              <>
                <div className="flex items-end gap-2 h-14">
                  {pingResult.samples.map((ms, i) => {
                    const max = Math.max(100, pingResult.maxMs);
                    const pct = Math.max(18, Math.round((ms / max) * 100));
                    return (
                      <div key={i} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                        <div
                          className={`w-full rounded-t ${
                            ms < 80 ? 'bg-[#C6F432]' : ms < 160 ? 'bg-[#F59E0B]' : 'bg-[#F87171]'
                          }`}
                          style={{ height: `${pct}%` }}
                        />
                        <span className="font-mono text-[10px] tabular-nums text-[#9AA3B0]">
                          {ms}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <p className="mt-3 text-xs text-[#9AA3B0]">
                  Rango: {pingResult.minMs}–{pingResult.maxMs} ms ·{' '}
                  <span
                    className={
                      pingResult.jitterMs < 25 ? 'text-[#4ADE80]' : 'text-[#F59E0B]'
                    }
                  >
                    {pingResult.jitterMs < 25
                      ? 'Conexión estable para juego competitivo'
                      : 'Variación alta; acércate al router o pausa descargas'}
                  </span>
                </p>
              </>
            ) : (
              <p className="my-auto text-center text-xs text-[#6E7785]">
                Pulsa Probar latencia para medir el tiempo de respuesta real de tu conexión.
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={pingLoading || !device.isOnline}
            onClick={runPingTest}
            className="mt-4 flex w-full min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#C6F432] text-sm font-semibold text-[#0B0D10] hover:bg-[#D3FA52] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${pingLoading ? 'animate-spin' : ''}`} />
            <span>{pingLoading ? 'Midiendo...' : 'Probar latencia'}</span>
          </button>
        </section>

        {/* 3. Resolution / GPU Load Calculator */}
        <section className="rounded-2xl border border-white/[0.08] bg-[#13161B]/82 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <Maximize2 className="mt-0.5 h-5 w-5 text-[#C6F432] shrink-0" />
            <div>
              <h2 className="font-display text-lg font-semibold text-[#F1F3F5]">
                Calculadora de resolución
              </h2>
              <p className="text-xs text-[#9AA3B0] mt-0.5">
                Calcula cuántos píxeles ahorra tu GPU al bajar la escala dentro del juego.
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-5 gap-1 rounded-lg bg-[#0B0D10] p-1">
            {SCALE_OPTIONS.map((scale) => (
              <button
                key={scale}
                type="button"
                onClick={() => setSelectedScale(scale)}
                className={`min-h-[40px] rounded-md font-mono text-xs font-medium tabular-nums transition-colors cursor-pointer ${
                  selectedScale === scale
                    ? 'bg-[#1A1F27] text-[#C6F432]'
                    : 'text-[#9AA3B0] hover:text-[#F1F3F5]'
                }`}
              >
                {scale}%
              </button>
            ))}
          </div>

          <div className="mt-5 space-y-3 text-sm">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
              <span className="text-[#9AA3B0]">Resolución nativa</span>
              <span className="font-mono tabular-nums text-[#F1F3F5]">
                {nativeW} × {nativeH}
              </span>
            </div>
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
              <span className="text-[#9AA3B0]">Resolución objetivo ({selectedScale}%)</span>
              <span className="font-mono tabular-nums text-[#F1F3F5]">
                {scaledW} × {scaledH}
              </span>
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="text-[#9AA3B0]">Ahorro estimado de carga GPU</span>
              <span className="font-mono text-lg font-semibold tabular-nums text-[#C6F432]">
                -{savedPct}%
              </span>
            </div>
          </div>
          <p className="mt-4 text-xs text-[#6E7785] leading-relaxed">
            Bajar de 100% a 65% reduce más de la mitad de píxeles por cuadro, aliviando procesadores gráficos integrados como Mali-G52, Adreno 610 y PowerVR.
          </p>
        </section>

        {/* 4. Storage, Lite Preferences & PWA Install */}
        <section className="rounded-2xl border border-white/[0.08] bg-[#13161B]/82 p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <HardDrive className="mt-0.5 h-5 w-5 text-[#C6F432] shrink-0" />
              <div>
                <h2 className="font-display text-lg font-semibold text-[#F1F3F5]">
                  Preferencias y app ligera
                </h2>
                <p className="text-xs text-[#9AA3B0] mt-0.5">
                  Ajusta el perfil de tu equipo y gestiona los datos guardados.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRefreshStorage}
              aria-label="Actualizar almacenamiento"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-[#9AA3B0] hover:text-[#F1F3F5] cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-4 divide-y divide-white/[0.06]">
            {device.deviceMemoryGb === null && (
              <div className="flex items-center justify-between gap-3 pb-4">
                <div>
                  <div className="text-sm font-medium text-[#F1F3F5]">RAM de tu teléfono</div>
                  <div className="text-xs text-[#6E7785]">Tu navegador no reporta este dato</div>
                </div>
                <select
                  aria-label="RAM de tu teléfono"
                  value={preferences.manualRamGb}
                  onChange={(e) => onUpdatePrefs({ manualRamGb: Number(e.target.value) })}
                  className="min-h-[40px] rounded-lg border border-white/10 bg-[#0B0D10] px-3 text-xs font-medium text-[#F1F3F5]"
                >
                  <option value={2}>2 GB</option>
                  <option value={3}>3 GB</option>
                  <option value={4}>4 GB</option>
                  <option value={6}>6 GB</option>
                  <option value={8}>8 GB+</option>
                </select>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-1">
              <div>
                <div className="text-sm font-medium text-[#F1F3F5]">Animaciones ligeras</div>
                <div className="text-xs text-[#6E7785]">Reduce transiciones para ahorrar CPU</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.liteMotion}
                onClick={() => onUpdatePrefs({ liteMotion: !preferences.liteMotion })}
                className={`min-h-[34px] w-14 rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
                  preferences.liteMotion ? 'bg-[#C6F432]' : 'bg-[#262D38]'
                }`}
              >
                <span
                  className={`block h-6 w-6 rounded-full bg-[#0B0D10] transition-transform ${
                    preferences.liteMotion ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 pt-4">
              <div>
                <div className="text-sm font-medium text-[#F1F3F5]">Fondo de pantalla</div>
                <div className="text-xs text-[#6E7785]">Desactívalo para negro puro OLED</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.showWallpaper !== false}
                onClick={() => onUpdatePrefs({ showWallpaper: preferences.showWallpaper === false })}
                className={`min-h-[34px] w-14 rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
                  preferences.showWallpaper !== false ? 'bg-[#C6F432]' : 'bg-[#262D38]'
                }`}
              >
                <span
                  className={`block h-6 w-6 rounded-full bg-[#0B0D10] transition-transform ${
                    preferences.showWallpaper !== false ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 pt-4">
              <div>
                <div className="text-sm font-medium text-[#F1F3F5]">Mantener pantalla activa</div>
                <div className="text-xs text-[#6E7785]">
                  {isWakeLockSupported
                    ? isWakeLockActive
                      ? 'Activa ahora'
                      : 'Evita que se apague en sesión'
                    : 'No compatible en este navegador'}
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isWakeLockActive}
                disabled={!isWakeLockSupported}
                onClick={() => {
                  if (isWakeLockActive) onReleaseWakeLock();
                  else onRequestWakeLock();
                }}
                className={`min-h-[34px] w-14 rounded-full p-1 transition-colors cursor-pointer shrink-0 disabled:opacity-40 ${
                  isWakeLockActive ? 'bg-[#C6F432]' : 'bg-[#262D38]'
                }`}
              >
                <span
                  className={`block h-6 w-6 rounded-full bg-[#0B0D10] transition-transform ${
                    isWakeLockActive ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="pt-4 flex items-center justify-between gap-3 text-xs">
              <span className="text-[#9AA3B0]">Uso local de la app</span>
              <span className="font-mono tabular-nums text-[#F1F3F5]">
                {device.storageUsedMb !== null
                  ? `${device.storageUsedMb} MB${device.storageQuotaMb ? ` / ${device.storageQuotaMb} MB` : ''}`
                  : 'No reportado'}
              </span>
            </div>

            <div className="pt-4 space-y-3">
              <PWAInstallButton />
              <div>
                {confirmClear ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClearHistory();
                        setConfirmClear(false);
                      }}
                      className="min-h-[40px] rounded-lg bg-[#F87171]/15 px-3.5 text-xs font-semibold text-[#F87171] hover:bg-[#F87171]/25 cursor-pointer"
                    >
                      Confirmar limpieza
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="min-h-[40px] rounded-lg px-3 text-xs text-[#9AA3B0] hover:text-[#F1F3F5] cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="inline-flex min-h-[40px] items-center gap-2 text-xs font-medium text-[#9AA3B0] hover:text-[#F87171] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Borrar historial de sesiones</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
