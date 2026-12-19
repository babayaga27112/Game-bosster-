import { Home, Gamepad2, Wrench, BookOpen, Zap } from 'lucide-react';
import type { TabId } from '../types';

interface AppHeaderProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onQuickBoost: () => void;
}

const NAV_ITEMS: { id: TabId; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Inicio', icon: Home },
  { id: 'games', label: 'Juegos', icon: Gamepad2 },
  { id: 'tools', label: 'Herramientas', icon: Wrench },
  { id: 'guide', label: 'Guía', icon: BookOpen },
];

export function AppHeader({ activeTab, onSelectTab, onQuickBoost }: AppHeaderProps) {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#0B0D10]/75 backdrop-blur-md pt-safe">
        <div className="mx-auto flex h-[52px] md:h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Brand icon + Wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[#F1F3F5] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6F432] rounded-md"
          >
            <img
              src="/src/assets/images/babayaga_boost_icon_1797704087226.jpg"
              alt=""
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded-lg object-cover border border-white/10"
            />
            <span>Babayaga Boost</span>
          </button>

          {/* Zone 2: 4 clean single-line navigation links (desktop) */}
          <nav
            aria-label="Navegación principal"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative py-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6F432] rounded-sm ${
                    isActive ? 'text-[#F1F3F5]' : 'text-[#9AA3B0] hover:text-[#F1F3F5]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#C6F432]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <button
            type="button"
            onClick={onQuickBoost}
            className="inline-flex min-h-[38px] md:min-h-[40px] items-center justify-center gap-2 rounded-lg bg-[#C6F432] px-4 py-2 text-xs font-semibold text-[#0B0D10] hover:bg-[#D3FA52] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6F432] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0D10]"
          >
            <Zap className="h-3.5 w-3.5" strokeWidth={2.25} />
            <span>Impulsar ahora</span>
          </button>
        </div>
      </header>

      {/* Mobile fixed bottom tab bar (56px height, total sticky height 108px <= 14% of mobile viewport) */}
      <nav
        aria-label="Navegación móvil"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/[0.08] bg-[#0B0D10]/85 backdrop-blur-md pb-safe md:hidden"
      >
        <div className="grid h-14 grid-cols-4 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-1 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6F432] ${
                  isActive ? 'text-[#C6F432]' : 'text-[#9AA3B0]'
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={isActive ? 2.25 : 1.75} />
                <span className="text-[10px] font-medium leading-none tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
