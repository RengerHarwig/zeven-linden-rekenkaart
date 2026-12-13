import { useState } from 'react';
import { ArrowUpDown } from 'lucide-react';
import { getCardMeta } from '../../data/cards';
import { WorkspaceTab } from '../../types/rekenkaart';
import { simplifyFraction } from '../../utils/math';
import { Fraction, StepItem, StepSidebar } from '../MathDisplay';
import {
  FractionBuilderProblem,
  InteractiveFractionBuilder,
} from '../InteractiveFractionBuilder';

const CARD6_PROBLEMS: FractionBuilderProblem[] = [
  { id: 'c6-1', op: ':', n1: 2, d1: 5, n2: 3, d2: 4, label: 'Delen zonder vereenvoudigen' },
  { id: 'c6-2', op: ':', n1: 3, d1: 4, n2: 6, d2: 7, label: 'Delen en vereenvoudigen (÷ 3)' },
  { id: 'c6-3', op: ':', n1: 2, d1: 3, n2: 4, d2: 5, label: 'Delen en vereenvoudigen (÷ 2)' },
  { id: 'c6-4', op: ':', n1: 5, d1: 6, n2: 5, d2: 8, label: 'Delen en vereenvoudigen (÷ 10)' },
];

const STEPS: StepItem[] = [
  {
    title: 'Draai de teller en noemer van de achterste breuk om',
    description: 'Alleen de achterste breuk draait om: 5/6 wordt 6/5. De voorste breuk blijft precies hetzelfde.',
  },
  {
    title: 'Maak van het deeldoorteken een keerteken',
    description: 'Het teken “:” verandert in “×”. Je krijgt nu de keersom 3/7 × 6/5.',
  },
  {
    title: 'Vermenigvuldig de tellers met elkaar',
    description: 'Dat zijn de bovenste getallen: 3 × 6 = 18.',
  },
  {
    title: 'Vermenigvuldig de noemers met elkaar',
    description: 'Dat zijn de onderste getallen: 7 × 5 = 35. Je krijgt 18/35.',
  },
  {
    title: 'Vereenvoudig als dat kan',
    description: '18 en 35 hebben geen gezamenlijke deler behalve 1. De breuk 18/35 kan niet kleiner.',
  },
];

export function BreukenDelenModule({ tab }: { tab: WorkspaceTab }) {
  const meta = getCardMeta(6);
  const [step, setStep] = useState(0);

  const [tryMode, setTryMode] = useState<'zelf' | 'eigen'>('zelf');
  const [n1, setN1] = useState('3');
  const [d1, setD1] = useState('7');
  const [n2, setN2] = useState('5');
  const [d2, setD2] = useState('6');

  if (tab === 'uitleg') {
    return (
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 bg-white rounded-xl border border-[#D9E2DF] p-6 sm:p-8 space-y-6">
          <div className="pb-4 border-b border-[#EEF3F1]">
            <p className="text-xs font-semibold text-[#0E7C7B] mb-1">Voorbeeldsom van de kaart</p>
            <p className="text-sm text-[#4B5E5C]">
              Let goed op: je draait <strong>altijd de achterste breuk</strong> om, nooit de voorste.
            </p>
          </div>

          <div className="rounded-xl border border-[#D9E2DF] p-6 flex flex-wrap items-center justify-center gap-3 text-xl math-num">
            {step === 0 && (
              <>
                <Fraction numerator={3} denominator={7} size="lg" />
                <span className="font-bold">:</span>
                <Fraction numerator={5} denominator={6} size="lg" />
                <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-sans font-semibold bg-[#E6F4F3] text-[#0A6362] rounded-md mx-1">
                  <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
                  omdraaien
                </span>
                <Fraction numerator={6} denominator={5} size="lg" accent="teal" highlightNum highlightDen />
              </>
            )}

            {step === 1 && (
              <>
                <Fraction numerator={3} denominator={7} size="lg" />
                <span className="px-2 py-0.5 rounded bg-[#E6F4F3] text-[#0A6362] font-bold">×</span>
                <Fraction numerator={6} denominator={5} size="lg" accent="teal" />
                <span className="font-bold">=</span>
              </>
            )}

            {step === 2 && (
              <>
                <Fraction numerator={3} denominator={7} size="lg" highlightNum />
                <span className="font-bold">×</span>
                <Fraction numerator={6} denominator={5} size="lg" highlightNum />
                <span className="font-bold">=</span>
                <Fraction numerator={18} denominator="..." size="lg" highlightNum accent="teal" />
              </>
            )}

            {step === 3 && (
              <>
                <Fraction numerator={3} denominator={7} size="lg" highlightDen />
                <span className="font-bold">×</span>
                <Fraction numerator={6} denominator={5} size="lg" highlightDen />
                <span className="font-bold">=</span>
                <Fraction numerator={18} denominator={35} size="lg" highlightDen accent="teal" />
              </>
            )}

            {step === 4 && (
              <>
                <Fraction numerator={3} denominator={7} size="lg" />
                <span className="font-bold">:</span>
                <Fraction numerator={5} denominator={6} size="lg" />
                <span className="font-bold">=</span>
                <Fraction numerator={18} denominator={35} size="lg" accent="green" />
              </>
            )}
          </div>

          <div className="bg-[#F6F8F7] rounded-xl border border-[#D9E2DF] p-5 text-sm text-[#142221]">
            <p className="font-semibold text-[#0E7C7B] mb-1">
              Stap {step + 1} van 5 — {STEPS[step].title}
            </p>
            <p>{STEPS[step].description}</p>
          </div>
        </section>

        <div className="lg:col-span-4">
          <StepSidebar steps={STEPS} currentStep={step} onChangeStep={setStep} coreRule={meta.coreRule} />
        </div>
      </div>
    );
  }

  const num1 = Number.parseInt(n1, 10);
  const den1 = Number.parseInt(d1, 10);
  const num2 = Number.parseInt(n2, 10);
  const den2 = Number.parseInt(d2, 10);

  const valid =
    Number.isInteger(num1) &&
    Number.isInteger(den1) &&
    Number.isInteger(num2) &&
    Number.isInteger(den2) &&
    den1 > 0 &&
    den2 > 0 &&
    num2 !== 0;

  const rawNum = valid ? num1 * den2 : 0;
  const rawDen = valid ? den1 * num2 : 1;
  const simplified = simplifyFraction(rawNum, rawDen);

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
          Eigen breuken uitrekenen
        </button>
      </div>

      {tryMode === 'zelf' ? (
        <InteractiveFractionBuilder kind="divide" problems={CARD6_PROBLEMS} coreRule={meta.coreRule} />
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
      <section className="lg:col-span-5 bg-white rounded-xl border border-[#D9E2DF] p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-[#142221]">Eigen deelsom met breuken</h2>
        <div className="flex items-center justify-center gap-4 py-3">
          <div className="flex flex-col items-center gap-1.5 w-20">
            <input
              aria-label="Teller 1"
              type="number"
              value={n1}
              onChange={(e) => setN1(e.target.value)}
              className="w-full text-center px-2 py-1.5 math-num border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
            />
            <div className="w-full h-[2px] bg-[#142221]" aria-hidden="true" />
            <input
              aria-label="Noemer 1"
              type="number"
              min={1}
              value={d1}
              onChange={(e) => setD1(e.target.value)}
              className="w-full text-center px-2 py-1.5 math-num border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
            />
          </div>
          <span className="text-xl font-bold text-[#0E7C7B]">:</span>
          <div className="flex flex-col items-center gap-1.5 w-20">
            <input
              aria-label="Teller 2"
              type="number"
              value={n2}
              onChange={(e) => setN2(e.target.value)}
              className="w-full text-center px-2 py-1.5 math-num border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
            />
            <div className="w-full h-[2px] bg-[#142221]" aria-hidden="true" />
            <input
              aria-label="Noemer 2"
              type="number"
              min={1}
              value={d2}
              onChange={(e) => setD2(e.target.value)}
              className="w-full text-center px-2 py-1.5 math-num border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
            />
          </div>
        </div>
      </section>

      <section className="lg:col-span-7 bg-white rounded-xl border border-[#D9E2DF] p-6 sm:p-8 space-y-3 text-sm">
        <h3 className="font-display text-base font-bold text-[#142221]">Stapsgewijze uitwerking</h3>
        {!valid ? (
          <div className="p-4 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B]">
            Vul gehele getallen in. De noemers moeten groter zijn dan 0 en de teller van de achterste breuk mag niet 0 zijn.
          </div>
        ) : (
          <>
            <div className="p-4 rounded-lg bg-[#F6F8F7] border border-[#D9E2DF] flex flex-wrap items-center justify-between gap-2">
              <span>
                <strong>Stap 1 &amp; 2 (omdraaien &amp; ×):</strong> de achterste breuk wordt{' '}
                <span className="math-num font-semibold">{den2}/{num2}</span>
              </span>
              <div className="flex items-center gap-1 math-num">
                <Fraction numerator={num1} denominator={den1} size="sm" />
                <span>×</span>
                <Fraction numerator={den2} denominator={num2} size="sm" accent="teal" />
              </div>
            </div>

            <div className="p-4 rounded-lg bg-[#F6F8F7] border border-[#D9E2DF] flex flex-wrap items-center justify-between gap-2">
              <span>
                <strong>Stap 3 &amp; 4 (vermenigvuldigen):</strong>{' '}
                <span className="math-num">{num1} × {den2} = {rawNum}</span> en{' '}
                <span className="math-num">{den1} × {num2} = {rawDen}</span>
              </span>
              <Fraction numerator={rawNum} denominator={rawDen} size="md" accent="teal" />
            </div>

            <div className="p-4 rounded-lg bg-[#EEF7E6] border border-[#CFE4BC] flex flex-wrap items-center justify-between gap-2">
              <span>
                <strong className="text-[#3E6F18]">Stap 5 (vereenvoudigen):</strong>{' '}
                {simplified.canSimplify
                  ? `Deel teller en noemer door ${simplified.divisor}.`
                  : 'Kan niet verder worden vereenvoudigd.'}
              </span>
              <span className="math-num text-lg font-bold text-[#3E6F18]">
                {simplified.den === 1 ? (
                  simplified.num
                ) : (
                  <Fraction numerator={simplified.num} denominator={simplified.den} size="md" accent="green" />
                )}
              </span>
            </div>
          </>
        )}
      </section>
        </div>
      )}
    </div>
  );
}
