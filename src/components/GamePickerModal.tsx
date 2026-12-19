import { useState } from 'react';
import { Check, Plus, X, Info } from 'lucide-react';
import type { GameGenre, GameProfile } from '../types';

interface GamePickerModalProps {
  isOpen: boolean;
  games: GameProfile[];
  onToggleInstalled: (gameId: string) => void;
  onQuickAddGame: (name: string, genre: GameGenre) => void;
  onClose: () => void;
}

export function GamePickerModal({
  isOpen,
  games,
  onToggleInstalled,
  onQuickAddGame,
  onClose,
}: GamePickerModalProps) {
  const [customName, setCustomName] = useState('');
  const [customGenre, setCustomGenre] = useState<GameGenre>('Shooter');

  if (!isOpen) return null;

  const selectedCount = games.filter((g) => g.installed).length;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customName.trim();
    if (!trimmed) return;
    onQuickAddGame(trimmed, customGenre);
    setCustomName('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Seleccionar mis juegos instalados"
    >
      <div className="max-h-[90vh] w-full max-w-xl flex flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl border border-white/10 bg-[#13161B]">
        <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-white/15 sm:hidden" />
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4 sm:px-6">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F1F3F5]">
              Elegir mis juegos
            </h2>
            <p className="text-xs text-[#9AA3B0] mt-0.5 tabular-nums">
              {selectedCount} {selectedCount === 1 ? 'juego marcado' : 'juegos marcados'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-[#9AA3B0] hover:bg-white/5 hover:text-[#F1F3F5] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          <div className="flex items-start gap-2.5 rounded-xl border border-white/[0.08] bg-[#0B0D10] p-3.5 text-xs text-[#9AA3B0] leading-relaxed">
            <Info className="h-4 w-4 shrink-0 text-[#C6F432] mt-0.5" />
            <span>
              Por privacidad de Android, una app web no puede leer tus aplicaciones instaladas. Marca los juegos que tienes en tu teléfono para ver solo los tuyos.
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {games.map((game) => (
              <button
                key={game.id}
                type="button"
                onClick={() => onToggleInstalled(game.id)}
                className={`flex min-h-[54px] items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-left transition-colors cursor-pointer ${
                  game.installed
                    ? 'border-[#C6F432] bg-[#C6F432]/10 text-[#F1F3F5]'
                    : 'border-white/[0.08] bg-[#0B0D10] text-[#9AA3B0] hover:text-[#F1F3F5] hover:border-white/20'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate text-[#F1F3F5]">{game.name}</div>
                  <div className="text-xs text-[#6E7785]">{game.genre}</div>
                </div>
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors ${
                    game.installed
                      ? 'border-[#C6F432] bg-[#C6F432] text-[#0B0D10]'
                      : 'border-white/20 bg-transparent'
                  }`}
                >
                  {game.installed && <Check className="h-3.5 w-3.5" strokeWidth={2.75} />}
                </span>
              </button>
            ))}
          </div>

          <form onSubmit={handleAdd} className="space-y-2.5 border-t border-white/[0.08] pt-5">
            <label htmlFor="quick-add-game" className="block text-xs font-medium text-[#9AA3B0]">
              ¿No aparece tu juego? Añádelo rápido
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="quick-add-game"
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Nombre del juego (ej. Blood Strike)"
                className="flex-1 min-h-[44px] rounded-lg border border-white/10 bg-[#0B0D10] px-3.5 text-sm text-[#F1F3F5] placeholder:text-[#6E7785] focus:border-[#C6F432] focus:outline-none"
              />
              <div className="flex gap-2">
                <select
                  aria-label="Género"
                  value={customGenre}
                  onChange={(e) => setCustomGenre(e.target.value as GameGenre)}
                  className="min-h-[44px] rounded-lg border border-white/10 bg-[#0B0D10] px-3 text-xs text-[#F1F3F5] focus:border-[#C6F432] focus:outline-none"
                >
                  <option value="Shooter">Shooter</option>
                  <option value="MOBA">MOBA</option>
                  <option value="Sandbox">Sandbox</option>
                  <option value="Carreras">Carreras</option>
                  <option value="Deportes">Deportes</option>
                  <option value="Estrategia">Estrategia</option>
                </select>
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#1F252E] px-4 text-xs font-semibold text-[#C6F432] hover:bg-[#2A323E] cursor-pointer whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" />
                  <span>Agregar</span>
                </button>
              </div>
            </div>
          </form>
        </div>

        <div className="border-t border-white/[0.08] p-4 sm:px-6 bg-[#13161B]">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[46px] rounded-lg bg-[#C6F432] text-sm font-semibold text-[#0B0D10] hover:bg-[#D3FA52] transition-colors cursor-pointer"
          >
            Listo ({selectedCount} {selectedCount === 1 ? 'juego' : 'juegos'})
          </button>
        </div>
      </div>
    </div>
  );
}
