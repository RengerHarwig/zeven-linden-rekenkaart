import { useState } from 'react';
import { ArrowDown, ArrowRight, Calculator, RotateCcw } from 'lucide-react';
import { CardId } from '../types/rekenkaart';
import { formatNL, gcd, parseNL, simplifyFraction } from '../utils/math';
import { Fraction, RatioTable } from './MathDisplay';

type ToolKind = 'verhouding' | 'breuken' | 'metriek' | 'volgorde';
type FractionOp = '+' | '-' | '×' | ':';
type MetricDim = 'lengte' | 'oppervlakte' | 'inhoud';

interface KladRekenhulpProps {
  cardId: CardId;
}

function defaultToolForCard(cardId: CardId): ToolKind {
  if (cardId === 1 || cardId === 2 || cardId === 8) return 'verhouding';
  if (cardId === 3) return 'volgorde';
  if (cardId === 4 || cardId === 5 || cardId === 6) return 'breuken';
  return 'metriek';
}

function defaultFractionOpForCard(cardId: CardId): FractionOp {
  if (cardId === 5) return '×';
  if (cardId === 6) return ':';
  return '+';
}

const TOOL_TABS: { id: ToolKind; label: string }[] = [
  { id: 'verhouding', label: 'Verhoudingstabel' },
  { id: 'breuken', label: 'Breuken' },
  { id: 'metriek', label: 'Metrieke trap' },
  { id: 'volgorde', label: 'Rekenvolgorde' },
];

const METRIC_UNITS: Record<MetricDim, { id: string; label: string; factorToBase: number }[]> = {
  lengte: [
    { id: 'km', label: 'km', factorToBase: 1000 },
    { id: 'hm', label: 'hm', factorToBase: 100 },
    { id: 'dam', label: 'dam', factorToBase: 10 },
    { id: 'm', label: 'm', factorToBase: 1 },
    { id: 'dm', label: 'dm', factorToBase: 0.1 },
    { id: 'cm', label: 'cm', factorToBase: 0.01 },
    { id: 'mm', label: 'mm', factorToBase: 0.001 },
  ],
  oppervlakte: [
    { id: 'km2', label: 'km²', factorToBase: 1_000_000 },
    { id: 'hm2', label: 'hm² (ha)', factorToBase: 10_000 },
    { id: 'dam2', label: 'dam² (are)', factorToBase: 100 },
    { id: 'm2', label: 'm²', factorToBase: 1 },
    { id: 'dm2', label: 'dm²', factorToBase: 0.01 },
    { id: 'cm2', label: 'cm²', factorToBase: 0.0001 },
    { id: 'mm2', label: 'mm²', factorToBase: 0.000001 },
  ],
  inhoud: [
    { id: 'm3', label: 'm³', factorToBase: 1000 },
    { id: 'dm3', label: 'dm³ (= l)', factorToBase: 1 },
    { id: 'cm3', label: 'cm³ (= ml)', factorToBase: 0.001 },
    { id: 'l', label: 'l', factorToBase: 1 },
    { id: 'dl', label: 'dl', factorToBase: 0.1 },
    { id: 'cl', label: 'cl', factorToBase: 0.01 },
    { id: 'ml', label: 'ml', factorToBase: 0.001 },
  ],
};

export function KladRekenhulp({ cardId }: KladRekenhulpProps) {
  const [tool, setTool] = useState<ToolKind>(() => defaultToolForCard(cardId));

  // --- Verhoudingstabel state ---
  const [topLabel, setTopLabel] = useState(cardId === 8 ? 'Afstand (m)' : 'Boven');
  const [bottomLabel, setBottomLabel] = useState(cardId === 8 ? 'Tijd (sec)' : 'Onder');
  const [startTopStr, setStartTopStr] = useState('');
  const [startBottomStr, setStartBottomStr] = useState('');
  const [knownRow, setKnownRow] = useState<'top' | 'bottom'>('bottom');
  const [targetStr, setTargetStr] = useState('');
  const [showRatioCalc, setShowRatioCalc] = useState(false);

  // --- Breuken state ---
  const [fracOp, setFracOp] = useState<FractionOp>(() => defaultFractionOpForCard(cardId));
  const [n1, setN1] = useState('');
  const [d1, setD1] = useState('');
  const [n2, setN2] = useState('');
  const [d2, setD2] = useState('');
  const [showFracCalc, setShowFracCalc] = useState(false);

  // --- Metriek state ---
  const [metricDim, setMetricDim] = useState<MetricDim>('lengte');
  const [metricFrom, setMetricFrom] = useState('m');
  const [metricTo, setMetricTo] = useState('cm');
  const [metricValStr, setMetricValStr] = useState('');

  // --- Rekenvolgorde kladnotities ---
  const [scratchLines, setScratchLines] = useState('');

  const resetRatio = () => {
    setStartTopStr('');
    setStartBottomStr('');
    setTargetStr('');
    setShowRatioCalc(false);
  };

  // Berekening verhoudingstabel
  const topVal = parseNL(startTopStr);
  const bottomVal = parseNL(startBottomStr);
  const targetVal = parseNL(targetStr);
  const startKnown = knownRow === 'top' ? topVal : bottomVal;
  const startOther = knownRow === 'top' ? bottomVal : topVal;
  const ratioValid =
    topVal !== null &&
    bottomVal !== null &&
    targetVal !== null &&
    startKnown !== null &&
    startKnown !== 0 &&
    startOther !== null;

  const viaOneOther = ratioValid ? startOther / startKnown : 0;
  const finalOther = ratioValid ? viaOneOther * targetVal : 0;

  const divArrow = startKnown !== null ? `: ${formatNL(startKnown, 3)}` : ': ...';
  const mulArrow = targetVal !== null ? `× ${formatNL(targetVal, 3)}` : '× ...';

  const topCells: [string, string, string] =
    knownRow === 'top'
      ? [
          topVal !== null ? formatNL(topVal, 3) : '...',
          '1',
          targetVal !== null ? formatNL(targetVal, 3) : '...',
        ]
      : [
          topVal !== null ? formatNL(topVal, 3) : '...',
          showRatioCalc && ratioValid ? formatNL(viaOneOther, 3) : '...',
          showRatioCalc && ratioValid ? formatNL(finalOther, 3) : '?',
        ];

  const bottomCells: [string, string, string] =
    knownRow === 'bottom'
      ? [
          bottomVal !== null ? formatNL(bottomVal, 3) : '...',
          '1',
          targetVal !== null ? formatNL(targetVal, 3) : '...',
        ]
      : [
          bottomVal !== null ? formatNL(bottomVal, 3) : '...',
          showRatioCalc && ratioValid ? formatNL(viaOneOther, 3) : '...',
          showRatioCalc && ratioValid ? formatNL(finalOther, 3) : '?',
        ];

  // Berekening breuken
  const pN1 = Number.parseInt(n1.trim(), 10);
  const pD1 = Number.parseInt(d1.trim(), 10);
  const pN2 = Number.parseInt(n2.trim(), 10);
  const pD2 = Number.parseInt(d2.trim(), 10);
  const fracValid =
    Number.isInteger(pN1) &&
    Number.isInteger(pD1) &&
    Number.isInteger(pN2) &&
    Number.isInteger(pD2) &&
    /^-?\d+$/.test(n1.trim()) &&
    /^-?\d+$/.test(d1.trim()) &&
    /^-?\d+$/.test(n2.trim()) &&
    /^-?\d+$/.test(d2.trim()) &&
    pD1 !== 0 &&
    pD2 !== 0 &&
    !(fracOp === ':' && pN2 === 0);

  let fracRawNum = 0;
  let fracRawDen = 1;
  if (fracValid) {
    if (fracOp === '+') {
      fracRawNum = pN1 * pD2 + pN2 * pD1;
      fracRawDen = pD1 * pD2;
    } else if (fracOp === '-') {
      fracRawNum = pN1 * pD2 - pN2 * pD1;
      fracRawDen = pD1 * pD2;
    } else if (fracOp === '×') {
      fracRawNum = pN1 * pN2;
      fracRawDen = pD1 * pD2;
    } else {
      fracRawNum = pN1 * pD2;
      fracRawDen = pD1 * pN2;
    }
  }
  const fracSimplified = fracValid ? simplifyFraction(fracRawNum, fracRawDen) : { num: 0, den: 1 };
  const fracDivisor = fracValid ? gcd(fracRawNum, fracRawDen) : 1;

  // Berekening metriek
  const metricList = METRIC_UNITS[metricDim];
  const fromUnitObj = metricList.find((u) => u.id === metricFrom) ?? metricList[0];
  const toUnitObj = metricList.find((u) => u.id === metricTo) ?? metricList[metricList.length - 1];
  const metricNum = parseNL(metricValStr);
  const metricFactor = fromUnitObj.factorToBase / toUnitObj.factorToBase;
  const metricResult = metricNum !== null ? metricNum * metricFactor : null;

  const switchMetricDim = (next: MetricDim) => {
    setMetricDim(next);
    if (next === 'lengte') {
      setMetricFrom('m');
      setMetricTo('cm');
    } else if (next === 'oppervlakte') {
      setMetricFrom('m2');
      setMetricTo('cm2');
    } else {
      setMetricFrom('dm3');
      setMetricTo('ml');
    }
  };

  return (
    <div className="rounded-xl border border-[#0E7C7B]/35 bg-[#F6F8F7] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#D9E2DF]">
        <div className="flex items-center gap-2">
          <Calculator className="w-4 h-4 text-[#0E7C7B]" aria-hidden="true" />
          <p className="text-xs sm:text-sm font-semibold text-[#142221]">
            Online klad-rekenhulp
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Kies soort klad-rekenhulp"
          className="inline-flex flex-wrap gap-1 p-0.5 bg-[#E6EEEC] rounded-lg"
        >
          {TOOL_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tool === t.id}
              onClick={() => setTool(t.id)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                tool === t.id
                  ? 'bg-white text-[#142221] shadow-xs'
                  : 'text-[#4B5E5C] hover:text-[#142221]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. ONLINE VERHOUDINGSTABEL */}
      {tool === 'verhouding' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-[#4B5E5C]">
              Vul de getallen uit de opgave in. De tabel zet automatisch de{' '}
              <strong className="text-[#142221]">1</strong> in het midden en toont de bogen.
            </p>
            {cardId === 8 && (
              <button
                type="button"
                onClick={() => {
                  setTopLabel('Afstand (m)');
                  setBottomLabel('Tijd (sec)');
                  setKnownRow('bottom');
                  setTargetStr('3600');
                  setShowRatioCalc(false);
                }}
                className="text-xs font-semibold text-[#0E7C7B] hover:text-[#0A6362] underline underline-offset-4 cursor-pointer"
              >
                Zet doel op 3600 sec (1 uur)
              </button>
            )}
          </div>

          {/* Korte invulvelden */}
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="bg-white rounded-lg border border-[#D9E2DF] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="klad-top-label" className="text-xs font-semibold text-[#4B5E5C]">
                  Bovenste rij
                </label>
                <input
                  id="klad-top-label"
                  type="text"
                  maxLength={24}
                  value={topLabel}
                  onChange={(e) => setTopLabel(e.target.value)}
                  className="w-28 px-2 py-0.5 text-xs bg-[#F6F8F7] border border-[#D9E2DF] rounded text-[#142221] focus:border-[#0E7C7B] outline-none"
                  aria-label="Naam bovenste rij"
                />
              </div>
              <input
                type="text"
                inputMode="decimal"
                value={startTopStr}
                onChange={(e) => {
                  setStartTopStr(e.target.value);
                  setShowRatioCalc(false);
                }}
                placeholder="Startgetal boven..."
                aria-label="Startgetal bovenste rij"
                className="w-full px-3 py-2 text-sm math-num bg-white border border-[#C6D4D0] rounded-lg text-[#142221] placeholder:text-[#526664] focus:border-[#0E7C7B] outline-none"
              />
            </div>

            <div className="bg-white rounded-lg border border-[#D9E2DF] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="klad-bot-label" className="text-xs font-semibold text-[#4B5E5C]">
                  Onderste rij
                </label>
                <input
                  id="klad-bot-label"
                  type="text"
                  maxLength={24}
                  value={bottomLabel}
                  onChange={(e) => setBottomLabel(e.target.value)}
                  className="w-28 px-2 py-0.5 text-xs bg-[#F6F8F7] border border-[#D9E2DF] rounded text-[#142221] focus:border-[#0E7C7B] outline-none"
                  aria-label="Naam onderste rij"
                />
              </div>
              <input
                type="text"
                inputMode="decimal"
                value={startBottomStr}
                onChange={(e) => {
                  setStartBottomStr(e.target.value);
                  setShowRatioCalc(false);
                }}
                placeholder="Startgetal onder..."
                aria-label="Startgetal onderste rij"
                className="w-full px-3 py-2 text-sm math-num bg-white border border-[#C6D4D0] rounded-lg text-[#142221] placeholder:text-[#526664] focus:border-[#0E7C7B] outline-none"
              />
            </div>
          </div>

          <div className="bg-white rounded-lg border border-[#D9E2DF] p-3 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#4B5E5C] shrink-0">
              <span>Naar welk getal reken je?</span>
              <div className="inline-flex p-0.5 bg-[#EEF3F1] rounded-md">
                <button
                  type="button"
                  onClick={() => {
                    setKnownRow('top');
                    setShowRatioCalc(false);
                  }}
                  className={`px-2 py-1 text-xs rounded cursor-pointer ${
                    knownRow === 'top'
                      ? 'bg-white text-[#142221] font-semibold shadow-xs'
                      : 'text-[#4B5E5C]'
                  }`}
                >
                  Boven
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setKnownRow('bottom');
                    setShowRatioCalc(false);
                  }}
                  className={`px-2 py-1 text-xs rounded cursor-pointer ${
                    knownRow === 'bottom'
                      ? 'bg-white text-[#142221] font-semibold shadow-xs'
                      : 'text-[#4B5E5C]'
                  }`}
                >
                  Onder
                </button>
              </div>
            </div>

            <input
              type="text"
              inputMode="decimal"
              value={targetStr}
              onChange={(e) => {
                setTargetStr(e.target.value);
                setShowRatioCalc(false);
              }}
              placeholder="Doelgetal rechts..."
              aria-label="Doelgetal aan de rechterkant van de verhoudingstabel"
              className="flex-1 px-3 py-2 text-sm math-num bg-white border border-[#C6D4D0] rounded-lg text-[#142221] placeholder:text-[#526664] focus:border-[#0E7C7B] outline-none"
            />
          </div>

          {/* Live Zeven Linden Verhoudingstabel */}
          <div className="bg-white rounded-xl border border-[#D9E2DF] p-3 sm:p-4">
            <RatioTable
              caption="Klad-verhoudingstabel via 1"
              rowHeaders={[topLabel.trim() || 'Boven', bottomLabel.trim() || 'Onder']}
              topCells={topCells}
              bottomCells={bottomCells}
              topArrows={ratioValid ? [divArrow, mulArrow] : undefined}
              bottomArrows={ratioValid ? [divArrow, mulArrow] : undefined}
              highlightMiddle={knownRow}
              highlightRight={showRatioCalc && ratioValid ? (knownRow === 'top' ? 'bottom' : 'top') : 'none'}
              showArrows={ratioValid}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!ratioValid}
                onClick={() => setShowRatioCalc((prev) => !prev)}
                className="px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg text-white bg-[#0E7C7B] hover:bg-[#0A6362] disabled:opacity-45 cursor-pointer disabled:cursor-default"
              >
                {showRatioCalc ? 'Verberg tussenstap & uitkomst' : 'Reken via 1 uit'}
              </button>

              <button
                type="button"
                onClick={resetRatio}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-lg border border-[#D9E2DF] bg-white text-[#4B5E5C] hover:text-[#142221] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Leegmaken</span>
              </button>
            </div>

            {showRatioCalc && ratioValid && (
              <p className="text-xs sm:text-sm math-num font-semibold text-[#3E6F18]">
                {formatNL(startOther, 3)} : {formatNL(startKnown, 3)} × {formatNL(targetVal, 3)} ={' '}
                {formatNL(finalOther, 3)}
              </p>
            )}
          </div>
        </div>
      )}

      {/* 2. BREUKENHULP */}
      {tool === 'breuken' && (
        <div className="space-y-4">
          <p className="text-xs text-[#4B5E5C]">
            Vul twee breuken in en kies de bewerking om de tussenstappen volgens de rekenkaart te
            zien.
          </p>

          <div className="bg-white rounded-xl border border-[#D9E2DF] p-4 flex flex-wrap items-center justify-center gap-3">
            <div className="flex flex-col items-center gap-1">
              <input
                type="text"
                inputMode="numeric"
                value={n1}
                onChange={(e) => {
                  setN1(e.target.value);
                  setShowFracCalc(false);
                }}
                placeholder="t1"
                aria-label="Teller eerste breuk"
                className="w-16 text-center py-1 text-base math-num font-semibold border border-[#C6D4D0] rounded-md text-[#142221] placeholder:text-[#526664] focus:border-[#0E7C7B] outline-none"
              />
              <span className="w-16 h-0.5 bg-[#142221]" aria-hidden="true" />
              <input
                type="text"
                inputMode="numeric"
                value={d1}
                onChange={(e) => {
                  setD1(e.target.value);
                  setShowFracCalc(false);
                }}
                placeholder="n1"
                aria-label="Noemer eerste breuk"
                className="w-16 text-center py-1 text-base math-num font-semibold border border-[#C6D4D0] rounded-md text-[#142221] placeholder:text-[#526664] focus:border-[#0E7C7B] outline-none"
              />
            </div>

            <div className="inline-flex p-1 bg-[#EEF3F1] rounded-lg gap-1">
              {(['+', '-', '×', ':'] as FractionOp[]).map((op) => (
                <button
                  key={op}
                  type="button"
                  onClick={() => {
                    setFracOp(op);
                    setShowFracCalc(false);
                  }}
                  aria-pressed={fracOp === op}
                  className={`w-8 h-8 math-num font-bold rounded-md cursor-pointer ${
                    fracOp === op
                      ? 'bg-[#0E7C7B] text-white'
                      : 'text-[#4B5E5C] hover:bg-white hover:text-[#142221]'
                  }`}
                >
                  {op}
                </button>
              ))}
            </div>

            <div className="flex flex-col items-center gap-1">
              <input
                type="text"
                inputMode="numeric"
                value={n2}
                onChange={(e) => {
                  setN2(e.target.value);
                  setShowFracCalc(false);
                }}
                placeholder="t2"
                aria-label="Teller tweede breuk"
                className="w-16 text-center py-1 text-base math-num font-semibold border border-[#C6D4D0] rounded-md text-[#142221] placeholder:text-[#526664] focus:border-[#0E7C7B] outline-none"
              />
              <span className="w-16 h-0.5 bg-[#142221]" aria-hidden="true" />
              <input
                type="text"
                inputMode="numeric"
                value={d2}
                onChange={(e) => {
                  setD2(e.target.value);
                  setShowFracCalc(false);
                }}
                placeholder="n2"
                aria-label="Noemer tweede breuk"
                className="w-16 text-center py-1 text-base math-num font-semibold border border-[#C6D4D0] rounded-md text-[#142221] placeholder:text-[#526664] focus:border-[#0E7C7B] outline-none"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={!fracValid}
            onClick={() => setShowFracCalc((prev) => !prev)}
            className="px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg text-white bg-[#0E7C7B] hover:bg-[#0A6362] disabled:opacity-45 cursor-pointer disabled:cursor-default"
          >
            {showFracCalc ? 'Verberg tussenstappen' : 'Toon tussenstappen'}
          </button>

          {showFracCalc && fracValid && (
            <div className="bg-white rounded-xl border border-[#D9E2DF] p-4 space-y-2 text-sm text-[#142221]">
              {(fracOp === '+' || fracOp === '-') && (
                <p>
                  Gelijknamig maken:{' '}
                  <span className="math-num font-semibold">
                    {pN1 * pD2}/{pD1 * pD2} {fracOp} {pN2 * pD1}/{pD1 * pD2} = {fracRawNum}/
                    {fracRawDen}
                  </span>
                </p>
              )}
              {fracOp === '×' && (
                <p>
                  Teller × teller en noemer × noemer:{' '}
                  <span className="math-num font-semibold">
                    ({pN1} × {pN2}) / ({pD1} × {pD2}) = {fracRawNum}/{fracRawDen}
                  </span>
                </p>
              )}
              {fracOp === ':' && (
                <p>
                  Delen door een breuk = vermenigvuldigen met het omgekeerde:{' '}
                  <span className="math-num font-semibold">
                    {pN1}/{pD1} × {pD2}/{pN2} = {fracRawNum}/{fracRawDen}
                  </span>
                </p>
              )}
              <div className="flex items-center gap-2 pt-1">
                <span className="text-xs font-semibold text-[#3E6F18]">Vereenvoudigd:</span>
                {fracSimplified.den === 1 ? (
                  <span className="math-num font-bold text-[#3E6F18] text-base">
                    {fracSimplified.num}
                  </span>
                ) : (
                  <Fraction
                    numerator={fracSimplified.num}
                    denominator={fracSimplified.den}
                    size="sm"
                    accent="green"
                  />
                )}
                {fracDivisor > 1 && (
                  <span className="text-xs text-[#4B5E5C]">(gedeeld door {fracDivisor})</span>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. METRIEKE TRAP */}
      {tool === 'metriek' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex p-0.5 bg-[#E6EEEC] rounded-lg">
              {(
                [
                  { id: 'lengte', label: 'Lengte (×10)' },
                  { id: 'oppervlakte', label: 'Oppervlakte (×100)' },
                  { id: 'inhoud', label: 'Inhoud (×1000 / liter)' },
                ] as const
              ).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => switchMetricDim(d.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    metricDim === d.id
                      ? 'bg-white text-[#142221] shadow-xs'
                      : 'text-[#4B5E5C] hover:text-[#142221]'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-[#D9E2DF] p-4 space-y-3">
            <div className="grid sm:grid-cols-3 gap-2.5 items-end">
              <div>
                <label htmlFor="klad-metric-val" className="block text-xs font-semibold text-[#4B5E5C] mb-1">
                  Getal
                </label>
                <input
                  id="klad-metric-val"
                  type="text"
                  inputMode="decimal"
                  value={metricValStr}
                  onChange={(e) => setMetricValStr(e.target.value)}
                  placeholder="Bijv. 2,5"
                  className="w-full px-3 py-2 text-sm math-num bg-white border border-[#C6D4D0] rounded-lg text-[#142221] placeholder:text-[#526664] focus:border-[#0E7C7B] outline-none"
                />
              </div>

              <div>
                <label htmlFor="klad-metric-from" className="block text-xs font-semibold text-[#4B5E5C] mb-1">
                  Van eenheid
                </label>
                <select
                  id="klad-metric-from"
                  value={metricFrom}
                  onChange={(e) => setMetricFrom(e.target.value)}
                  className="w-full px-2.5 py-2 text-sm bg-white border border-[#C6D4D0] rounded-lg text-[#142221] focus:border-[#0E7C7B] outline-none"
                >
                  {metricList.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="klad-metric-to" className="block text-xs font-semibold text-[#4B5E5C] mb-1">
                  Naar eenheid
                </label>
                <select
                  id="klad-metric-to"
                  value={metricTo}
                  onChange={(e) => setMetricTo(e.target.value)}
                  className="w-full px-2.5 py-2 text-sm bg-white border border-[#C6D4D0] rounded-lg text-[#142221] focus:border-[#0E7C7B] outline-none"
                >
                  {metricList.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {metricDim === 'inhoud' && (
              <p className="text-xs text-[#0A6362] font-medium flex items-center gap-1.5">
                <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Onthoud het bruggetje: 1 dm³ = 1 l en 1 cm³ = 1 ml</span>
              </p>
            )}

            <div className="rounded-lg bg-[#EEF7E6] border border-[#CFE4BC] px-3.5 py-2.5 text-sm text-[#142221] flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-[#4B5E5C]">
                Omrekenfactor:{' '}
                <strong className="math-num text-[#0A6362]">
                  {metricFactor >= 1
                    ? `× ${formatNL(metricFactor, 6)}`
                    : `: ${formatNL(1 / metricFactor, 6)}`}
                </strong>
              </span>
              {metricResult !== null && metricNum !== null && (
                <span className="math-num font-bold text-[#3E6F18] inline-flex items-center gap-1.5">
                  <span>
                    {formatNL(metricNum, 4)} {fromUnitObj.label}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {formatNL(metricResult, 6)} {toUnitObj.label}
                  </span>
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4. REKENVOLGORDE SPIEKKAART + KLADREGELS */}
      {tool === 'volgorde' && (
        <div className="space-y-3">
          <ol className="grid sm:grid-cols-2 gap-2 text-xs text-[#142221]">
            <li className="bg-white rounded-lg border border-[#D9E2DF] px-3 py-2">
              <strong className="text-[#0E7C7B]">1.</strong> Alles binnen de <strong>haakjes</strong>{' '}
              ( )
            </li>
            <li className="bg-white rounded-lg border border-[#D9E2DF] px-3 py-2">
              <strong className="text-[#0E7C7B]">2.</strong> <strong>Machten</strong> (x²) en{' '}
              <strong>wortels</strong> (√)
            </li>
            <li className="bg-white rounded-lg border border-[#D9E2DF] px-3 py-2">
              <strong className="text-[#0E7C7B]">3.</strong> <strong>× en :</strong> van links naar
              rechts
            </li>
            <li className="bg-white rounded-lg border border-[#D9E2DF] px-3 py-2">
              <strong className="text-[#0E7C7B]">4.</strong> <strong>+ en −</strong> van links naar
              rechts
            </li>
          </ol>

          <div>
            <label htmlFor="klad-volgorde-notities" className="block text-xs font-semibold text-[#4B5E5C] mb-1">
              Kladblaadje voor je tussenstappen
            </label>
            <textarea
              id="klad-volgorde-notities"
              rows={3}
              value={scratchLines}
              onChange={(e) => setScratchLines(e.target.value)}
              placeholder="Schrijf hier stap voor stap je tussenuitkomsten onder elkaar..."
              className="w-full px-3 py-2 text-sm math-num bg-white border border-[#C6D4D0] rounded-lg text-[#142221] placeholder:text-[#526664] focus:border-[#0E7C7B] outline-none"
            />
          </div>
        </div>
      )}
    </div>
  );
}
