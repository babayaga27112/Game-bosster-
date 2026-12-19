import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import {
  ANDROID_GUIDE_STEPS,
  DEFAULT_PREFERENCES,
  INITIAL_GAMES,
  INITIAL_SESSIONS,
} from './data/defaults';
import { useLocalStorage } from './hooks/useLocalStorage';
import { useDeviceInfo, useWakeLock } from './hooks/useDeviceInfo';
import { useFrameMonitor } from './hooks/useFrameMonitor';
import { AppHeader } from './components/AppHeader';
import { DashboardView } from './components/DashboardView';
import { GamesView } from './components/GamesView';
import { ToolsView } from './components/ToolsView';
import { GuideView } from './components/GuideView';
import { BoostModal } from './components/BoostModal';
import { GamePickerModal } from './components/GamePickerModal';
import type {
  BoostPreset,
  GameGenre,
  GameProfile,
  SessionRecord,
  TabId,
  UserPreferences,
} from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [games, setGames] = useLocalStorage<GameProfile[]>('pulso_lite_games_v2', INITIAL_GAMES);
  const [sessions, setSessions] = useLocalStorage<SessionRecord[]>(
    'pulso_lite_sessions_v2',
    INITIAL_SESSIONS
  );
  const [prefs, setPrefs] = useLocalStorage<UserPreferences>(
    'pulso_lite_prefs_v2',
    DEFAULT_PREFERENCES
  );
  const [boostModalOpen, setBoostModalOpen] = useState(false);
  const [pickerModalOpen, setPickerModalOpen] = useState(false);

  const { info: device, refreshStorage } = useDeviceInfo();
  const wakeLock = useWakeLock();
  const frameMonitor = useFrameMonitor(true);

  useEffect(() => {
    const root = document.documentElement;
    if (prefs.liteMotion) {
      root.classList.add('lite-motion');
    } else {
      root.classList.remove('lite-motion');
    }
  }, [prefs.liteMotion]);

  const updatePrefs = (partial: Partial<UserPreferences>) => {
    setPrefs((prev) => ({ ...prev, ...partial }));
  };

  const handleOpenBoost = (gameId?: string) => {
    const myGames = games.filter((g) => g.installed);
    const fallbackId = myGames[0]?.id ?? games[0]?.id ?? '';
    const targetId = gameId ?? (prefs.selectedGameId || fallbackId);
    if (targetId && targetId !== prefs.selectedGameId) {
      updatePrefs({ selectedGameId: targetId });
    }
    setBoostModalOpen(true);
  };

  const handleSelectPreset = (preset: BoostPreset) => {
    updatePrefs({ activePreset: preset });
  };

  const handleToggleChecklist = (id: string) => {
    setPrefs((prev) => ({
      ...prev,
      checklistState: {
        ...prev.checklistState,
        [id]: !prev.checklistState[id],
      },
    }));
  };

  const handleToggleGuideStep = (id: string) => {
    setPrefs((prev) => {
      const exists = prev.completedGuideIds.includes(id);
      return {
        ...prev,
        completedGuideIds: exists
          ? prev.completedGuideIds.filter((item) => item !== id)
          : [...prev.completedGuideIds, id],
      };
    });
  };

  const handleToggleInstalled = (gameId: string) => {
    setGames((prev) =>
      prev.map((g) => (g.id === gameId ? { ...g, installed: !g.installed } : g))
    );
  };

  const handleQuickAddGame = (name: string, genre: GameGenre) => {
    const newGame: GameProfile = {
      id: `custom-${Date.now()}`,
      name,
      genre,
      preset: prefs.activePreset,
      targetFps: 30,
      resolutionScale: 65,
      shadowsOff: true,
      antiAliasingOff: true,
      recommendedRamGb: prefs.manualRamGb,
      notes: 'Perfil creado para equipo gama baja. Usa gráficos bajos si notas tirones.',
      accentColor: '#C6F432',
      emblem: genre === 'Shooter' ? 'crosshair' : genre === 'MOBA' ? 'shield' : genre === 'Carreras' ? 'gauge' : genre === 'Deportes' ? 'ball' : genre === 'Sandbox' ? 'cube' : 'bolt',
      installed: true,
      isCustom: true,
      totalSessions: 0,
    };
    setGames((prev) => [newGame, ...prev]);
    updatePrefs({ selectedGameId: newGame.id });
  };

  const handleAddGame = (game: GameProfile) => {
    setGames((prev) => [game, ...prev]);
    updatePrefs({ selectedGameId: game.id });
  };

  const handleUpdateGame = (updated: GameProfile) => {
    setGames((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
  };

  const handleDeleteGame = (id: string) => {
    setGames((prev) => {
      const remaining = prev.filter((g) => g.id !== id);
      if (prefs.selectedGameId === id && remaining.length > 0) {
        updatePrefs({ selectedGameId: remaining[0].id });
      }
      return remaining;
    });
  };

  const handleSaveSession = (record: SessionRecord) => {
    setSessions((prev) => [record, ...prev].slice(0, 30));
    setGames((prev) =>
      prev.map((g) =>
        g.id === record.gameId
          ? {
              ...g,
              installed: true,
              totalSessions: g.totalSessions + 1,
              lastPlayed: record.timestamp,
            }
          : g
      )
    );
  };

  const handleToggleMonitor = () => {
    if (frameMonitor.isRunning) {
      frameMonitor.stop();
    } else {
      frameMonitor.start();
    }
  };

  const handleClearHistory = () => {
    setSessions([]);
  };

  const handleNavigate = (tab: TabId) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: prefs.liteMotion ? 'auto' : 'smooth' });
  };

  const showWallpaper = prefs.showWallpaper !== false;

  return (
    <div className="relative min-h-screen bg-[#0B0D10] text-[#F1F3F5] flex flex-col">
      {showWallpaper && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#0B0D10]"
        >
          <img
            src="/src/assets/images/pulso_app_wallpaper_1797703309400.jpg"
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0B0D10]/55 via-[#0B0D10]/45 to-[#0B0D10]/80" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_22%,rgba(11,13,16,0.58),transparent_55%)]" />
        </div>
      )}

      <div className="relative z-10 flex min-h-screen flex-col">
      <AppHeader
        activeTab={activeTab}
        onSelectTab={handleNavigate}
        onQuickBoost={() => handleOpenBoost()}
      />

      {!device.isOnline && (
        <div
          role="status"
          className="border-b border-[#F59E0B]/25 bg-[#F59E0B]/10 px-4 py-2 text-center text-xs font-medium text-[#FCD34D]"
        >
          <span className="inline-flex items-center gap-2">
            <WifiOff className="h-3.5 w-3.5 shrink-0" />
            Modo sin conexión: perfiles, historial y guía siguen disponibles localmente.
          </span>
        </div>
      )}

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 lg:px-8 pt-6 pb-24 md:pt-10 md:pb-14">
        {activeTab === 'home' && (
          <DashboardView
            device={device}
            manualRamGb={prefs.manualRamGb}
            activePreset={prefs.activePreset}
            games={games}
            sessions={sessions}
            frameStats={frameMonitor.stats}
            isMonitoring={frameMonitor.isRunning}
            completedGuideCount={prefs.completedGuideIds.length}
            totalGuideCount={ANDROID_GUIDE_STEPS.length}
            onToggleMonitor={handleToggleMonitor}
            onSelectPreset={handleSelectPreset}
            onOpenBoost={handleOpenBoost}
            onOpenPicker={() => setPickerModalOpen(true)}
            onToggleInstalled={handleToggleInstalled}
            onNavigate={handleNavigate}
          />
        )}

        {activeTab === 'games' && (
          <GamesView
            games={games}
            onBoostGame={handleOpenBoost}
            onToggleInstalled={handleToggleInstalled}
            onOpenPicker={() => setPickerModalOpen(true)}
            onAddGame={handleAddGame}
            onUpdateGame={handleUpdateGame}
            onDeleteGame={handleDeleteGame}
          />
        )}

        {activeTab === 'tools' && (
          <ToolsView
            device={device}
            preferences={prefs}
            frameStats={frameMonitor.stats}
            isMonitoring={frameMonitor.isRunning}
            isWakeLockSupported={wakeLock.isSupported}
            isWakeLockActive={wakeLock.isActive}
            onToggleMonitor={handleToggleMonitor}
            onRequestWakeLock={wakeLock.request}
            onReleaseWakeLock={wakeLock.release}
            onUpdatePrefs={updatePrefs}
            onRefreshStorage={refreshStorage}
            onClearHistory={handleClearHistory}
          />
        )}

        {activeTab === 'guide' && (
          <GuideView
            completedIds={prefs.completedGuideIds}
            onToggleStep={handleToggleGuideStep}
          />
        )}
      </main>

      <footer className="hidden md:block border-t border-white/[0.06] py-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 lg:px-8 text-xs text-[#6E7785]">
          <span>Babayaga Boost · Optimización sin root para teléfonos ligeros</span>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => handleNavigate('tools')}
              className="hover:text-[#F1F3F5] cursor-pointer"
            >
              Diagnóstico
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('guide')}
              className="hover:text-[#F1F3F5] cursor-pointer"
            >
              Guía Android
            </button>
          </div>
        </div>
      </footer>
      </div>

      <BoostModal
        isOpen={boostModalOpen}
        games={games}
        initialGameId={prefs.selectedGameId || games[0]?.id || ''}
        activePreset={prefs.activePreset}
        checklistState={prefs.checklistState}
        keepAwakeOnSession={prefs.keepAwakeOnSession}
        isWakeLockSupported={wakeLock.isSupported}
        isWakeLockActive={wakeLock.isActive}
        onRequestWakeLock={wakeLock.request}
        onReleaseWakeLock={wakeLock.release}
        onToggleCheck={handleToggleChecklist}
        onChangePreset={handleSelectPreset}
        onSaveSession={handleSaveSession}
        onClose={() => setBoostModalOpen(false)}
      />

      <GamePickerModal
        isOpen={pickerModalOpen}
        games={games}
        onToggleInstalled={handleToggleInstalled}
        onQuickAddGame={handleQuickAddGame}
        onClose={() => setPickerModalOpen(false)}
      />
    </div>
  );
}
