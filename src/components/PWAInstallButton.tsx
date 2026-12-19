import { useState } from 'react';
import { Download, Share2, X, Check } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return (
      <div className="flex items-center gap-2 text-xs text-[#4ADE80]">
        <Check className="h-4 w-4 shrink-0" />
        <span>App instalada en este dispositivo</span>
      </div>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#C6F432] font-semibold text-[#0B0D10] hover:bg-[#D3FA52] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          compact ? 'px-4 py-2 text-xs' : 'px-5 py-2.5 text-sm'
        }`}
      >
        <Download className="h-4 w-4" strokeWidth={2.2} />
        <span>Instalar en pantalla</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#1A1F27] px-4 py-2 text-xs font-semibold text-[#F1F3F5] hover:bg-[#232933] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Share2 className="h-4 w-4" />
          <span>Instalar en iPhone</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4">
            <div className="w-full max-w-sm rounded-t-3xl sm:rounded-2xl border border-white/10 bg-[#13161B] p-6">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold text-[#F1F3F5]">
                  Instalar en Safari
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Cerrar instrucciones"
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-[#9AA3B0] hover:bg-white/5 hover:text-[#F1F3F5] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ol className="mt-4 space-y-3 text-sm text-[#9AA3B0] leading-relaxed">
                <li>1. Toca el botón Compartir en la barra de Safari.</li>
                <li>2. Desliza hacia abajo y elige Agregar a inicio.</li>
                <li>3. Confirma con Agregar para abrir Babayaga Boost como app ligera.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 w-full min-h-[44px] rounded-lg bg-[#C6F432] text-sm font-semibold text-[#0B0D10] hover:bg-[#D3FA52] transition-colors cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <p className="text-xs text-[#9AA3B0] leading-relaxed">
      En Android Chrome, abre el menú del navegador y elige Agregar a la pantalla principal para usar Babayaga Boost sin barras ni peso extra.
    </p>
  );
}
