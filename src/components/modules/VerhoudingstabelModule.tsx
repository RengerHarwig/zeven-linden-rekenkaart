import { useState } from 'react';
import { getCardMeta } from '../../data/cards';
import { WorkspaceTab } from '../../types/rekenkaart';
import { formatNL, parseNL } from '../../utils/math';
import { RatioTable, StepItem, StepSidebar } from '../MathDisplay';
import { InteractiveRatioBuilder, RatioBuilderProblem } from '../InteractiveRatioBuilder';

const CARD1_BUILDER_PROBLEMS: RatioBuilderProblem[] = [
  {
    id: 'c1-fietser',
    label: 'Fietsen op tempo',
    story: 'Een fietser rijdt 15 km in 40 minuten. Hoeveel kilometer rijdt hij in 60 minuten?',
    rowHeaders: ['Afstand', 'Tijd'],
    topUnit: 'km',
    bottomUnit: 'min',
    knownRow: 'bottom',
    startTop: 15,
    startBottom: 40,
    targetKnown: 60,
    expectedTableAnswer: 22.5,
    tableAnswerUnit: 'km',
  },
  {
    id: 'c1-kaas',
    label: 'Kaas op de markt',
    story: '400 gram kaas kost €4,80. Hoeveel euro betaal je voor 750 gram kaas?',
    rowHeaders: ['Gewicht', 'Prijs'],
    topUnit: 'gram',
    bottomUnit: 'euro',
    knownRow: 'top',
    startTop: 400,
    startBottom: 4.8,
    targetKnown: 750,
    expectedTableAnswer: 9,
    tableAnswerUnit: 'euro',
  },
  {
    id: 'c1-recept',
    label: 'Recept omrekenen',
    story: 'Voor 6 pannenkoeken heb je 180 gram bloem nodig. Hoeveel gram bloem heb je nodig voor 15 pannenkoeken?',
    rowHeaders: ['Aantal', 'Bloem'],
    topUnit: 'stuks',
    bottomUnit: 'gram',
    knownRow: 'top',
    startTop: 6,
    startBottom: 180,
    targetKnown: 15,
    expectedTableAnswer: 450,
    tableAnswerUnit: 'gram',
  },
  {
    id: 'c1-brandstof',
    label: 'Benzineverbruik',
    story: 'Een auto rijdt 96 km op 6 liter benzine. Hoeveel kilometer kan de auto rijden op 25 liter?',
    rowHeaders: ['Afstand', 'Benzine'],
    topUnit: 'km',
    bottomUnit: 'liter',
    knownRow: 'bottom',
    startTop: 96,
    startBottom: 6,
    targetKnown: 25,
    expectedTableAnswer: 400,
    tableAnswerUnit: 'km',
  },
];

const STEPS: StepItem[] = [
  {
    title: 'Noteer de gegevens met eenheid in de tabel',
    description: 'Zet 400 meter boven en 54,8 sec onder. Rechtsonder komt 3600 sec (1 uur), omdat we km per uur willen weten.',
  },
  {
    title: 'Noteer 1 als tussenstap',
    description: 'Zet de 1 in het middelste hokje tussen de twee bekende getallen (tussen 54,8 sec en 3600 sec).',
  },
  {
    title: 'Reken via 1 en rond af op één decimaal',
    description: 'Eerst delen door 54,8 en dan keer 3600. Wat je onder doet, doe je boven precies hetzelfde!',
  },
];

interface Preset {
  label: string;
  topUnit: string;
  bottomUnit: string;
  topStart: string;
  bottomStart: string;
  bottomTarget: string;
}

const PRESETS: Preset[] = [
  {
    label: 'Femke (hardlopen)',
    topUnit: 'meter',
    bottomUnit: 'sec',
    topStart: '400',
    bottomStart: '54,8',
    bottomTarget: '3600',
  },
  {
    label: 'Recept omrekenen',
    topUnit: 'gram bloem',
    bottomUnit: 'personen',
    topStart: '250',
    bottomStart: '4',
    bottomTarget: '7',
  },
  {
    label: 'Prijs in de winkel',
    topUnit: 'euro',
    bottomUnit: 'gram',
    topStart: '3,60',
    bottomStart: '400',
    bottomTarget: '1000',
  },
];

export function VerhoudingstabelModule({ tab }: { tab: WorkspaceTab }) {
  const meta = getCardMeta(1);
  const [step, setStep] = useState(0);

  // Zelf proberen state
  const [tryMode, setTryMode] = useState<'invullen' | 'eigen'>('invullen');
  const [topUnit, setTopUnit] = useState('meter');
  const [bottomUnit, setBottomUnit] = useState('sec');
  const [topStartStr, setTopStartStr] = useState('400');
  const [bottomStartStr, setBottomStartStr] = useState('54,8');
  const [bottomTargetStr, setBottomTargetStr] = useState('3600');

  if (tab === 'uitleg') {
    const showOne = step >= 1;
    const showArrowsAndResult = step >= 2;

    return (
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 bg-white rounded-xl border border-[#D9E2DF] p-6 sm:p-8">
          <div className="mb-6 pb-5 border-b border-[#EEF3F1]">
            <p className="text-xs font-semibold text-[#0E7C7B] mb-1.5">Voorbeeldvraag van de kaart</p>
            <p className="text-base sm:text-lg font-medium text-[#142221] leading-relaxed">
              Femke loopt <span className="math-num font-semibold">400 meter</span> in{' '}
              <span className="math-num font-semibold">54,8 sec</span>. Hoeveel kilometer per uur
              loopt zij dan? Rond af op één decimaal.
            </p>
          </div>

          <div className="py-4">
            <RatioTable
              caption="Verhoudingstabel voor Femke: 400 meter in 54,8 seconden naar 3600 seconden"
              topCells={[
                '400 meter',
                showArrowsAndResult ? '≈ 7,30 meter' : '',
                showArrowsAndResult ? '26.277 meter' : '?',
              ]}
              bottomCells={[
                '54,8 sec',
                showOne ? '1 seconde' : '',
                '3600 sec (1 uur)',
              ]}
              topArrows={showArrowsAndResult ? [': 54,8', '× 3600'] : undefined}
              bottomArrows={showArrowsAndResult ? [': 54,8', '× 3600'] : undefined}
              highlightMiddle={showOne ? 'bottom' : 'none'}
              highlightRight={showArrowsAndResult ? 'top' : 'none'}
              showArrows={showArrowsAndResult}
            />
          </div>

          <div className="mt-6 bg-[#F6F8F7] rounded-xl border border-[#D9E2DF] p-5">
            {step === 0 && (
              <p className="text-sm text-[#142221] leading-relaxed">
                We schrijven eerst alles wat we weten netjes met de juiste eenheid in de tabel.
                Omdat er gevraagd wordt naar kilometer per <strong>uur</strong>, zetten we rechtsonder{' '}
                <span className="math-num font-semibold">3600 sec (1 uur)</span>.
              </p>
            )}
            {step === 1 && (
              <p className="text-sm text-[#142221] leading-relaxed">
                In het middelste hokje tussen <span className="math-num font-semibold">54,8 sec</span>{' '}
                en <span className="math-num font-semibold">3600 sec</span> zetten we altijd eerst{' '}
                <span className="math-num font-semibold text-[#0E7C7B]">1 seconde</span> als tussenstap.
              </p>
            )}
            {step === 2 && (
              <div className="space-y-2.5 text-sm sm:text-base text-[#142221]">
                <p>
                  De som die je krijgt:{' '}
                  <span className="math-num font-semibold">
                    400 : 54,8 × 3600 = 26.277 meter
                  </span>
                </p>
                <p>
                  <span className="math-num">1000 meter</span> is <span className="math-num">1 km</span>, dus:{' '}
                  <span className="math-num font-semibold text-[#3E6F18]">
                    26.277 : 1000 ≈ 26,3 km/h
                  </span>
                </p>
              </div>
            )}
          </div>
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
  const topVal = parseNL(topStartStr);
  const bottomVal = parseNL(bottomStartStr);
  const targetVal = parseNL(bottomTargetStr);

  const isValid =
    topVal !== null &&
    bottomVal !== null &&
    targetVal !== null &&
    bottomVal !== 0;

  const viaOne = isValid ? topVal / bottomVal : 0;
  const finalResult = isValid ? (topVal / bottomVal) * targetVal : 0;

  const applyPreset = (p: Preset) => {
    setTopUnit(p.topUnit);
    setBottomUnit(p.bottomUnit);
    setTopStartStr(p.topStart);
    setBottomStartStr(p.bottomStart);
    setBottomTargetStr(p.bottomTarget);
  };

  return (
    <div className="space-y-6">
      <div className="inline-flex p-1 bg-[#EEF3F1] rounded-lg">
        <button
          type="button"
          onClick={() => setTryMode('invullen')}
          className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            tryMode === 'invullen'
              ? 'bg-white text-[#142221] shadow-xs'
              : 'text-[#4B5E5C] hover:text-[#142221]'
          }`}
        >
          Tabel zelf invullen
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
          Eigen som uitrekenen
        </button>
      </div>

      {tryMode === 'invullen' ? (
        <InteractiveRatioBuilder problems={CARD1_BUILDER_PROBLEMS} coreRule={meta.coreRule} />
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
      <section className="lg:col-span-5 bg-white rounded-xl border border-[#D9E2DF] p-6">
        <h2 className="font-display text-lg font-bold text-[#142221]">Vul je eigen tabel in</h2>
        <p className="text-sm text-[#4B5E5C] mt-1 mb-4">
          Je mag zowel een komma (<span className="math-num">54,8</span>) als een punt gebruiken.
        </p>

        <div className="flex flex-wrap gap-2 mb-5">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => applyPreset(p)}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[#D9E2DF] bg-[#F6F8F7] hover:border-[#0E7C7B] hover:text-[#0E7C7B] text-[#142221] transition-colors cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="vt-top-val" className="block text-xs font-semibold text-[#4B5E5C] mb-1">
                Boven (bekend)
              </label>
              <input
                id="vt-top-val"
                type="text"
                inputMode="decimal"
                value={topStartStr}
                onChange={(e) => setTopStartStr(e.target.value)}
                className="w-full px-3 py-2 text-sm math-num bg-white border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
              />
            </div>
            <div>
              <label htmlFor="vt-top-unit" className="block text-xs font-semibold text-[#4B5E5C] mb-1">
                Eenheid boven
              </label>
              <input
                id="vt-top-unit"
                type="text"
                value={topUnit}
                onChange={(e) => setTopUnit(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="vt-bot-val" className="block text-xs font-semibold text-[#4B5E5C] mb-1">
                Onder (bekend)
              </label>
              <input
                id="vt-bot-val"
                type="text"
                inputMode="decimal"
                value={bottomStartStr}
                onChange={(e) => setBottomStartStr(e.target.value)}
                className="w-full px-3 py-2 text-sm math-num bg-white border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
              />
            </div>
            <div>
              <label htmlFor="vt-bot-unit" className="block text-xs font-semibold text-[#4B5E5C] mb-1">
                Eenheid onder
              </label>
              <input
                id="vt-bot-unit"
                type="text"
                value={bottomUnit}
                onChange={(e) => setBottomUnit(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="vt-target-val" className="block text-xs font-semibold text-[#4B5E5C] mb-1">
              Naar welke waarde onder wil je rekenen? ({bottomUnit || 'eenheid'})
            </label>
            <input
              id="vt-target-val"
              type="text"
              inputMode="decimal"
              value={bottomTargetStr}
              onChange={(e) => setBottomTargetStr(e.target.value)}
              className="w-full px-3 py-2 text-sm math-num bg-white border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
            />
          </div>
        </div>
      </section>

      <section className="lg:col-span-7 bg-white rounded-xl border border-[#D9E2DF] p-6 sm:p-8">
        <h3 className="font-display text-base font-bold text-[#142221] mb-4">
          Uitwerking met verhoudingstabel via 1
        </h3>

        {!isValid ? (
          <div className="p-4 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
            Vul drie geldige getallen in. Het getal linksonder mag niet <span className="math-num font-semibold">0</span> zijn (delen door 0 kan niet).
          </div>
        ) : (
          <>
            <RatioTable
              caption="Zelf ingevulde verhoudingstabel"
              topCells={[
                `${formatNL(topVal)} ${topUnit}`.trim(),
                `${formatNL(viaOne, 3)} ${topUnit}`.trim(),
                `${formatNL(finalResult, 2)} ${topUnit}`.trim(),
              ]}
              bottomCells={[
                `${formatNL(bottomVal)} ${bottomUnit}`.trim(),
                `1 ${bottomUnit}`.trim(),
                `${formatNL(targetVal)} ${bottomUnit}`.trim(),
              ]}
              topArrows={[`: ${formatNL(bottomVal)}`, `× ${formatNL(targetVal)}`]}
              bottomArrows={[`: ${formatNL(bottomVal)}`, `× ${formatNL(targetVal)}`]}
              highlightMiddle="bottom"
              highlightRight="top"
            />

            <div className="mt-6 bg-[#F6F8F7] rounded-xl border border-[#D9E2DF] p-5 space-y-2 text-sm">
              <p className="text-[#4B5E5C]">
                <strong className="text-[#142221]">Stap 1 (naar 1):</strong>{' '}
                <span className="math-num">
                  {formatNL(topVal)} : {formatNL(bottomVal)} ≈ {formatNL(viaOne, 4)}
                </span>{' '}
                {topUnit} per 1 {bottomUnit}
              </p>
              <p className="text-[#4B5E5C]">
                <strong className="text-[#142221]">Stap 2 (in één keer op je rekenmachine):</strong>{' '}
                <span className="math-num font-semibold text-[#3E6F18]">
                  {formatNL(topVal)} : {formatNL(bottomVal)} × {formatNL(targetVal)} ={' '}
                  {formatNL(finalResult, 2)} {topUnit}
                </span>
              </p>
              <p className="text-xs text-[#4B5E5C] pt-1">
                Tip: rond tussendoor liever niet af op je rekenmachine, maar pas bij het eindantwoord!
              </p>
            </div>
          </>
        )}
      </section>
        </div>
      )}
    </div>
  );
}
