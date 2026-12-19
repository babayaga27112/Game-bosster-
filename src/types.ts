export type TabId = 'home' | 'games' | 'tools' | 'guide';

export type BoostPreset = 'ultra_fluid' | 'balanced' | 'battery_saver';

export type GameGenre = 'Shooter' | 'MOBA' | 'Sandbox' | 'Carreras' | 'Deportes' | 'Estrategia';

export type GuideCategory = 'Rendimiento' | 'Red' | 'Temperatura' | 'Batería';

export interface GameProfile {
  id: string;
  name: string;
  genre: GameGenre;
  preset: BoostPreset;
  targetFps: 30 | 45 | 60;
  resolutionScale: 50 | 65 | 75 | 85 | 100;
  shadowsOff: boolean;
  antiAliasingOff: boolean;
  recommendedRamGb: number;
  notes: string;
  coverImage?: string;
  accentColor: string;
  emblem: 'crosshair' | 'shield' | 'cube' | 'gauge' | 'ball' | 'bolt';
  launchUrl?: string;
  androidPackage?: string;
  installed: boolean;
  isCustom?: boolean;
  lastPlayed?: string;
  totalSessions: number;
}

export interface SessionRecord {
  id: string;
  gameId: string;
  gameName: string;
  preset: BoostPreset;
  durationSec: number;
  avgPingMs: number | null;
  measuredFps: number | null;
  rating: 'fluido' | 'aceptable' | 'tirones';
  timestamp: string;
}

export interface PreGameCheckItem {
  id: string;
  label: string;
  hint: string;
  checked: boolean;
}

export interface GuideStep {
  id: string;
  category: GuideCategory;
  title: string;
  impact: 'Alto impacto' | 'Medio' | 'Preventivo';
  summary: string;
  steps: string[];
  warning?: string;
}

export interface DeviceInfo {
  deviceMemoryGb: number | null;
  cores: number | null;
  screenWidth: number;
  screenHeight: number;
  dpr: number;
  effectiveType: string | null;
  rttMs: number | null;
  downlinkMbps: number | null;
  saveData: boolean;
  batteryLevel: number | null;
  batteryCharging: boolean | null;
  storageUsedMb: number | null;
  storageQuotaMb: number | null;
  isAndroid: boolean;
  isMobile: boolean;
  isOnline: boolean;
}

export interface UserPreferences {
  activePreset: BoostPreset;
  manualRamGb: number;
  liteMotion: boolean;
  keepAwakeOnSession: boolean;
  selectedGameId: string;
  completedGuideIds: string[];
  checklistState: Record<string, boolean>;
  showWallpaper?: boolean;
}
