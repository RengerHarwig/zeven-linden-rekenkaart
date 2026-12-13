import { useState } from 'react';
import { getCardMeta } from '../../data/cards';
import { WorkspaceTab } from '../../types/rekenkaart';
import { formatEuro, formatNL, parseNL } from '../../utils/math';
import { RatioTable, StepItem, StepSidebar } from '../MathDisplay';
import { InteractiveRatioBuilder, RatioBuilderProblem } from '../InteractiveRatioBuilder';

const CARD2_BUILDER_PROBLEMS: RatioBuilderProblem[] = [
  {
    id: 'c2-appels',
    label: 'Appels in de supermarkt',
    story: '5 appels wegen samen 0,85 kg. In de winkel kosten appels €2,40 per kilogram. Hoeveel betaal je voor 12 appels?',
    rowHeaders: ['Aantal', 'Gewicht'],
    topUnit: 'appels',
    bottomUnit: 'kg',
    knownRow: 'top',
    startTop: 5,
    startBottom: 0.85,
    targetKnown: 12,
    expectedTableAnswer: 2.04,
    tableAnswerUnit: 'kg',
    finalStep: {
      title: 'Totaalprijs berekenen',
      prompt: 'Bereken nu de totaalprijs voor 2,04 kg à €2,40 per kg (rond af op 2 decimalen)',
      hint: '2,04 × 2,40 = 4,896 → afgerond op centen is dat €4,90',
      expected: 4.9,
      unit: '',
      prefix: '€',
      tolerance: 0.015,
      explanation: '2,04 kg × €2,40 = €4,896 ≈ €4,90.',
    },
  },
  {
    id: 'c2-verf',
    label: 'Muur schilderen',
    story: 'Met 2 liter verf schilder je 16 m². Je wilt een muur van 28 m² schilderen en verf kost €14,50 per liter. Hoeveel kosten de liters verf?',
    rowHeaders: ['Verf', 'Oppervlakte'],
    topUnit: 'liter',
    bottomUnit: 'm²',
    knownRow: 'bottom',
    startTop: 2,
    startBottom: 16,
    targetKnown: 28,
    expectedTableAnswer: 3.5,
    tableAnswerUnit: 'liter',
    finalStep: {
      title: 'Kosten van de verf berekenen',
      prompt: 'Bereken nu de prijs voor 3,5 liter verf à €14,50 per liter',
      hint: '3,5 × 14,50 = ?',
      expected: 50.75,
      unit: '',
      prefix: '€',
      tolerance: 0.01,
      explanation: '3,5 liter × €14,50 = €50,75.',
    },
  },
  {
    id: 'c2-druiven',
    label: 'Druiven op de markt',
    story: 'Een bakje met 8 trosjes druiven weegt 2,4 kg. Je koopt 5 trosjes en druiven kosten €3,20 per kilogram. Hoeveel betaal je?',
    rowHeaders: ['Aantal', 'Gewicht'],
    topUnit: 'trosjes',
    bottomUnit: 'kg',
    knownRow: 'top',
    startTop: 8,
    startBottom: 2.4,
    targetKnown: 5,
    expectedTableAnswer: 1.5,
    tableAnswerUnit: 'kg',
    finalStep: {
      title: 'Totaalprijs berekenen',
      prompt: 'Bereken nu de totaalprijs voor 1,5 kg druiven à €3,20 per kg',
      hint: '1,5 × 3,20 = ?',
      expected: 4.8,
      unit: '',
      prefix: '€',
      tolerance: 0.01,
      explanation: '1,5 kg × €3,20 = €4,80.',
    },
  },
];

const STEPS: StepItem[] = [
  {
    title: 'Noteer alle gegevens met eenheid',
    description: 'Haal de drie belangrijkste feiten uit de tekst: 33 bananen, 6 bananen = 1,75 kg, en 1 kg = €2,29.',
  },
  {
    title: 'Vul de verhoudingstabel in met wat je weet',
    description: 'Zet 6 bananen boven, 1,75 kilogram eronder, en rechtsboven 33 bananen.',
  },
  {
    title: 'Reken via 1 het totale gewicht uit',
    description: 'Zet 1 banaan in het midden. Deel door 6 en vermenigvuldig met 33: 1,75 : 6 × 33 = 9,625 kg.',
  },
  {
    title: 'Zet de tweede rekenstap: bereken de prijs',
    description: 'Vermenigvuldig het gewicht met de kiloprijs: 9,625 × €2,29 = €22,04 (afgerond op centen).',
  },
];

export function SamengesteldModule({ tab }: { tab: WorkspaceTab }) {
  const meta = getCardMeta(2);
  const [step, setStep] = useState(0);

  // Zelf proberen state
  const [tryMode, setTryMode] = useState<'invullen' | 'eigen'>('invullen');
  const [aantalBananenStr, setAantalBananenStr] = useState('33');
  const [trosAantalStr, setTrosAantalStr] = useState('6');
  const [trosGewichtStr, setTrosGewichtStr] = useState('1,75');
  const [kiloPrijsStr, setKiloPrijsStr] = useState('2,29');

  if (tab === 'uitleg') {
    const highlightText = step === 0;
    const showTable = step >= 1;
    const showViaOne = step >= 2;
    const showFinalPrice = step >= 3;

    return (
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 bg-white rounded-xl border border-[#D9E2DF] p-6 sm:p-8 space-y-6">
          {/* Verhaal met oplichtende gegevens in Stap 1 */}
          <div className="pb-5 border-b border-[#EEF3F1]">
            <p className="text-xs font-semibold text-[#0E7C7B] mb-2">Voorbeeldvraag van de kaart</p>
            <p className="text-base text-[#142221] leading-relaxed">
              Je gaat naar een supermarkt om{' '}
              <span
                className={`px-1 rounded transition-colors ${
                  highlightText ? 'bg-[#E6F4F3] text-[#0A6362] font-semibold' : 'font-semibold'
                }`}
              >
                33 bananen
              </span>{' '}
              te kopen. In de winkel kosten bananen{' '}
              <span
                className={`px-1 rounded transition-colors ${
                  highlightText ? 'bg-[#EEF7E6] text-[#3E6F18] font-semibold' : 'font-semibold'
                }`}
              >
                €2,29 per kilogram
              </span>
              . Een tros met{' '}
              <span
                className={`px-1 rounded transition-colors ${
                  highlightText ? 'bg-[#E6F4F3] text-[#0A6362] font-semibold' : 'font-semibold'
                }`}
              >
                6 bananen weegt 1,75 kg
              </span>
              . Hoeveel betaal je voor 33 bananen?
            </p>
          </div>

          {/* Stap 1: Gegevens met eenheid */}
          <div className="bg-[#F6F8F7] rounded-xl border border-[#D9E2DF] p-4">
            <p className="text-xs font-semibold text-[#4B5E5C] mb-2">
              Stap 1 — Gegevens met eenheid op een rij
            </p>
            <ul className="grid sm:grid-cols-3 gap-2 text-sm math-num text-[#142221]">
              <li className="bg-white rounded-lg border border-[#D9E2DF] px-3 py-2">33 bananen</li>
              <li className="bg-white rounded-lg border border-[#D9E2DF] px-3 py-2">
                6 bananen = 1,75 kg
              </li>
              <li className="bg-white rounded-lg border border-[#D9E2DF] px-3 py-2">
                1 kilogram = €2,29
              </li>
            </ul>
          </div>

          {/* Stap 2 & 3: Verhoudingstabel */}
          {showTable && (
            <div className="pt-2">
              <p className="text-xs font-semibold text-[#4B5E5C] mb-3">
                Stap 2 &amp; 3 — Eerst het gewicht berekenen via 1 banaan
              </p>
              <RatioTable
                caption="Verhoudingstabel voor 6 bananen naar 33 bananen"
                topCells={[
                  '6 bananen',
                  showViaOne ? '1 banaan' : '',
                  '33 bananen',
                ]}
                bottomCells={[
                  '1,75 kilogram',
                  showViaOne ? '≈ 0,292 kg' : '',
                  showViaOne ? '9,625 kg' : '?',
                ]}
                topArrows={showViaOne ? [': 6', '× 33'] : undefined}
                bottomArrows={showViaOne ? [': 6', '× 33'] : undefined}
                highlightMiddle={showViaOne ? 'top' : 'none'}
                highlightRight={showViaOne ? 'bottom' : 'none'}
                showArrows={showViaOne}
              />
              {showViaOne && (
                <p className="text-sm text-[#142221] mt-3">
                  Gewicht van 33 bananen:{' '}
                  <span className="math-num font-semibold text-[#0E7C7B]">
                    1,75 : 6 × 33 = 9,625 kg
                  </span>
                </p>
              )}
            </div>
          )}

          {/* Stap 4: Eindprijs berekenen */}
          {showFinalPrice && (
            <div className="bg-[#EEF7E6] rounded-xl border border-[#CFE4BC] p-5">
              <p className="text-xs font-semibold text-[#3E6F18] mb-1.5">
                Stap 4 — Tweede rekenstap: de totaalprijs
              </p>
              <p className="text-base text-[#142221] math-num font-semibold">
                9,625 kg × €2,29 = €22,04125 ≈ €22,04
              </p>
              <p className="text-sm text-[#4B5E5C] mt-1.5">
                Geldbedragen rond je in Nederland altijd af op twee decimalen (centen). Je betaalt dus{' '}
                <strong className="text-[#142221]">€22,04</strong> voor 33 bananen.
              </p>
            </div>
          )}
        </section>

        <div className="lg:col-span-4">
          <StepSidebar
            steps={STEPS}
            currentStep={step}
            onChangeStep={setStep}
            coreRule={meta.coreRule}
            pdfCorrectionNote={meta.pdfCorrectionNote}
          />
        </div>
      </div>
    );
  }

  // Zelf proberen: pas het supermarktvoorbeeld aan
  const aantal = parseNL(aantalBananenStr);
  const trosAantal = parseNL(trosAantalStr);
  const trosGewicht = parseNL(trosGewichtStr);
  const kiloPrijs = parseNL(kiloPrijsStr);

  const valid =
    aantal !== null &&
    trosAantal !== null &&
    trosGewicht !== null &&
    kiloPrijs !== null &&
    trosAantal > 0 &&
    aantal >= 0 &&
    trosGewicht >= 0 &&
    kiloPrijs >= 0;

  const perStuk = valid ? trosGewicht / trosAantal : 0;
  const totaalKg = valid ? perStuk * aantal : 0;
  const totaalPrijs = valid ? totaalKg * kiloPrijs : 0;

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
        <InteractiveRatioBuilder problems={CARD2_BUILDER_PROBLEMS} coreRule={meta.coreRule} />
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
      <section className="lg:col-span-5 bg-white rounded-xl border border-[#D9E2DF] p-6">
        <h2 className="font-display text-lg font-bold text-[#142221]">
          Pas het supermarktvoorbeeld aan
        </h2>
        <p className="text-sm text-[#4B5E5C] mt-1 mb-5">
          Verander de getallen en bekijk hoe de twee rekenstappen direct meebewegen.
        </p>

        <div className="space-y-4">
          <div>
            <label htmlFor="sg-aantal" className="block text-xs font-semibold text-[#4B5E5C] mb-1">
              Hoeveel stuks wil je kopen?
            </label>
            <input
              id="sg-aantal"
              type="text"
              inputMode="decimal"
              value={aantalBananenStr}
              onChange={(e) => setAantalBananenStr(e.target.value)}
              className="w-full px-3 py-2 text-sm math-num border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="sg-tros" className="block text-xs font-semibold text-[#4B5E5C] mb-1">
                Aantal in 1 tros
              </label>
              <input
                id="sg-tros"
                type="text"
                inputMode="decimal"
                value={trosAantalStr}
                onChange={(e) => setTrosAantalStr(e.target.value)}
                className="w-full px-3 py-2 text-sm math-num border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
              />
            </div>
            <div>
              <label htmlFor="sg-gewicht" className="block text-xs font-semibold text-[#4B5E5C] mb-1">
                Gewicht van 1 tros (kg)
              </label>
              <input
                id="sg-gewicht"
                type="text"
                inputMode="decimal"
                value={trosGewichtStr}
                onChange={(e) => setTrosGewichtStr(e.target.value)}
                className="w-full px-3 py-2 text-sm math-num border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="sg-prijs" className="block text-xs font-semibold text-[#4B5E5C] mb-1">
              Prijs per kilogram (€)
            </label>
            <input
              id="sg-prijs"
              type="text"
              inputMode="decimal"
              value={kiloPrijsStr}
              onChange={(e) => setKiloPrijsStr(e.target.value)}
              className="w-full px-3 py-2 text-sm math-num border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
            />
          </div>
        </div>
      </section>

      <section className="lg:col-span-7 bg-white rounded-xl border border-[#D9E2DF] p-6 sm:p-8 space-y-6">
        {!valid ? (
          <div className="p-4 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
            Vul positieve getallen in (en kies bij “Aantal in 1 tros” een getal groter dan 0).
          </div>
        ) : (
          <>
            <div>
              <p className="text-xs font-semibold text-[#0E7C7B] mb-3">
                Rekenstap 1 — Van {formatNL(trosAantal)} stuks naar {formatNL(aantal)} stuks
              </p>
              <RatioTable
                caption="Berekende verhoudingstabel voor samengestelde vraag"
                topCells={[`${formatNL(trosAantal)} stuks`, '1 stuk', `${formatNL(aantal)} stuks`]}
                bottomCells={[
                  `${formatNL(trosGewicht)} kg`,
                  `${formatNL(perStuk, 3)} kg`,
                  `${formatNL(totaalKg, 3)} kg`,
                ]}
                topArrows={[`: ${formatNL(trosAantal)}`, `× ${formatNL(aantal)}`]}
                bottomArrows={[`: ${formatNL(trosAantal)}`, `× ${formatNL(aantal)}`]}
                highlightMiddle="top"
                highlightRight="bottom"
              />
            </div>

            <div className="bg-[#EEF7E6] rounded-xl border border-[#CFE4BC] p-5 space-y-1.5">
              <p className="text-xs font-semibold text-[#3E6F18]">
                Rekenstap 2 — Gewicht × prijs per kilogram
              </p>
              <p className="math-num text-base sm:text-lg font-semibold text-[#142221]">
                {formatNL(totaalKg, 3)} kg × {formatEuro(kiloPrijs)} = {formatEuro(totaalPrijs)}
              </p>
              <p className="text-xs text-[#4B5E5C]">
                (Zonder tussentijds afronden op de rekenmachine.)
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
