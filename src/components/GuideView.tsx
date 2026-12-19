import { useState } from 'react';
import { Check, ChevronDown, AlertTriangle } from 'lucide-react';
import { ANDROID_GUIDE_STEPS } from '../data/defaults';
import type { GuideCategory } from '../types';

interface GuideViewProps {
  completedIds: string[];
  onToggleStep: (id: string) => void;
}

const CATEGORIES: ('Todas' | GuideCategory)[] = [
  'Todas',
  'Rendimiento',
  'Red',
  'Temperatura',
  'Batería',
];

export function GuideView({ completedIds, onToggleStep }: GuideViewProps) {
  const [category, setCategory] = useState<'Todas' | GuideCategory>('Todas');
  const [expandedId, setExpandedId] = useState<string | null>(ANDROID_GUIDE_STEPS[0].id);

  const visibleSteps = ANDROID_GUIDE_STEPS.filter(
    (s) => category === 'Todas' || s.category === category
  );

  const progressPct = Math.round((completedIds.length / ANDROID_GUIDE_STEPS.length) * 100);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F1F3F5]">
            Guía Android sin root
          </h1>
          <p className="mt-1 text-sm text-[#9AA3B0]">
            Ajustes reales del sistema que mejoran fluidez, estabilidad y temperatura en teléfonos de 2 a 4 GB de RAM.
          </p>
        </div>
        <div className="shrink-0 sm:text-right">
          <div className="font-mono text-sm font-semibold tabular-nums text-[#C6F432]">
            {completedIds.length} / {ANDROID_GUIDE_STEPS.length} aplicados
          </div>
          <div className="mt-1.5 h-1.5 w-40 overflow-hidden rounded-full bg-[#1A1F27]">
            <div
              className="h-full bg-[#C6F432] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[40px] rounded-lg px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#1F252E] text-[#C6F432]'
                  : 'text-[#9AA3B0] hover:bg-white/[0.04] hover:text-[#F1F3F5]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Expandable Steps List */}
      <div className="divide-y divide-white/[0.07] rounded-2xl border border-white/[0.08] bg-[#13161B]/82">
        {visibleSteps.map((step) => {
          const done = completedIds.includes(step.id);
          const expanded = expandedId === step.id;

          return (
            <div key={step.id} className="transition-colors">
              <div className="flex items-center gap-3 px-4 py-4 sm:px-6">
                <button
                  type="button"
                  onClick={() => onToggleStep(step.id)}
                  aria-label={done ? `Marcar "${step.title}" como pendiente` : `Marcar "${step.title}" como aplicado`}
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer ${
                    done
                      ? 'border-[#C6F432] bg-[#C6F432] text-[#0B0D10]'
                      : 'border-white/25 bg-transparent hover:border-[#C6F432]'
                  }`}
                >
                  {done && <Check className="h-4 w-4" strokeWidth={2.5} />}
                </button>

                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : step.id)}
                  className="flex flex-1 min-h-[44px] items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <div className="min-w-0">
                    <h2
                      className={`font-display text-base font-semibold ${
                        done ? 'text-[#9AA3B0] line-through' : 'text-[#F1F3F5]'
                      }`}
                    >
                      {step.title}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#6E7785]">
                      {step.category} · {step.impact}
                    </p>
                  </div>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-[#9AA3B0] transition-transform duration-200 ${
                      expanded ? 'rotate-180 text-[#C6F432]' : ''
                    }`}
                  />
                </button>
              </div>

              {expanded && (
                <div className="px-4 pb-5 pl-[52px] sm:px-6 sm:pl-[60px] space-y-3">
                  <p className="text-sm text-[#9AA3B0] leading-relaxed max-w-2xl">
                    {step.summary}
                  </p>
                  <ol className="space-y-2 text-sm text-[#F1F3F5] leading-relaxed max-w-2xl">
                    {step.steps.map((line, idx) => (
                      <li key={idx} className="flex gap-2.5">
                        <span className="font-mono text-xs text-[#C6F432] pt-0.5 tabular-nums shrink-0">
                          {idx + 1}.
                        </span>
                        <span>{line}</span>
                      </li>
                    ))}
                  </ol>
                  {step.warning && (
                    <div className="flex items-start gap-2.5 rounded-lg border border-[#F59E0B]/25 bg-[#F59E0B]/10 p-3 text-xs text-[#FCD34D] max-w-2xl">
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{step.warning}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
