import { useState } from 'react';
import { getCardMeta } from '../../data/cards';
import { WorkspaceTab } from '../../types/rekenkaart';
import { formatNL, parseNL } from '../../utils/math';
import { RatioTable, StepItem, StepSidebar } from '../MathDisplay';
import { InteractiveRatioBuilder, RatioBuilderProblem } from '../InteractiveRatioBuilder';

const CARD8_BUILDER_PROBLEMS: RatioBuilderProblem[] = [
  {
    id: 'c8-fietsen',
    label: 'Fietsen (met minuten omrekenen)',
    story: 'Je fietst 600 meter in 2 minuten. Reken eerst de tijd om naar seconden, vul de verhoudingstabel in naar 3600 sec (1 uur) en reken om naar km/uur.',
    rowHeaders: ['Afstand', 'Tijd'],
    topUnit: 'm',
    bottomUnit: 'sec',
    knownRow: 'bottom',
    startTop: 600,
    startBottom: 120,
    targetKnown: 3600,
    expectedTableAnswer: 18000,
    tableAnswerUnit: 'm',
    tableTolerance: 1,
    prepStep: {
      prompt: 'Reken eerst 2 minuten om naar seconden:',
      choices: ['60 sec', '120 sec', '200 sec'],
      correctChoice: '120 sec',
      explanation: '2 minuten × 60 = 120 seconden. Nu kun je 120 sec in de tabel zetten.',
    },
    finalStep: {
      title: 'Omrekenen naar km/uur',
      prompt: 'Je legt 18.000 meter af in 1 uur (3600 sec). Hoeveel km/uur is dat?',
      hint: '1000 meter = 1 km, dus 18.000 : 1000 = ?',
      expected: 18,
      unit: 'km/uur',
      tolerance: 0.05,
      explanation: '18.000 m : 1000 = 18 km in 1 uur, dus 18 km/uur (en per 1 sec is dat 5 m/s).',
    },
  },
  {
    id: 'c8-schaatsen',
    label: 'Schaatsen op de 500 meter',
    story: 'Een schaatser rijdt 500 meter in 50 seconden. Bereken via 1 sec de afstand in 3600 sec (1 uur) en daarna de snelheid in km/uur.',
    rowHeaders: ['Afstand', 'Tijd'],
    topUnit: 'm',
    bottomUnit: 'sec',
    knownRow: 'bottom',
    startTop: 500,
    startBottom: 50,
    targetKnown: 3600,
    expectedTableAnswer: 36000,
    tableAnswerUnit: 'm',
    tableTolerance: 1,
    finalStep: {
      title: 'Omrekenen naar km/uur',
      prompt: 'De schaatser legt 36.000 meter af in 1 uur. Hoeveel km/uur is dat?',
      hint: '36.000 : 1000 = ?',
      expected: 36,
      unit: 'km/uur',
      tolerance: 0.05,
      explanation: '36.000 m : 1000 = 36 km/uur (en 500 : 50 = 10 m/s).',
    },
  },
  {
    id: 'c8-sprinter',
    label: 'Hardlopen op de 200 meter',
    story: 'Een sprinter loopt 200 meter in 25 seconden. Bereken via 1 sec de afstand in 3600 sec (1 uur) en daarna de snelheid in km/uur.',
    rowHeaders: ['Afstand', 'Tijd'],
    topUnit: 'm',
    bottomUnit: 'sec',
    knownRow: 'bottom',
    startTop: 200,
    startBottom: 25,
    targetKnown: 3600,
    expectedTableAnswer: 28800,
    tableAnswerUnit: 'm',
    tableTolerance: 1,
    finalStep: {
      title: 'Omrekenen naar km/uur',
      prompt: 'De sprinter legt 28.800 meter af in 1 uur. Hoeveel km/uur is dat?',
      hint: '28.800 : 1000 = ?',
      expected: 28.8,
      unit: 'km/uur',
      tolerance: 0.05,
      explanation: '28.800 m : 1000 = 28,8 km/uur (en 200 : 25 = 8 m/s).',
    },
  },
];

const STEPS: StepItem[] = [
  {
    title: 'Reken de gegevens om naar de juiste eenheden',
    description: 'Afstand = 548 meter. Tijd = 2 minuten × 60 = 120 sec. Daar tel je 17 sec bij op → 137 sec.',
  },
  {
    title: 'Reken meter per seconde uit met een verhoudingstabel',
    description: 'Deel zowel onder als boven door 137 om op 1 seconde uit te komen: 548 : 137 = 4 m/s.',
  },
  {
    title: 'Reken door van m/s naar km/uur via 3600 sec',
    description: '1 uur = 3600 sec. Doe boven en onder × 3600: 4 × 3600 = 14.400 m = 14,4 km in 1 uur (14,4 km/uur).',
  },
];

export function SnelheidModule({ tab }: { tab: WorkspaceTab }) {
  const meta = getCardMeta(8);
  const [step, setStep] = useState(0);

  // Zelf proberen state
  const [mode, setMode] = useState<'invullen' | 'afstand-tijd' | 'omrekenen'>('invullen');
  const [afstandStr, setAfstandStr] = useState('548');
  const [minutenStr, setMinutenStr] = useState('2');
  const [secondenStr, setSecondenStr] = useState('17');
  const [msInputStr, setMsInputStr] = useState('4');

  if (tab === 'uitleg') {
    return (
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 bg-white rounded-xl border border-[#D9E2DF] p-6 sm:p-8 space-y-6">
          <div className="pb-5 border-b border-[#EEF3F1]">
            <p className="text-xs font-semibold text-[#0E7C7B] mb-1.5">Voorbeeldvraag van de kaart</p>
            <p className="text-base sm:text-lg font-medium text-[#142221]">
              Je legt <span className="math-num font-semibold">548 meter</span> af in{' '}
              <span className="math-num font-semibold">2 minuten en 17 sec</span>. Hoeveel meter per
              seconde is dat? En hoeveel kilometer per uur?
            </p>
          </div>

          {/* Stap 1: eenheden omrekenen */}
          <div
            className={`rounded-xl border p-5 transition-colors ${
              step === 0 ? 'bg-[#E6F4F3]/60 border-[#0E7C7B]' : 'bg-[#F6F8F7] border-[#D9E2DF]'
            }`}
          >
            <p className="text-xs font-semibold text-[#0E7C7B] mb-2">
              Stap 1 — Eenheden gelijk maken (meters en seconden)
            </p>
            <div className="space-y-1 text-sm sm:text-base math-num text-[#142221]">
              <p>Afstand = 548 meter</p>
              <p>Tijd = 2 minuten × 60 = 120 sec</p>
              <p className="font-semibold text-[#0A6362]">120 + 17 = 137 sec</p>
            </div>
          </div>

          {/* Stap 2: m/s tabel */}
          {step >= 1 && (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-[#4B5E5C]">
                Stap 2 — Snelheid in meter per seconde (m/s)
              </p>
              <RatioTable
                caption="Verhoudingstabel van 548 meter in 137 seconden naar 1 seconde"
                rowHeaders={['Afstand', 'Tijd']}
                topCells={['548 meter', '4 meter', '']}
                bottomCells={['137 sec', '1 sec', '']}
                topArrows={[': 137']}
                bottomArrows={[': 137']}
                highlightMiddle="both"
              />
              <div className="bg-[#EEF7E6] rounded-lg border border-[#CFE4BC] px-4 py-3 text-sm text-[#142221]">
                <span className="math-num font-semibold text-[#3E6F18]">548 : 137 = 4 m</span>. Dit
                is per 1 seconde, dus <strong className="math-num">4 m/s</strong>.
              </div>
            </div>
          )}

          {/* Stap 3: m/s naar km/uur */}
          {step >= 2 && (
            <div className="space-y-3 pt-4 border-t border-[#EEF3F1]">
              <p className="text-xs font-semibold text-[#4B5E5C]">
                Stap 3 — Van m/s naar km/uur (tussenstap 3600 sec)
              </p>
              <RatioTable
                caption="Verhoudingstabel van 4 m/s naar 14,4 km/uur"
                rowHeaders={['Afstand', 'Tijd']}
                topCells={['4 meter', '14.400 m', '14,4 km']}
                bottomCells={['1 seconde', '3600 sec', '1 uur']}
                topArrows={['× 3600', ': 1000']}
                bottomArrows={['× 3600', '= 1 uur']}
                highlightRight="both"
              />
              <div className="bg-[#EEF7E6] rounded-lg border border-[#CFE4BC] px-4 py-3 text-sm text-[#142221]">
                In 1 uur (3600 sec) leg je <span className="math-num font-semibold">14.400 m = 14,4 km</span>{' '}
                af, dus <strong className="math-num text-[#3E6F18]">14,4 km/uur</strong>.
              </div>
            </div>
          )}
        </section>

        <div className="lg:col-span-4">
          <StepSidebar
            steps={STEPS}
            currentStep={step}
            onChangeStep={setStep}
            coreRule={meta.coreRule}
          />
        </div>
      </div>
    );
  }

  // Zelf proberen modus
  const afstand = parseNL(afstandStr);
  const min = parseNL(minutenStr) ?? 0;
  const sec = parseNL(secondenStr) ?? 0;
  const totalSec = min * 60 + sec;
  const validAT = afstand !== null && afstand >= 0 && totalSec > 0;
  const computedMs = validAT ? afstand / totalSec : 0;
  const computedMetersPerHour = computedMs * 3600;
  const computedKmh = computedMetersPerHour / 1000;

  const msDirect = parseNL(msInputStr);
  const validDirect = msDirect !== null && msDirect >= 0;

  return (
    <div className="space-y-6">
      <div className="inline-flex flex-wrap p-1 bg-[#EEF3F1] rounded-lg gap-1">
        <button
          type="button"
          onClick={() => setMode('invullen')}
          className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            mode === 'invullen'
              ? 'bg-white text-[#142221] shadow-xs'
              : 'text-[#4B5E5C] hover:text-[#142221]'
          }`}
        >
          Tabel zelf invullen
        </button>
        <button
          type="button"
          onClick={() => setMode('afstand-tijd')}
          className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            mode === 'afstand-tijd'
              ? 'bg-white text-[#142221] shadow-xs'
              : 'text-[#4B5E5C] hover:text-[#142221]'
          }`}
        >
          Eigen som (m/s &amp; km/uur)
        </button>
        <button
          type="button"
          onClick={() => setMode('omrekenen')}
          className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            mode === 'omrekenen'
              ? 'bg-white text-[#142221] shadow-xs'
              : 'text-[#4B5E5C] hover:text-[#142221]'
          }`}
        >
          Alleen m/s → km/uur
        </button>
      </div>

      {mode === 'invullen' ? (
        <InteractiveRatioBuilder problems={CARD8_BUILDER_PROBLEMS} coreRule={meta.coreRule} />
      ) : mode === 'afstand-tijd' ? (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-4 bg-white rounded-xl border border-[#D9E2DF] p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#142221]">Vul afstand en tijd in</h2>
            <div>
              <label htmlFor="sn-afstand" className="block text-xs font-semibold text-[#4B5E5C] mb-1">
                Afstand (in meters)
              </label>
              <input
                id="sn-afstand"
                type="text"
                inputMode="decimal"
                value={afstandStr}
                onChange={(e) => setAfstandStr(e.target.value)}
                className="w-full px-3 py-2 text-sm math-num border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="sn-min" className="block text-xs font-semibold text-[#4B5E5C] mb-1">
                  Minuten
                </label>
                <input
                  id="sn-min"
                  type="text"
                  inputMode="decimal"
                  value={minutenStr}
                  onChange={(e) => setMinutenStr(e.target.value)}
                  className="w-full px-3 py-2 text-sm math-num border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
                />
              </div>
              <div>
                <label htmlFor="sn-sec" className="block text-xs font-semibold text-[#4B5E5C] mb-1">
                  Seconden
                </label>
                <input
                  id="sn-sec"
                  type="text"
                  inputMode="decimal"
                  value={secondenStr}
                  onChange={(e) => setSecondenStr(e.target.value)}
                  className="w-full px-3 py-2 text-sm math-num border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
                />
              </div>
            </div>
          </section>

          <section className="lg:col-span-8 bg-white rounded-xl border border-[#D9E2DF] p-6 sm:p-8 space-y-6">
            {!validAT ? (
              <div className="p-4 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
                Vul een geldige afstand in en zorg dat de totale tijd groter is dan 0 seconden.
              </div>
            ) : (
              <>
                <div className="bg-[#F6F8F7] rounded-xl border border-[#D9E2DF] p-4 text-sm math-num">
                  <strong>Stap 1:</strong> Tijd omrekenen naar seconden →{' '}
                  {formatNL(min)} × 60 + {formatNL(sec)} ={' '}
                  <span className="font-semibold text-[#0E7C7B]">{formatNL(totalSec)} sec</span>
                </div>

                <div>
                  <p className="text-xs font-semibold text-[#4B5E5C] mb-2">
                    Stap 2 — Naar 1 seconde (m/s)
                  </p>
                  <RatioTable
                    rowHeaders={['Afstand', 'Tijd']}
                    topCells={[
                      `${formatNL(afstand)} m`,
                      `${formatNL(computedMs, 2)} m`,
                      `${formatNL(computedKmh, 1)} km`,
                    ]}
                    bottomCells={[`${formatNL(totalSec)} sec`, '1 sec', '1 uur (3600 sec)']}
                    topArrows={[`: ${formatNL(totalSec)}`, '× 3600 (: 1000)']}
                    bottomArrows={[`: ${formatNL(totalSec)}`, '× 3600']}
                    highlightMiddle="both"
                    highlightRight="top"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="bg-[#E6F4F3] rounded-xl border border-[#BCE0DD] p-4">
                    <p className="text-xs font-semibold text-[#0A6362]">Snelheid in m/s</p>
                    <p className="math-num text-xl font-bold text-[#142221] mt-1">
                      {formatNL(computedMs, 2)} m/s
                    </p>
                  </div>
                  <div className="bg-[#EEF7E6] rounded-xl border border-[#CFE4BC] p-4">
                    <p className="text-xs font-semibold text-[#3E6F18]">Snelheid in km/uur</p>
                    <p className="math-num text-xl font-bold text-[#142221] mt-1">
                      {formatNL(computedKmh, 1)} km/uur
                    </p>
                  </div>
                </div>
              </>
            )}
          </section>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-4 bg-white rounded-xl border border-[#D9E2DF] p-6">
            <label htmlFor="sn-ms-direct" className="block text-sm font-semibold text-[#142221] mb-2">
              Snelheid in meter per seconde (m/s)
            </label>
            <input
              id="sn-ms-direct"
              type="text"
              inputMode="decimal"
              value={msInputStr}
              onChange={(e) => setMsInputStr(e.target.value)}
              className="w-full px-3 py-2.5 text-base math-num border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
            />
            <p className="text-xs text-[#4B5E5C] mt-2">
              Gebruik de tussenstap van 3600 seconden (1 uur) zoals op de rekenkaart.
            </p>
          </section>

          <section className="lg:col-span-8 bg-white rounded-xl border border-[#D9E2DF] p-6 sm:p-8 space-y-5">
            {!validDirect ? (
              <div className="p-4 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
                Vul een geldig getal (0 of hoger) in.
              </div>
            ) : (
              <>
                <RatioTable
                  rowHeaders={['Afstand', 'Tijd']}
                  topCells={[
                    `${formatNL(msDirect)} meter`,
                    `${formatNL(msDirect * 3600, 1)} m`,
                    `${formatNL((msDirect * 3600) / 1000, 2)} km`,
                  ]}
                  bottomCells={['1 seconde', '3600 sec', '1 uur']}
                  topArrows={['× 3600', ': 1000']}
                  bottomArrows={['× 3600', '= 1 uur']}
                  highlightRight="both"
                />
                <p className="text-sm text-[#142221] bg-[#EEF7E6] border border-[#CFE4BC] rounded-lg p-4">
                  <span className="math-num font-semibold">{formatNL(msDirect)} m/s</span> ={' '}
                  <span className="math-num font-bold text-[#3E6F18]">
                    {formatNL((msDirect * 3600) / 1000, 2)} km/uur
                  </span>{' '}
                  (handig weetje: in één keer is dat precies <span className="math-num">× 3,6</span>!).
                </p>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
