import { useState } from 'react';
import { getCardMeta } from '../../data/cards';
import { WorkspaceTab } from '../../types/rekenkaart';
import { simplifyFraction } from '../../utils/math';
import { Fraction, StepItem, StepSidebar } from '../MathDisplay';
import {
  FractionBuilderProblem,
  InteractiveFractionBuilder,
} from '../InteractiveFractionBuilder';

const CARD5_PROBLEMS: FractionBuilderProblem[] = [
  { id: 'c5-1', op: '×', n1: 2, d1: 5, n2: 3, d2: 7, label: 'Vermenigvuldigen zonder vereenvoudigen' },
  { id: 'c5-2', op: '×', n1: 2, d1: 3, n2: 3, d2: 8, label: 'Vermenigvuldigen en vereenvoudigen (÷ 6)' },
  { id: 'c5-3', op: '×', n1: 4, d1: 5, n2: 5, d2: 6, label: 'Vermenigvuldigen en vereenvoudigen (÷ 10)' },
  { id: 'c5-4', op: '×', n1: 3, d1: 8, n2: 4, d2: 9, label: 'Vermenigvuldigen en vereenvoudigen (÷ 12)' },
];

const STEPS: StepItem[] = [
  {
    title: 'Vermenigvuldig de tellers met elkaar',
    description: 'Dat zijn de bovenste getallen: 3 × 2 = 6.',
  },
  {
    title: 'Vermenigvuldig de noemers met elkaar',
    description: 'Dat zijn de onderste getallen: 4 × 9 = 36. Je krijgt 6/36.',
  },
  {
    title: 'Vereenvoudig de breuk als dat kan',
    description: 'Beide getallen kun je delen door 6: 6 : 6 = 1 en 36 : 6 = 6. Het antwoord is 1/6.',
  },
];

export function BreukenVermenigvuldigenModule({ tab }: { tab: WorkspaceTab }) {
  const meta = getCardMeta(5);
  const [step, setStep] = useState(0);

  const [tryMode, setTryMode] = useState<'zelf' | 'eigen'>('zelf');
  const [n1, setN1] = useState('3');
  const [d1, setD1] = useState('4');
  const [n2, setN2] = useState('2');
  const [d2, setD2] = useState('9');

  if (tab === 'uitleg') {
    return (
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 bg-white rounded-xl border border-[#D9E2DF] p-6 sm:p-8 space-y-6">
          <div className="pb-4 border-b border-[#EEF3F1]">
            <p className="text-xs font-semibold text-[#0E7C7B] mb-1">Voorbeeldsom van de kaart</p>
            <p className="text-sm text-[#4B5E5C]">
              Bij vermenigvuldigen hoef je breuken <strong>niet</strong> gelijknamig te maken.
            </p>
          </div>

          <div className="rounded-xl border border-[#D9E2DF] p-6 flex flex-wrap items-center justify-center gap-3 text-xl math-num">
            <Fraction
              numerator={3}
              denominator={4}
              size="lg"
              highlightNum={step === 0}
              highlightDen={step === 1}
            />
            <span className="font-bold">×</span>
            <Fraction
              numerator={2}
              denominator={9}
              size="lg"
              highlightNum={step === 0}
              highlightDen={step === 1}
            />
            <span className="font-bold">=</span>

            {step === 0 && (
              <Fraction numerator={6} denominator="..." size="lg" highlightNum accent="teal" />
            )}
            {step === 1 && (
              <Fraction numerator={6} denominator={36} size="lg" highlightDen accent="teal" />
            )}
            {step === 2 && (
              <>
                <Fraction numerator={6} denominator={36} size="lg" />
                <span className="text-xs font-semibold text-[#0E7C7B] px-1">(: 6)</span>
                <span className="font-bold">=</span>
                <Fraction numerator={1} denominator={6} size="lg" accent="green" />
              </>
            )}
          </div>

          <div className="bg-[#F6F8F7] rounded-xl border border-[#D9E2DF] p-5 text-sm text-[#142221]">
            {step === 0 && (
              <p>
                <strong>Stap 1 (tellers):</strong> <span className="math-num font-semibold">3 × 2 = 6</span>.
              </p>
            )}
            {step === 1 && (
              <p>
                <strong>Stap 2 (noemers):</strong> <span className="math-num font-semibold">4 × 9 = 36</span>.
                Samen vormt dat <span className="math-num font-semibold">6/36</span>.
              </p>
            )}
            {step === 2 && (
              <p>
                <strong>Stap 3 (vereenvoudigen):</strong> Zowel 6 als 36 zijn deelbaar door 6.{' '}
                <span className="math-num font-semibold text-[#3E6F18]">6/36 = 1/6</span>.
              </p>
            )}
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
    den2 > 0;

  const rawNum = valid ? num1 * num2 : 0;
  const rawDen = valid ? den1 * den2 : 1;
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
        <InteractiveFractionBuilder kind="multiply" problems={CARD5_PROBLEMS} coreRule={meta.coreRule} />
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
      <section className="lg:col-span-5 bg-white rounded-xl border border-[#D9E2DF] p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-[#142221]">Eigen keersom met breuken</h2>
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
          <span className="text-xl font-bold text-[#0E7C7B]">×</span>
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
            Vul gehele getallen in met een noemer groter dan 0.
          </div>
        ) : (
          <>
            <div className="p-4 rounded-lg bg-[#F6F8F7] border border-[#D9E2DF] flex items-center justify-between gap-3">
              <span>
                <strong>Stap 1 &amp; 2:</strong> tellers <span className="math-num">{num1} × {num2} = {rawNum}</span>, noemers{' '}
                <span className="math-num">{den1} × {den2} = {rawDen}</span>
              </span>
              <Fraction numerator={rawNum} denominator={rawDen} size="md" accent="teal" />
            </div>
            <div className="p-4 rounded-lg bg-[#EEF7E6] border border-[#CFE4BC] flex items-center justify-between gap-3">
              <span>
                <strong className="text-[#3E6F18]">Stap 3 (vereenvoudigen):</strong>{' '}
                {simplified.canSimplify
                  ? `Deel boven en onder door ${simplified.divisor}.`
                  : 'Kan niet kleiner worden gemaakt.'}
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
