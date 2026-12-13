import { useState } from 'react';
import { ArrowDown, ArrowLeftRight } from 'lucide-react';
import { getCardMeta } from '../../data/cards';
import { WorkspaceTab } from '../../types/rekenkaart';
import {
  computeMetricConversion,
  formatNL,
  METRIC_UNITS,
  MetricDimension,
  parseNL,
} from '../../utils/math';
import { InteractiveMetricBuilder } from '../InteractiveMetricBuilder';

const DIMENSION_TABS: { id: MetricDimension; label: string; stepLabel: string }[] = [
  { id: 'lengte', label: 'Lengte', stepLabel: '× 10  /  : 10' },
  { id: 'oppervlakte', label: 'Oppervlakte', stepLabel: '× 100  /  : 100' },
  { id: 'inhoud', label: 'Inhoud & liter', stepLabel: '× 1000  en  × 10' },
];

export function MetriekModule({ tab }: { tab: WorkspaceTab }) {
  const meta = getCardMeta(7);
  const [tryMode, setTryMode] = useState<'zelf' | 'eigen'>('zelf');
  const [dimension, setDimension] = useState<MetricDimension>('lengte');
  const [fromId, setFromId] = useState('km');
  const [toId, setToId] = useState('m');
  const [valueStr, setValueStr] = useState('2,5');
  const [pickTargetNext, setPickTargetNext] = useState(false);

  const switchDimension = (dim: MetricDimension) => {
    setDimension(dim);
    setPickTargetNext(false);
    if (dim === 'lengte') {
      setFromId('km');
      setToId('m');
      setValueStr('2,5');
    } else if (dim === 'oppervlakte') {
      setFromId('hm2');
      setToId('m2');
      setValueStr('3');
    } else {
      setFromId('m3');
      setToId('l');
      setValueStr('1,5');
    }
  };

  const handleUnitClick = (unitId: string) => {
    if (!pickTargetNext) {
      setFromId(unitId);
      setPickTargetNext(true);
    } else {
      setToId(unitId);
      setPickTargetNext(false);
    }
  };

  const units = METRIC_UNITS[dimension];
  const parsedVal = parseNL(valueStr);
  const valid = parsedVal !== null;
  const conversion = valid ? computeMetricConversion(dimension, fromId, toId, parsedVal) : null;
  const fromUnit = units.find((u) => u.id === fromId) ?? units[0];
  const toUnit = units.find((u) => u.id === toId) ?? units[0];

  // Visualisatie van één horizontale reeks (Lengte of Oppervlakte)
  const renderLinearChain = (stepFactor: string) => {
    const startIdx = units.findIndex((u) => u.id === fromId);
    const endIdx = units.findIndex((u) => u.id === toId);
    const minIdx = Math.min(startIdx, endIdx);
    const maxIdx = Math.max(startIdx, endIdx);
    const goingRight = endIdx > startIdx;

    return (
      <div className="overflow-x-auto pb-2">
        <div className="min-w-[580px] py-3">
          {/* Bovenste spronglabels (×10 / ×100) */}
          <div className="grid grid-cols-7 mb-1.5">
            {units.map((u, idx) => {
              if (idx === units.length - 1) return <div key={`top-${u.id}`} />;
              const inPath = idx >= minIdx && idx < maxIdx && goingRight;
              return (
                <div
                  key={`top-${u.id}`}
                  className={`text-center translate-x-1/2 text-xs math-num font-semibold transition-colors ${
                    inPath ? 'text-[#0E7C7B]' : 'text-[#526664]'
                  }`}
                >
                  ×{stepFactor} →
                </div>
              );
            })}
          </div>

          {/* Klikbare eenheden */}
          <div className="grid grid-cols-7 gap-2">
            {units.map((u) => {
              const isStart = u.id === fromId;
              const isEnd = u.id === toId;
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => handleUnitClick(u.id)}
                  className={`rounded-xl border px-2 py-3 text-center transition-all cursor-pointer ${
                    isStart && isEnd
                      ? 'bg-[#0E7C7B] border-[#0E7C7B] text-white'
                      : isStart
                      ? 'bg-[#E6F4F3] border-[#0E7C7B] text-[#0A6362] ring-2 ring-[#0E7C7B]/20'
                      : isEnd
                      ? 'bg-[#EEF7E6] border-[#68A832] text-[#3E6F18] ring-2 ring-[#68A832]/20'
                      : 'bg-white border-[#D9E2DF] text-[#142221] hover:border-[#0E7C7B]'
                  }`}
                >
                  <div className="math-num text-base font-bold">{u.label}</div>
                  {u.alias && (
                    <div className="text-[11px] opacity-80 mt-0.5 leading-tight">{u.alias}</div>
                  )}
                  {(isStart || isEnd) && (
                    <div className="text-[10px] font-semibold mt-1 uppercase tracking-wide">
                      {isStart && isEnd ? 'start/doel' : isStart ? 'van' : 'naar'}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Onderste spronglabels (:10 / :100) */}
          <div className="grid grid-cols-7 mt-1.5">
            {units.map((u, idx) => {
              if (idx === units.length - 1) return <div key={`bot-${u.id}`} />;
              const inPath = idx >= minIdx && idx < maxIdx && !goingRight && startIdx !== endIdx;
              return (
                <div
                  key={`bot-${u.id}`}
                  className={`text-center translate-x-1/2 text-xs math-num font-semibold transition-colors ${
                    inPath ? 'text-[#0E7C7B]' : 'text-[#526664]'
                  }`}
                >
                  ← :{stepFactor}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  // Visualisatie van Inhoud (m³ – dm³ – cm³ met verticale brug naar l – dl – cl – ml)
  const renderVolumeDiagram = () => {
    const kubiek = units.filter((u) => u.system === 'kubiek');
    const liter = units.filter((u) => u.system === 'liter');

    const renderUnitBtn = (u: (typeof units)[number]) => {
      const isStart = u.id === fromId;
      const isEnd = u.id === toId;
      return (
        <button
          key={u.id}
          type="button"
          onClick={() => handleUnitClick(u.id)}
          className={`w-full rounded-xl border px-3 py-3 text-center transition-all cursor-pointer ${
            isStart && isEnd
              ? 'bg-[#0E7C7B] border-[#0E7C7B] text-white'
              : isStart
              ? 'bg-[#E6F4F3] border-[#0E7C7B] text-[#0A6362] ring-2 ring-[#0E7C7B]/20'
              : isEnd
              ? 'bg-[#EEF7E6] border-[#68A832] text-[#3E6F18] ring-2 ring-[#68A832]/20'
              : 'bg-white border-[#D9E2DF] text-[#142221] hover:border-[#0E7C7B]'
          }`}
        >
          <div className="math-num text-base font-bold">{u.label}</div>
          {u.alias && <div className="text-[11px] opacity-80">{u.alias}</div>}
          {(isStart || isEnd) && (
            <div className="text-[10px] font-semibold mt-0.5 uppercase tracking-wide">
              {isStart && isEnd ? 'start/doel' : isStart ? 'van' : 'naar'}
            </div>
          )}
        </button>
      );
    };

    return (
      <div className="space-y-4 py-2">
        {/* Bovenste rij: m³ - dm³ - cm³ */}
        <div>
          <p className="text-xs font-semibold text-[#4B5E5C] mb-2">
            Kubieke maten (elke stap <span className="math-num text-[#0E7C7B]">× 1000</span> naar rechts,{' '}
            <span className="math-num text-[#0E7C7B]">: 1000</span> naar links)
          </p>
          <div className="grid grid-cols-3 gap-4 max-w-lg">
            {kubiek.map((u) => renderUnitBtn(u))}
          </div>
        </div>

        {/* Bruggetje dm³ = l en cm³ = ml */}
        <div className="grid grid-cols-3 gap-4 max-w-lg text-xs text-[#0E7C7B] font-semibold">
          <div />
          <div className="flex flex-col items-center">
            <ArrowDown className="w-4 h-4" aria-hidden="true" />
            <span>zelfde (1 dm³ = 1 l)</span>
          </div>
          <div className="flex flex-col items-center">
            <ArrowDown className="w-4 h-4" aria-hidden="true" />
            <span>zelfde (1 cm³ = 1 ml)</span>
          </div>
        </div>

        {/* Onderste rij: l - dl - cl - ml */}
        <div>
          <p className="text-xs font-semibold text-[#4B5E5C] mb-2">
            Litermaten (elke stap <span className="math-num text-[#0E7C7B]">× 10</span> naar rechts,{' '}
            <span className="math-num text-[#0E7C7B]">: 10</span> naar links)
          </p>
          <div className="grid grid-cols-4 gap-3 max-w-lg">
            {liter.map((u) => renderUnitBtn(u))}
          </div>
        </div>
      </div>
    );
  };

  const converterView = (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      <section className="lg:col-span-8 bg-white rounded-xl border border-[#D9E2DF] p-6 sm:p-8 space-y-6">
        {/* Keuze Lengte / Oppervlakte / Inhoud */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EEF3F1]">
          <div role="tablist" aria-label="Kies grootheid" className="inline-flex p-1 bg-[#EEF3F1] rounded-lg self-start">
            {DIMENSION_TABS.map((d) => (
              <button
                key={d.id}
                type="button"
                role="tab"
                aria-selected={dimension === d.id}
                onClick={() => switchDimension(d.id)}
                className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  dimension === d.id
                    ? 'bg-white text-[#142221] shadow-xs'
                    : 'text-[#4B5E5C] hover:text-[#142221]'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>

          <span className="text-xs math-num font-semibold text-[#0E7C7B]">
            {DIMENSION_TABS.find((d) => d.id === dimension)?.stepLabel}
          </span>
        </div>

        {/* Instructie bij klikken */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <p className="text-[#4B5E5C]">
            {pickTargetNext ? (
              <span className="text-[#0E7C7B] font-semibold">
                Klik nu op de doeleenheid waar je naartoe wilt rekenen.
              </span>
            ) : (
              <span>
                Klik een <strong>start-eenheid</strong> en daarna een <strong>doel-eenheid</strong> aan op de trap.
              </span>
            )}
          </p>
          <button
            type="button"
            onClick={() => {
              const prevFrom = fromId;
              setFromId(toId);
              setToId(prevFrom);
              setPickTargetNext(false);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#D9E2DF] text-[#142221] hover:border-[#0E7C7B] hover:text-[#0E7C7B] cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Wissel om</span>
          </button>
        </div>

        {/* Interactief schema */}
        {dimension === 'lengte' && renderLinearChain('10')}
        {dimension === 'oppervlakte' && renderLinearChain('100')}
        {dimension === 'inhoud' && renderVolumeDiagram()}

        {/* Invoer + Live resultaat */}
        <div className="bg-[#F6F8F7] rounded-xl border border-[#D9E2DF] p-5 space-y-4">
          <div className="flex flex-wrap items-end gap-4">
            <div className="w-40">
              <label htmlFor="metric-value" className="block text-xs font-semibold text-[#4B5E5C] mb-1">
                {tab === 'uitleg' ? 'Voorbeeldwaarde' : 'Jouw getal'} ({fromUnit.label})
              </label>
              <input
                id="metric-value"
                type="text"
                inputMode="decimal"
                value={valueStr}
                onChange={(e) => setValueStr(e.target.value)}
                className="w-full px-3 py-2 text-base math-num bg-white border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
              />
            </div>

            {conversion && (
              <div className="flex-1 min-w-[220px] bg-white rounded-lg border border-[#CFE4BC] px-4 py-2.5">
                <p className="text-xs text-[#4B5E5C]">Uitkomst</p>
                <p className="math-num text-lg sm:text-xl font-bold text-[#3E6F18]">
                  {formatNL(parsedVal!, 6)} {fromUnit.label} = {formatNL(conversion.result, 6)}{' '}
                  {toUnit.label}
                </p>
              </div>
            )}
          </div>

          {!valid ? (
            <p className="text-sm text-[#991B1B]">Vul een geldig getal in (bijvoorbeeld 2,5).</p>
          ) : conversion && conversion.steps.length > 0 ? (
            <div className="pt-2 border-t border-[#D9E2DF]">
              <p className="text-xs font-semibold text-[#4B5E5C] mb-2">
                Route op de rekenkaart (totaal: <span className="math-num text-[#0E7C7B]">{conversion.displayFactor}</span>):
              </p>
              <ol className="flex flex-wrap gap-2 text-xs">
                {conversion.steps.map((s, idx) => (
                  <li
                    key={`${s.from}-${s.to}-${idx}`}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-[#D9E2DF] math-num text-[#142221]"
                  >
                    {s.from} <span className="text-[#0E7C7B] font-semibold">({s.operation})</span> → {s.to}
                  </li>
                ))}
              </ol>
            </div>
          ) : (
            <p className="text-xs text-[#4B5E5C]">
              Je hebt dezelfde start- en doeleenheid gekozen. Klik een andere eenheid om een omrekening te zien.
            </p>
          )}
        </div>
      </section>

      <aside className="lg:col-span-4 space-y-5">
        <div className="bg-white rounded-xl border border-[#D9E2DF] p-5 space-y-3">
          <h3 className="font-display text-sm font-bold text-[#142221]">
            Ezelsbruggetjes van de kaart
          </h3>
          <ul className="space-y-2.5 text-sm text-[#4B5E5C]">
            <li className="p-3 rounded-lg bg-[#F6F8F7] border border-[#D9E2DF]">
              <strong className="text-[#142221]">Lengte (geen exponent):</strong> elke stap is{' '}
              <span className="math-num font-semibold text-[#0E7C7B]">× 10</span> of{' '}
              <span className="math-num font-semibold text-[#0E7C7B]">: 10</span> (1 nul).
            </li>
            <li className="p-3 rounded-lg bg-[#F6F8F7] border border-[#D9E2DF]">
              <strong className="text-[#142221]">Oppervlakte (²):</strong> elke stap is{' '}
              <span className="math-num font-semibold text-[#0E7C7B]">× 100</span> of{' '}
              <span className="math-num font-semibold text-[#0E7C7B]">: 100</span> (2 nullen). Onthoud:{' '}
              <span className="math-num">hm² = hectare</span> en <span className="math-num">dam² = are</span>.
            </li>
            <li className="p-3 rounded-lg bg-[#F6F8F7] border border-[#D9E2DF]">
              <strong className="text-[#142221]">Inhoud (³ en liter):</strong> kubieke stappen zijn{' '}
              <span className="math-num font-semibold text-[#0E7C7B]">× 1000</span> of{' '}
              <span className="math-num font-semibold text-[#0E7C7B]">: 1000</span> (3 nullen).{' '}
              <span className="math-num font-semibold">m³ = kuub</span>,{' '}
              <span className="math-num font-semibold">1 dm³ = 1 l</span> en{' '}
              <span className="math-num font-semibold">1 cm³ = 1 ml</span>.
            </li>
          </ul>
        </div>

        <div className="bg-[#EEF7E6] rounded-xl border border-[#CFE4BC] p-4">
          <p className="text-xs font-semibold text-[#3E6F18] mb-1">Vuistregel van de kaart</p>
          <p className="text-sm text-[#142221] leading-relaxed">{meta.coreRule}</p>
        </div>
      </aside>
    </div>
  );

  if (tab === 'uitleg') {
    return converterView;
  }

  return (
    <div className="space-y-6">
      <div className="inline-flex p-1 bg-[#EEF3F1] rounded-lg">
        <button
          type="button"
          onClick={() => setTryMode('zelf')}
          className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            tryMode === 'zelf'
              ? 'bg-white text-[#142221] shadow-xs'
              : 'text-[#4B5E5C] hover:text-[#142221]'
          }`}
        >
          Stap voor stap zelf oplossen
        </button>
        <button
          type="button"
          onClick={() => setTryMode('eigen')}
          className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            tryMode === 'eigen'
              ? 'bg-white text-[#142221] shadow-xs'
              : 'text-[#4B5E5C] hover:text-[#142221]'
          }`}
        >
          Eigen omrekening maken
        </button>
      </div>

      {tryMode === 'zelf' ? (
        <InteractiveMetricBuilder coreRule={meta.coreRule} />
      ) : (
        converterView
      )}
    </div>
  );
}
