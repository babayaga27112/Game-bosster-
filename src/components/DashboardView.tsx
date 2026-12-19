import {
  Play,
  Pause,
  Zap,
  ArrowRight,
  Cpu,
  Battery,
  BatteryCharging,
  Wifi,
  WifiOff,
  Monitor,
  Plus,
  Check,
} from 'lucide-react';
import { PRESET_META } from '../data/defaults';
import { GameArtwork } from './GameArtwork';
import { Sparkline } from './Sparkline';
import type {
  BoostPreset,
  DeviceInfo,
  GameProfile,
  SessionRecord,
  TabId,
} from '../types';
import type { FrameStats } from '../hooks/useFrameMonitor';

interface DashboardViewProps {
  device: DeviceInfo;
  manualRamGb: number;
  activePreset: BoostPreset;
  games: GameProfile[];
  sessions: SessionRecord[];
  frameStats: FrameStats;
  isMonitoring: boolean;
  completedGuideCount: number;
  totalGuideCount: number;
  onToggleMonitor: () => void;
  onSelectPreset: (preset: BoostPreset) => void;
  onOpenBoost: (gameId?: string) => void;
  onOpenPicker: () => void;
  onToggleInstalled: (gameId: string) => void;
  onNavigate: (tab: TabId) => void;
}

function formatDuration(sec: number): string {
  if (sec < 60) return `${sec} s`;
  const mins = Math.round(sec / 60);
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h} h ${m} min` : `${h} h`;
}

function formatRelativeDate(iso: string): string {
  const diffHours = Math.round((Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60));
  if (diffHours < 1) return 'Hace un momento';
  if (diffHours < 24) return `Hace ${diffHours} h`;
  const days = Math.round(diffHours / 24);
  return days === 1 ? 'Ayer' : `Hace ${days} días`;
}

export function DashboardView({
  device,
  manualRamGb,
  activePreset,
  games,
  sessions,
  frameStats,
  isMonitoring,
  completedGuideCount,
  totalGuideCount,
  onToggleMonitor,
  onSelectPreset,
  onOpenBoost,
  onOpenPicker,
  onToggleInstalled,
  onNavigate,
}: DashboardViewProps) {
  const effectiveRam = device.deviceMemoryGb ?? manualRamGb;
  const deviceTier =
    effectiveRam <= 2
      ? 'Gama básica'
      : effectiveRam <= 4
        ? 'Gama baja'
        : effectiveRam <= 6
          ? 'Gama media'
          : 'Gama alta';

  const physicalW = Math.round(device.screenWidth * device.dpr);
  const physicalH = Math.round(device.screenHeight * device.dpr);
  const megaPixels = ((physicalW * physicalH) / 1_000_000).toFixed(1);
  const activeMeta = PRESET_META[activePreset];

  const myGames = games.filter((g) => g.installed);
  const featuredGames = myGames.slice(0, 4);
  const quickPickGames = games.slice(0, 8);
  const batteryWarning =
    (device.batteryLevel !== null && device.batteryLevel <= 25) ||
    device.batteryCharging === true;

  return (
    <div className="space-y-10 sm:space-y-12">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between gap-6 py-2">
          <div className="space-y-4">
            <p className="text-xs font-medium text-[#9AA3B0]">
              {deviceTier} · {effectiveRam} GB RAM{device.deviceMemoryGb === null ? ' (manual)' : ''}
              {device.cores ? ` · ${device.cores} núcleos` : ''}
            </p>
            <h1 className="font-display text-[clamp(2rem,4vw,3.1rem)] font-bold leading-[1.08] tracking-tight text-[#F1F3F5] max-w-xl">
              Más estabilidad en cada partida sin saturar tu teléfono
            </h1>
            <p className="text-sm sm:text-base text-[#9AA3B0] leading-relaxed max-w-xl">
              Prepara tu equipo antes de abrir un juego, mide los FPS y el ping en tiempo real y aplica ajustes seguros de Android que sí funcionan en gama baja.
            </p>
          </div>

          <div className="space-y-4">
            {/* Segmented Preset Control */}
            <div className="max-w-md">
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#13161B]/82 p-1 border border-white/[0.08]">
                {(['ultra_fluid', 'balanced', 'battery_saver'] as BoostPreset[]).map((key) => {
                  const active = activePreset === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onSelectPreset(key)}
                      className={`min-h-[42px] rounded-lg px-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6F432] ${
                        active
                          ? 'bg-[#1F252E] text-[#C6F432]'
                          : 'text-[#9AA3B0] hover:text-[#F1F3F5]'
                      }`}
                    >
                      {PRESET_META[key].shortLabel}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2.5 text-xs text-[#9AA3B0]">
                {activeMeta.label}: {activeMeta.graphicsTip} · Escala {activeMeta.resolutionScale}% · {activeMeta.targetFps} FPS objetivo.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onOpenBoost()}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#C6F432] px-6 text-sm font-semibold text-[#0B0D10] hover:bg-[#D3FA52] active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
              >
                <Zap className="h-4 w-4" strokeWidth={2.25} />
                <span>Preparar partida</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('guide')}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium text-[#9AA3B0] hover:text-[#F1F3F5] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Guía sin root ({completedGuideCount}/{totalGuideCount})</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Live Frame Pacing Monitor Panel */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#13161B]/82 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F1F3F5]">
                Fluidez de pantalla
              </h2>
              <p className="mt-0.5 text-xs text-[#9AA3B0]">
                Pantalla ~{frameStats.detectedHz} Hz · Tasa del navegador
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleMonitor}
              aria-label={isMonitoring ? 'Pausar monitor de FPS' : 'Iniciar monitor de FPS'}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/10 bg-[#1A1F27] px-3 text-xs font-medium text-[#F1F3F5] hover:bg-[#232933] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {isMonitoring ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  <span>Pausar</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  <span>Medir</span>
                </>
              )}
            </button>
          </div>

          <div className="mt-5 flex items-baseline justify-between gap-3">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-5xl font-semibold tabular-nums tracking-tight text-[#F1F3F5]">
                {!frameStats.isWarmingUp && frameStats.avgFps > 0 ? frameStats.fps : '--'}
              </span>
              <span className="font-mono text-sm text-[#9AA3B0]">FPS</span>
            </div>
            {!frameStats.isWarmingUp && frameStats.minFps > 0 && (
              <span className="font-mono text-xs tabular-nums text-[#6E7785]">
                Rango {frameStats.minFps}–{frameStats.maxFps}
              </span>
            )}
          </div>

          <div className="mt-4 rounded-xl bg-[#0B0D10] p-3 border border-white/[0.06]">
            <Sparkline
              values={frameStats.history}
              max={frameStats.detectedHz}
              height={84}
            />
          </div>

          <div className="mt-4 grid grid-cols-3 gap-3 border-t border-white/[0.06] pt-4 text-xs">
            <div>
              <div className="text-[#6E7785]">Estabilidad</div>
              <div className="mt-0.5 font-mono text-sm font-medium tabular-nums text-[#F1F3F5]">
                {!frameStats.isWarmingUp && frameStats.avgFps > 0 ? `${frameStats.stabilityPct}%` : '--'}
              </div>
            </div>
            <div>
              <div className="text-[#6E7785]">Cuadro medio</div>
              <div className="mt-0.5 font-mono text-sm font-medium tabular-nums text-[#F1F3F5]">
                {frameStats.frameTimeMs > 0 ? `${frameStats.frameTimeMs} ms` : '--'}
              </div>
            </div>
            <div>
              <div className="text-[#6E7785]">Tirones</div>
              <div
                className={`mt-0.5 font-mono text-sm font-medium tabular-nums ${
                  frameStats.jankCount > 5 ? 'text-[#F59E0B]' : 'text-[#F1F3F5]'
                }`}
              >
                {frameStats.jankCount}
              </div>
            </div>
          </div>

          <p className="mt-3 text-[11px] text-[#6E7785] leading-relaxed">
            Promedio suavizado en ventana de 1 s. No lee FPS internos de otros juegos por seguridad de Android.
          </p>
        </div>
      </section>

      {/* Full-width 4-Column Hardware Readout Strip */}
      <section aria-label="Resumen del equipo" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-xl border border-white/[0.08] bg-[#13161B]/82 p-4 sm:p-5">
          <div className="flex items-center gap-2 text-xs text-[#9AA3B0]">
            <Cpu className="h-4 w-4 text-[#C6F432] shrink-0" strokeWidth={1.75} />
            <span>Memoria y CPU</span>
          </div>
          <div className="mt-2 font-mono text-xl sm:text-2xl font-semibold tabular-nums text-[#F1F3F5]">
            {effectiveRam} GB
          </div>
          <div className="mt-1 text-xs text-[#6E7785]">
            {device.cores ? `${device.cores} núcleos` : 'Núcleos no reportados'}
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#13161B]/82 p-4 sm:p-5">
          <div className="flex items-center gap-2 text-xs text-[#9AA3B0]">
            {device.batteryCharging ? (
              <BatteryCharging className="h-4 w-4 text-[#F59E0B] shrink-0" strokeWidth={1.75} />
            ) : (
              <Battery className="h-4 w-4 text-[#C6F432] shrink-0" strokeWidth={1.75} />
            )}
            <span>Batería</span>
          </div>
          <div className="mt-2 font-mono text-xl sm:text-2xl font-semibold tabular-nums text-[#F1F3F5]">
            {device.batteryLevel !== null ? `${device.batteryLevel}%` : 'N/D'}
          </div>
          <div className={`mt-1 text-xs ${batteryWarning ? 'text-[#F59E0B]' : 'text-[#6E7785]'}`}>
            {device.batteryCharging
              ? 'Cargando · más calor'
              : device.batteryLevel !== null && device.batteryLevel <= 25
                ? 'Nivel bajo · throttling'
                : device.batteryLevel !== null
                  ? 'Nivel adecuado'
                  : 'API no disponible'}
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#13161B]/82 p-4 sm:p-5">
          <div className="flex items-center gap-2 text-xs text-[#9AA3B0]">
            {device.isOnline ? (
              <Wifi className="h-4 w-4 text-[#C6F432] shrink-0" strokeWidth={1.75} />
            ) : (
              <WifiOff className="h-4 w-4 text-[#F87171] shrink-0" strokeWidth={1.75} />
            )}
            <span>Red actual</span>
          </div>
          <div className="mt-2 font-mono text-xl sm:text-2xl font-semibold tabular-nums text-[#F1F3F5]">
            {!device.isOnline
              ? 'Sin red'
              : device.rttMs !== null
                ? `${device.rttMs} ms`
                : device.effectiveType
                  ? device.effectiveType.toUpperCase()
                  : 'Activa'}
          </div>
          <div className="mt-1 text-xs text-[#6E7785]">
            {!device.isOnline
              ? 'Modo sin conexión'
              : device.downlinkMbps !== null
                ? `${device.downlinkMbps} Mbps est.`
                : 'Haz test en Herramientas'}
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-[#13161B]/82 p-4 sm:p-5">
          <div className="flex items-center gap-2 text-xs text-[#9AA3B0]">
            <Monitor className="h-4 w-4 text-[#C6F432] shrink-0" strokeWidth={1.75} />
            <span>Carga de pantalla</span>
          </div>
          <div className="mt-2 font-mono text-xl sm:text-2xl font-semibold tabular-nums text-[#F1F3F5]">
            {megaPixels} MP
          </div>
          <div className="mt-1 font-mono text-xs tabular-nums text-[#6E7785]">
            {physicalW}×{physicalH} px
          </div>
        </div>
      </section>

      {/* Quick Game Library (User's actual installed games) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#F1F3F5]">
              Mis juegos
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#9AA3B0]">
              {myGames.length > 0
                ? 'Toca uno de tus juegos para preparar tu equipo antes de abrirlo.'
                : 'Marca los juegos que tienes instalados para ver solo los tuyos aquí.'}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onOpenPicker}
              className="inline-flex min-h-[40px] items-center gap-1.5 text-xs sm:text-sm font-medium text-[#C6F432] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>{myGames.length > 0 ? 'Elegir juegos' : 'Ver lista completa'}</span>
            </button>
            {myGames.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('games')}
                className="inline-flex min-h-[40px] items-center gap-1.5 text-xs sm:text-sm font-medium text-[#9AA3B0] hover:text-[#F1F3F5] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Administrar ({myGames.length})</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {myGames.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#13161B]/82 p-5 sm:p-6 space-y-4">
            <p className="text-xs text-[#9AA3B0] leading-relaxed max-w-2xl">
              Por seguridad de Android el navegador no puede escanear tus apps. Toca los juegos que tienes instalados en tu teléfono:
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {quickPickGames.map((game) => (
                <button
                  key={game.id}
                  type="button"
                  onClick={() => onToggleInstalled(game.id)}
                  className="flex min-h-[48px] items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0B0D10] px-3.5 text-left text-xs sm:text-sm font-medium text-[#F1F3F5] hover:border-[#C6F432]/60 hover:bg-[#1A1F27] transition-colors cursor-pointer"
                >
                  <span className="truncate">{game.name}</span>
                  <Plus className="h-4 w-4 shrink-0 text-[#C6F432]" />
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onOpenPicker}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#C6F432] px-4 text-xs font-semibold text-[#0B0D10] hover:bg-[#D3FA52] transition-colors cursor-pointer"
              >
                <Check className="h-4 w-4" strokeWidth={2.5} />
                <span>Elegir de toda la lista o añadir otro</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
            {featuredGames.map((game) => (
              <button
                key={game.id}
                type="button"
                onClick={() => onOpenBoost(game.id)}
                className="group flex flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#13161B]/82 text-left transition-colors hover:border-[#C6F432]/40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6F432]"
              >
                <GameArtwork game={game} className="aspect-video w-full" />
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#F1F3F5]">
                      {game.name}
                    </h3>
                    <p className="mt-1 text-xs text-[#9AA3B0] tabular-nums">
                      {game.genre} · {game.targetFps} FPS · Escala {game.resolutionScale}%
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs font-medium text-[#C6F432]">
                    <span>Preparar sesión</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Recent Session Log */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#F1F3F5]">
              Historial reciente
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-[#9AA3B0]">
              Registro local de tus partidas para comparar qué perfil va mejor.
            </p>
          </div>
        </div>

        {sessions.length === 0 ? (
          <div className="rounded-xl border border-white/[0.08] bg-[#13161B]/82 p-6 text-center">
            <p className="text-sm text-[#9AA3B0]">
              Aún no hay sesiones guardadas. Pulsa Preparar partida para registrar tu primera prueba.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#13161B]/82">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b border-white/[0.08] text-xs text-[#6E7785]">
                <tr>
                  <th className="px-4 py-3 font-medium">Juego</th>
                  <th className="px-4 py-3 font-medium">Perfil</th>
                  <th className="px-4 py-3 font-medium text-right">Duración</th>
                  <th className="px-4 py-3 font-medium text-right">FPS base</th>
                  <th className="px-4 py-3 font-medium text-right">Ping</th>
                  <th className="px-4 py-3 font-medium text-right">Resultado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {sessions.slice(0, 6).map((s) => (
                  <tr key={s.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-[#F1F3F5]">{s.gameName}</div>
                      <div className="text-xs text-[#6E7785]">{formatRelativeDate(s.timestamp)}</div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#9AA3B0]">
                      {PRESET_META[s.preset].label}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-[#F1F3F5]">
                      {formatDuration(s.durationSec)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-[#F1F3F5]">
                      {s.measuredFps !== null ? s.measuredFps : '--'}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums text-[#9AA3B0]">
                      {s.avgPingMs !== null ? `${s.avgPingMs} ms` : '--'}
                    </td>
                    <td
                      className={`px-4 py-3.5 text-right text-xs font-medium ${
                        s.rating === 'fluido'
                          ? 'text-[#4ADE80]'
                          : s.rating === 'aceptable'
                            ? 'text-[#F59E0B]'
                            : 'text-[#F87171]'
                      }`}
                    >
                      {s.rating === 'fluido'
                        ? 'Fluido'
                        : s.rating === 'aceptable'
                          ? 'Aceptable'
                          : 'Con tirones'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
