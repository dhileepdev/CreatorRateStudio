import React, { useState } from 'react';
import { NICHE_LIST, PLATFORM_LIST } from '../data/benchmarks';
import { NicheId } from '../types/calculator';

const MAX_CPM = 65;

export const BenchmarksStage3D: React.FC = () => {
  const [selectedNiche, setSelectedNiche] = useState<NicheId>('finance_tech');
  const active = NICHE_LIST.find((n) => n.id === selectedNiche) ?? NICHE_LIST[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
      {/* Sculptural 3D-extruded CPM range stage (CSS perspective, compositor-only) */}
      <div className="lg:col-span-7 space-y-6">
        <div
          className="bento-glass relative rounded-3xl px-6 sm:px-8 pt-9 pb-8 overflow-hidden"
          style={{ perspective: '1100px' }}
        >
          <div className="flex items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Selected niche range
              </div>
              <div className="font-display text-xl font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                {active.label}
              </div>
            </div>
            <div className="text-right font-mono tabular-nums">
              <div className="text-2xl font-bold text-blue-700 dark:text-blue-400 leading-none">
                ${active.avgCpm}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                ${active.minCpm} – ${active.maxCpm} CPM
              </div>
            </div>
          </div>

          <div
            className="pt-10 pb-2 grid grid-cols-6 gap-2.5 sm:gap-4 items-end h-[220px]"
            style={{ transform: 'rotateX(12deg)', transformStyle: 'preserve-3d' }}
          >
            {NICHE_LIST.map((niche) => {
              const isSelected = niche.id === selectedNiche;
              const maxHeightPct = (niche.maxCpm / MAX_CPM) * 100;
              const avgHeightPct = (niche.avgCpm / niche.maxCpm) * 100;

              return (
                <button
                  key={niche.id}
                  type="button"
                  onClick={() => setSelectedNiche(niche.id)}
                  onMouseEnter={() => setSelectedNiche(niche.id)}
                  onFocus={() => setSelectedNiche(niche.id)}
                  aria-label={`${niche.label}: $${niche.minCpm} to $${niche.maxCpm} CPM, average $${niche.avgCpm}`}
                  aria-pressed={isSelected}
                  className="group h-full flex flex-col justify-end items-center gap-2 focus:outline-none cursor-pointer"
                >
                  <div className="font-mono text-[11px] tabular-nums text-slate-600 dark:text-slate-400 transition-opacity">
                    ${niche.avgCpm}
                  </div>
                  <div
                    className="relative w-full transition-transform duration-200 ease-out"
                    style={{
                      height: `${maxHeightPct}%`,
                      minHeight: '36px',
                      transform: isSelected ? 'translateY(-4px) scale(1.03)' : 'translateY(0)',
                    }}
                  >
                    {/* Back extrusion face for tactile 3D depth */}
                    <div
                      aria-hidden="true"
                      className={`absolute inset-x-0 bottom-0 top-0 rounded-t-md border transition-colors ${
                        isSelected
                          ? 'bg-blue-200/70 dark:bg-blue-950/80 border-blue-400 dark:border-blue-700'
                          : 'bg-slate-200/80 dark:bg-slate-800/80 border-slate-300 dark:border-slate-700'
                      }`}
                    />
                    {/* Machined top bevel cap */}
                    <div
                      aria-hidden="true"
                      className={`absolute inset-x-0 -top-1.5 h-2 rounded-sm transition-colors ${
                        isSelected
                          ? 'bg-blue-300 dark:bg-blue-700'
                          : 'bg-slate-300 dark:bg-slate-600'
                      }`}
                      style={{ transform: 'skewX(-18deg)' }}
                    />
                    {/* Average CPM core column */}
                    <div
                      aria-hidden="true"
                      className={`absolute inset-x-0 bottom-0 rounded-t-sm transition-colors ${
                        isSelected
                          ? 'bg-blue-700 dark:bg-blue-500'
                          : 'bg-slate-500 dark:bg-slate-500 group-hover:bg-slate-700 dark:group-hover:bg-slate-400'
                      }`}
                      style={{ height: `${avgHeightPct}%` }}
                    />
                  </div>
                  <span
                    className={`text-[11px] leading-tight text-center truncate w-full transition-colors ${
                      isSelected
                        ? 'font-semibold text-slate-900 dark:text-slate-100'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {niche.label.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Clean hairline-ruled benchmark ledger (no nested box soup) */}
      <div className="lg:col-span-5 space-y-8">
        <div>
          <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 pb-2.5 border-b border-slate-200 dark:border-slate-800">
            2026 USD CPM by niche
          </h3>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
            {NICHE_LIST.map((niche) => {
              const isSelected = niche.id === selectedNiche;
              return (
                <button
                  key={niche.id}
                  type="button"
                  onClick={() => setSelectedNiche(niche.id)}
                  onMouseEnter={() => setSelectedNiche(niche.id)}
                  className={`w-full py-2.5 px-2 -mx-2 rounded-md flex items-center justify-between gap-4 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100/60 dark:hover:bg-slate-900/60'
                  }`}
                >
                  <span className={isSelected ? 'font-semibold' : 'font-medium'}>
                    {niche.label}
                  </span>
                  <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    ${niche.minCpm} /{' '}
                    <strong className={isSelected ? 'text-blue-700 dark:text-blue-400' : 'text-slate-900 dark:text-slate-100'}>
                      ${niche.avgCpm}
                    </strong>{' '}
                    / ${niche.maxCpm}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 pb-2.5 border-b border-slate-200 dark:border-slate-800">
            Format baseline multipliers
          </h3>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
            {PLATFORM_LIST.map((platform) => (
              <div key={platform.id} className="py-2 flex items-center justify-between gap-4">
                <span className="text-slate-700 dark:text-slate-300">{platform.shortLabel}</span>
                <span className="font-mono text-xs font-medium tabular-nums text-slate-900 dark:text-slate-100">
                  {platform.multiplier.toFixed(2)}x
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
