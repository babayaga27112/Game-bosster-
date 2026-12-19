import { useMemo, useState } from 'react';
import { Check, Plus, Search, SlidersHorizontal, Trash2, X, Zap } from 'lucide-react';
import { PRESET_META } from '../data/defaults';
import { GameArtwork } from './GameArtwork';
import type { BoostPreset, GameGenre, GameProfile } from '../types';

interface GamesViewProps {
  games: GameProfile[];
  onBoostGame: (gameId: string) => void;
  onToggleInstalled: (gameId: string) => void;
  onOpenPicker: () => void;
  onAddGame: (game: GameProfile) => void;
  onUpdateGame: (game: GameProfile) => void;
  onDeleteGame: (id: string) => void;
}

const GENRES: ('Todos' | GameGenre)[] = [
  'Todos',
  'Shooter',
  'MOBA',
  'Sandbox',
  'Carreras',
  'Deportes',
  'Estrategia',
];

const EMBLEMS: { id: GameProfile['emblem']; label: string }[] = [
  { id: 'crosshair', label: 'Mira' },
  { id: 'shield', label: 'Escudo' },
  { id: 'cube', label: 'Bloque' },
  { id: 'gauge', label: 'Velocímetro' },
  { id: 'ball', label: 'Balón' },
  { id: 'bolt', label: 'Rayo' },
];

const BLANK_FORM = {
  id: '',
  name: '',
  genre: 'Shooter' as GameGenre,
  preset: 'ultra_fluid' as BoostPreset,
  targetFps: 30 as 30 | 45 | 60,
  resolutionScale: 65 as 50 | 65 | 75 | 85 | 100,
  shadowsOff: true,
  antiAliasingOff: true,
  recommendedRamGb: 3,
  notes: '',
  emblem: 'crosshair' as GameProfile['emblem'],
  launchUrl: '',
  androidPackage: '',
};

export function GamesView({
  games,
  onBoostGame,
  onToggleInstalled,
  onOpenPicker,
  onAddGame,
  onUpdateGame,
  onDeleteGame,
}: GamesViewProps) {
  const [viewMode, setViewMode] = useState<'mine' | 'catalog'>('mine');
  const [query, setQuery] = useState('');
  const [genreFilter, setGenreFilter] = useState<'Todos' | GameGenre>('Todos');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGame, setEditingGame] = useState<GameProfile | null>(null);
  const [form, setForm] = useState(BLANK_FORM);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const myGamesCount = useMemo(() => games.filter((g) => g.installed).length, [games]);

  const filtered = useMemo(() => {
    return games.filter((g) => {
      const matchesMode = viewMode === 'catalog' || g.installed;
      const matchesGenre = genreFilter === 'Todos' || g.genre === genreFilter;
      const matchesQuery =
        !query.trim() ||
        g.name.toLowerCase().includes(query.trim().toLowerCase()) ||
        g.genre.toLowerCase().includes(query.trim().toLowerCase());
      return matchesMode && matchesGenre && matchesQuery;
    });
  }, [games, viewMode, genreFilter, query]);

  const openCreate = () => {
    setEditingGame(null);
    setForm(BLANK_FORM);
    setModalOpen(true);
  };

  const openEdit = (game: GameProfile) => {
    setEditingGame(game);
    setForm({
      id: game.id,
      name: game.name,
      genre: game.genre,
      preset: game.preset,
      targetFps: game.targetFps,
      resolutionScale: game.resolutionScale,
      shadowsOff: game.shadowsOff,
      antiAliasingOff: game.antiAliasingOff,
      recommendedRamGb: game.recommendedRamGb,
      notes: game.notes,
      emblem: game.emblem,
      launchUrl: game.launchUrl ?? '',
      androidPackage: game.androidPackage ?? '',
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = form.name.trim();
    if (!trimmedName) return;

    if (editingGame) {
      onUpdateGame({
        ...editingGame,
        name: trimmedName,
        genre: form.genre,
        preset: form.preset,
        targetFps: form.targetFps,
        resolutionScale: form.resolutionScale,
        shadowsOff: form.shadowsOff,
        antiAliasingOff: form.antiAliasingOff,
        recommendedRamGb: form.recommendedRamGb,
        notes: form.notes.trim() || 'Ajusta gráficos en bajo para priorizar estabilidad.',
        emblem: form.emblem,
        launchUrl: form.launchUrl.trim() || undefined,
        androidPackage: form.androidPackage.trim() || undefined,
      });
    } else {
      const newGame: GameProfile = {
        id: `custom-${Date.now()}`,
        name: trimmedName,
        genre: form.genre,
        preset: form.preset,
        targetFps: form.targetFps,
        resolutionScale: form.resolutionScale,
        shadowsOff: form.shadowsOff,
        antiAliasingOff: form.antiAliasingOff,
        recommendedRamGb: form.recommendedRamGb,
        notes: form.notes.trim() || 'Perfil personalizado creado para equipos de gama baja.',
        accentColor: '#C6F432',
        emblem: form.emblem,
        launchUrl: form.launchUrl.trim() || undefined,
        androidPackage: form.androidPackage.trim() || undefined,
        installed: true,
        isCustom: true,
        totalSessions: 0,
      };
      onAddGame(newGame);
      setViewMode('mine');
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F1F3F5]">
            Mis juegos
          </h1>
          <p className="mt-1 text-sm text-[#9AA3B0]">
            Muestra solo los juegos que tienes en tu teléfono o elige del catálogo rápido.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenPicker}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#13161B]/82 px-4 text-xs sm:text-sm font-medium text-[#F1F3F5] hover:bg-[#1A1F27] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Check className="h-4 w-4 text-[#C6F432]" />
            <span>Elegir lista</span>
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#C6F432] px-4 text-xs sm:text-sm font-semibold text-[#0B0D10] hover:bg-[#D3FA52] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-4 w-4" strokeWidth={2.25} />
            <span>Añadir otro</span>
          </button>
        </div>
      </div>

      {/* Mode Switch: My Games vs Catalog */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-grid grid-cols-2 gap-1 rounded-xl border border-white/[0.08] bg-[#13161B]/82 p-1 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setViewMode('mine')}
            className={`min-h-[40px] rounded-lg px-4 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'mine'
                ? 'bg-[#1F252E] text-[#C6F432]'
                : 'text-[#9AA3B0] hover:text-[#F1F3F5]'
            }`}
          >
            Mis juegos ({myGamesCount})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('catalog')}
            className={`min-h-[40px] rounded-lg px-4 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'catalog'
                ? 'bg-[#1F252E] text-[#C6F432]'
                : 'text-[#9AA3B0] hover:text-[#F1F3F5]'
            }`}
          >
            Catálogo ({games.length})
          </button>
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E7785]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar juego o género"
            className="w-full min-h-[44px] rounded-lg border border-white/10 bg-[#13161B]/82 pl-10 pr-4 text-sm text-[#F1F3F5] placeholder:text-[#6E7785] focus:border-[#C6F432] focus:outline-none"
          />
        </div>
      </div>

      {/* Genre Filters */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1 -mx-1 px-1">
        {GENRES.map((genre) => {
          const active = genreFilter === genre;
          return (
            <button
              key={genre}
              type="button"
              onClick={() => setGenreFilter(genre)}
              className={`min-h-[38px] rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#1F252E] text-[#C6F432]'
                  : 'text-[#9AA3B0] hover:bg-white/[0.04] hover:text-[#F1F3F5]'
              }`}
            >
              {genre}
            </button>
          );
        })}
      </div>

      {/* Game Cards Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-white/[0.08] bg-[#13161B]/82 p-8 text-center space-y-4">
          <p className="text-sm text-[#9AA3B0]">
            {viewMode === 'mine' && myGamesCount === 0
              ? 'Todavía no has marcado los juegos que tienes en tu teléfono.'
              : 'No se encontraron juegos con ese filtro.'}
          </p>
          {viewMode === 'mine' && myGamesCount === 0 && (
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => setViewMode('catalog')}
                className="min-h-[44px] rounded-lg bg-[#C6F432] px-5 text-xs font-semibold text-[#0B0D10] hover:bg-[#D3FA52] cursor-pointer"
              >
                Explorar catálogo
              </button>
              <button
                type="button"
                onClick={openCreate}
                className="min-h-[44px] rounded-lg border border-white/15 bg-[#1A1F27] px-5 text-xs font-medium text-[#F1F3F5] hover:bg-[#232933] cursor-pointer"
              >
                Añadir juego propio
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
          {filtered.map((game) => (
            <article
              key={game.id}
              className="group flex flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#13161B]/82"
            >
              <GameArtwork game={game} className="aspect-video w-full" />
              <div className="flex flex-1 flex-col p-4">
                <h2 className="font-display text-base font-semibold text-[#F1F3F5]">
                  {game.name}
                </h2>
                <p className="mt-1 text-xs text-[#9AA3B0] tabular-nums">
                  {game.genre} · {PRESET_META[game.preset].shortLabel} · {game.targetFps} FPS
                </p>
                <p className="mt-2.5 flex-1 text-xs text-[#6E7785] leading-relaxed line-clamp-2">
                  {game.notes}
                </p>

                <div className="mt-4 flex items-center gap-2 border-t border-white/[0.06] pt-3">
                  {viewMode === 'catalog' ? (
                    <button
                      type="button"
                      onClick={() => onToggleInstalled(game.id)}
                      className={`flex flex-1 min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        game.installed
                          ? 'border border-[#C6F432]/40 bg-[#C6F432]/10 text-[#C6F432]'
                          : 'bg-[#C6F432] text-[#0B0D10] hover:bg-[#D3FA52]'
                      }`}
                    >
                      {game.installed ? (
                        <>
                          <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                          <span>En mis juegos</span>
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
                          <span>Lo tengo</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onBoostGame(game.id)}
                      className="flex flex-1 min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#C6F432] px-3 text-xs font-semibold text-[#0B0D10] hover:bg-[#D3FA52] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Zap className="h-3.5 w-3.5" strokeWidth={2.2} />
                      <span>Preparar</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEdit(game)}
                    aria-label={`Editar ${game.name}`}
                    className="flex h-[40px] w-[40px] items-center justify-center rounded-lg border border-white/10 bg-[#1A1F27] text-[#9AA3B0] hover:text-[#F1F3F5] hover:bg-[#232933] transition-colors cursor-pointer shrink-0"
                  >
                    <SlidersHorizontal className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingGame ? 'Editar juego' : 'Añadir juego'}
        >
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-white/10 bg-[#13161B]">
            <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-white/15 sm:hidden" />
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4 sm:px-6">
              <h2 className="font-display text-lg font-semibold text-[#F1F3F5]">
                {editingGame ? 'Editar perfil de juego' : 'Añadir juego'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setModalOpen(false);
                  setConfirmDeleteId(null);
                }}
                aria-label="Cerrar"
                className="flex h-10 w-10 items-center justify-center rounded-lg text-[#9AA3B0] hover:bg-white/5 hover:text-[#F1F3F5] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
              <div>
                <label htmlFor="game-name" className="block text-xs font-medium text-[#9AA3B0] mb-1.5">
                  Nombre del juego
                </label>
                <input
                  id="game-name"
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Ej. Blood Strike"
                  className="w-full min-h-[44px] rounded-lg border border-white/10 bg-[#0B0D10] px-3.5 text-sm text-[#F1F3F5] focus:border-[#C6F432] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="game-genre" className="block text-xs font-medium text-[#9AA3B0] mb-1.5">
                    Género
                  </label>
                  <select
                    id="game-genre"
                    value={form.genre}
                    onChange={(e) => setForm((f) => ({ ...f, genre: e.target.value as GameGenre }))}
                    className="w-full min-h-[44px] rounded-lg border border-white/10 bg-[#0B0D10] px-3 text-sm text-[#F1F3F5] focus:border-[#C6F432] focus:outline-none"
                  >
                    {GENRES.filter((g) => g !== 'Todos').map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="game-preset" className="block text-xs font-medium text-[#9AA3B0] mb-1.5">
                    Perfil base
                  </label>
                  <select
                    id="game-preset"
                    value={form.preset}
                    onChange={(e) => setForm((f) => ({ ...f, preset: e.target.value as BoostPreset }))}
                    className="w-full min-h-[44px] rounded-lg border border-white/10 bg-[#0B0D10] px-3 text-sm text-[#F1F3F5] focus:border-[#C6F432] focus:outline-none"
                  >
                    <option value="ultra_fluid">Ultra fluido</option>
                    <option value="balanced">Equilibrado</option>
                    <option value="battery_saver">Ahorro térmico</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="game-fps" className="block text-xs font-medium text-[#9AA3B0] mb-1.5">
                    FPS objetivo
                  </label>
                  <select
                    id="game-fps"
                    value={form.targetFps}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, targetFps: Number(e.target.value) as 30 | 45 | 60 }))
                    }
                    className="w-full min-h-[44px] rounded-lg border border-white/10 bg-[#0B0D10] px-3 text-sm text-[#F1F3F5] focus:border-[#C6F432] focus:outline-none"
                  >
                    <option value={30}>30 FPS (más estable)</option>
                    <option value={45}>45 FPS</option>
                    <option value={60}>60 FPS</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="game-res" className="block text-xs font-medium text-[#9AA3B0] mb-1.5">
                    Escala de resolución
                  </label>
                  <select
                    id="game-res"
                    value={form.resolutionScale}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        resolutionScale: Number(e.target.value) as 50 | 65 | 75 | 85 | 100,
                      }))
                    }
                    className="w-full min-h-[44px] rounded-lg border border-white/10 bg-[#0B0D10] px-3 text-sm text-[#F1F3F5] focus:border-[#C6F432] focus:outline-none"
                  >
                    <option value={50}>50% (máximo ahorro GPU)</option>
                    <option value={65}>65% (recomendado)</option>
                    <option value={75}>75%</option>
                    <option value={85}>85%</option>
                    <option value={100}>100% nativa</option>
                  </select>
                </div>
              </div>

              {!editingGame?.coverImage && (
                <div>
                  <label htmlFor="game-emblem" className="block text-xs font-medium text-[#9AA3B0] mb-1.5">
                    Icono de tarjeta
                  </label>
                  <select
                    id="game-emblem"
                    value={form.emblem}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, emblem: e.target.value as GameProfile['emblem'] }))
                    }
                    className="w-full min-h-[44px] rounded-lg border border-white/10 bg-[#0B0D10] px-3 text-sm text-[#F1F3F5] focus:border-[#C6F432] focus:outline-none"
                  >
                    {EMBLEMS.map((em) => (
                      <option key={em.id} value={em.id}>
                        {em.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label htmlFor="game-notes" className="block text-xs font-medium text-[#9AA3B0] mb-1.5">
                  Notas de configuración
                </label>
                <textarea
                  id="game-notes"
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="Ej. Usar gráficos Suave, desactivar sombras y audio de alta calidad."
                  className="w-full rounded-lg border border-white/10 bg-[#0B0D10] px-3.5 py-2.5 text-sm text-[#F1F3F5] placeholder:text-[#6E7785] focus:border-[#C6F432] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="game-url" className="block text-xs font-medium text-[#9AA3B0] mb-1.5">
                  Enlace de acceso rápido (opcional)
                </label>
                <input
                  id="game-url"
                  type="url"
                  value={form.launchUrl}
                  onChange={(e) => setForm((f) => ({ ...f, launchUrl: e.target.value }))}
                  placeholder="https://... o vacío"
                  className="w-full min-h-[44px] rounded-lg border border-white/10 bg-[#0B0D10] px-3.5 text-sm text-[#F1F3F5] placeholder:text-[#6E7785] focus:border-[#C6F432] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-4 pt-1 text-xs text-[#F1F3F5]">
                <label className="inline-flex min-h-[36px] items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.shadowsOff}
                    onChange={(e) => setForm((f) => ({ ...f, shadowsOff: e.target.checked }))}
                    className="h-4 w-4 accent-[#C6F432]"
                  />
                  <span>Sombras desactivadas</span>
                </label>
                <label className="inline-flex min-h-[36px] items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.antiAliasingOff}
                    onChange={(e) => setForm((f) => ({ ...f, antiAliasingOff: e.target.checked }))}
                    className="h-4 w-4 accent-[#C6F432]"
                  />
                  <span>Sin anti-aliasing</span>
                </label>
              </div>

              <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/[0.08]">
                {editingGame ? (
                  editingGame.isCustom ? (
                    confirmDeleteId === editingGame.id ? (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteGame(editingGame.id);
                          setConfirmDeleteId(null);
                          setModalOpen(false);
                        }}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#F87171]/15 px-3.5 text-xs font-semibold text-[#F87171] hover:bg-[#F87171]/25 cursor-pointer"
                      >
                        Confirmar borrado
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(editingGame.id)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-[#9AA3B0] hover:text-[#F87171] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                        <span>Eliminar</span>
                      </button>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onToggleInstalled(editingGame.id);
                        setModalOpen(false);
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-[#9AA3B0] hover:text-[#F1F3F5] cursor-pointer"
                    >
                      <span>{editingGame.installed ? 'Quitar de mis juegos' : 'Añadir a mis juegos'}</span>
                    </button>
                  )
                ) : (
                  <span />
                )}

                <button
                  type="submit"
                  className="min-h-[44px] rounded-lg bg-[#C6F432] px-6 text-sm font-semibold text-[#0B0D10] hover:bg-[#D3FA52] transition-colors cursor-pointer"
                >
                  {editingGame ? 'Guardar cambios' : 'Crear y añadir'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
