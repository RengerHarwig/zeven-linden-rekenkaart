import { useState } from 'react';
import { getCardMeta } from '../../data/cards';
import { WorkspaceTab } from '../../types/rekenkaart';
import { simplifyFraction } from '../../utils/math';
import { Fraction, StepItem, StepSidebar } from '../MathDisplay';
import {
  FractionBuilderProblem,
  InteractiveFractionBuilder,
} from '../InteractiveFractionBuilder';

const CARD4_PROBLEMS: FractionBuilderProblem[] = [
  { id: 'c4-1', op: '+', n1: 1, d1: 3, n2: 1, d2: 4, label: 'Optellen zonder vereenvoudigen' },
  { id: 'c4-2', op: '-', n1: 3, d1: 5, n2: 1, d2: 4, label: 'Aftrekken zonder vereenvoudigen' },
  { id: 'c4-3', op: '+', n1: 1, d1: 2, n2: 1, d2: 6, label: 'Optellen met vereenvoudigen' },
  { id: 'c4-4', op: '-', n1: 5, d1: 6, n2: 1, d2: 4, label: 'Aftrekken met vereenvoudigen' },
];

const ADD_STEPS: StepItem[] = [
  {
    title: 'Gelijknamig maken (noemers × noemers)',
    description: 'Zorg dat beide noemers hetzelfde worden door ze met elkaar te vermenigvuldigen: 5 × 4 = 20.',
  },
  {
    title: 'Tellers ook mee-vermenigvuldigen',
    description:
      'De teller 2 in 2/5 vermenigvuldig je met de noemer 4 van 1/4 (2 × 4 = 8). De teller 1 in 1/4 vermenigvuldig je met de noemer 5 van 2/5 (1 × 5 = 5).',
  },
  {
    title: 'Tellers bij elkaar optellen (noemer blijft gelijk)',
    description: 'Tel de nieuwe tellers op: 8 + 5 = 13. De noemer blijft 20, dus 13/20.',
  },
  {
    title: 'Vereenvoudigen als dat kan',
    description: 'Controleer of je teller en noemer door hetzelfde getal kunt delen. 13/20 kan niet kleiner.',
  },
];

const SUB_STEPS: StepItem[] = [
  {
    title: 'Gelijknamig maken (noemers × noemers)',
    description: 'Vermenigvuldig de noemers met elkaar: 4 × 3 = 12.',
  },
  {
    title: 'Tellers ook mee-vermenigvuldigen',
    description:
      'De teller 3 in 3/4 doe je × 3 (= 9). De teller 1 in 1/3 doe je × 4 (= 4). Je krijgt 9/12 − 4/12.',
  },
  {
    title: 'Tellers van elkaar aftrekken (noemer blijft gelijk)',
    description: 'Trek de nieuwe tellers van elkaar af: 9 − 4 = 5. De noemer blijft 12, dus 5/12.',
  },
  {
    title: 'Vereenvoudigen als dat kan',
    description: '5 en 12 hebben geen gezamenlijke deler groter dan 1. 5/12 is al zo klein mogelijk.',
  },
];

export function BreukenOptellenModule({ tab }: { tab: WorkspaceTab }) {
  const meta = getCardMeta(4);
  const [exampleMode, setExampleMode] = useState<'optellen' | 'aftrekken'>('optellen');
  const [step, setStep] = useState(0);

  // Zelf proberen state
  const [tryMode, setTryMode] = useState<'zelf' | 'eigen'>('zelf');
  const [op, setOp] = useState<'+' | '-'>('+');
  const [n1, setN1] = useState('2');
  const [d1, setD1] = useState('5');
  const [n2, setN2] = useState('1');
  const [d2, setD2] = useState('4');

  if (tab === 'uitleg') {
    const isAdd = exampleMode === 'optellen';
    const steps = isAdd ? ADD_STEPS : SUB_STEPS;
    const aN = isAdd ? 2 : 3;
    const aD = isAdd ? 5 : 4;
    const bN = isAdd ? 1 : 1;
    const bD = isAdd ? 4 : 3;
    const commonD = aD * bD;
    const newAN = aN * bD;
    const newBN = bN * aD;
    const resN = isAdd ? newAN + newBN : newAN - newBN;
    const sign = isAdd ? '+' : '−';

    return (
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 bg-white rounded-xl border border-[#D9E2DF] p-6 sm:p-8 space-y-6">
          {/* Basisbegrippen uit de rekenkaart */}
          <div className="bg-[#F6F8F7] rounded-xl border border-[#D9E2DF] p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="text-sm text-[#142221] space-y-1">
              <p className="font-semibold text-[#0E7C7B] text-xs">Basisbegrippen</p>
              <p>
                In een breuk zoals <Fraction numerator={2} denominator={3} size="sm" /> is de{' '}
                <strong>2 de teller</strong> (boven) en de <strong>3 de noemer</strong> (onder).
                Vereenvoudigen betekent: <em>de breuk zo klein mogelijk maken</em>.
              </p>
            </div>
          </div>

          {/* Schakelaar Optellen / Aftrekken */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EEF3F1]">
            <p className="text-xs font-semibold text-[#4B5E5C]">Voorbeeld bekijken</p>
            <div className="inline-flex p-1 bg-[#EEF3F1] rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setExampleMode('optellen');
                  setStep(0);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  isAdd ? 'bg-white text-[#142221] shadow-xs' : 'text-[#4B5E5C] hover:text-[#142221]'
                }`}
              >
                Optellen (2/5 + 1/4)
              </button>
              <button
                type="button"
                onClick={() => {
                  setExampleMode('aftrekken');
                  setStep(0);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  !isAdd ? 'bg-white text-[#142221] shadow-xs' : 'text-[#4B5E5C] hover:text-[#142221]'
                }`}
              >
                Aftrekken (3/4 − 1/3)
              </button>
            </div>
          </div>

          {/* Stap-voor-stap uitwerking met echte verticale breuken */}
          <div className="space-y-3">
            <div className="rounded-xl border border-[#D9E2DF] p-5 flex flex-wrap items-center justify-center gap-2 text-lg sm:text-xl math-num">
              <Fraction numerator={aN} denominator={aD} size="lg" highlightDen={step === 0} highlightNum={step === 1} />
              <span className="font-bold mx-1">{sign}</span>
              <Fraction numerator={bN} denominator={bD} size="lg" highlightDen={step === 0} highlightNum={step === 1} />
              <span className="font-bold mx-1">=</span>

              {step === 0 && (
                <>
                  <Fraction numerator="..." denominator={commonD} size="lg" highlightDen accent="teal" />
                  <span className="font-bold mx-1">{sign}</span>
                  <Fraction numerator="..." denominator={commonD} size="lg" highlightDen accent="teal" />
                </>
              )}

              {step >= 1 && (
                <>
                  <Fraction
                    numerator={newAN}
                    denominator={commonD}
                    size="lg"
                    highlightNum={step === 1 || step === 2}
                    accent={step === 1 ? 'teal' : 'default'}
                  />
                  <span className="font-bold mx-1">{sign}</span>
                  <Fraction
                    numerator={newBN}
                    denominator={commonD}
                    size="lg"
                    highlightNum={step === 1 || step === 2}
                    accent={step === 1 ? 'teal' : 'default'}
                  />
                </>
              )}

              {step >= 2 && (
                <>
                  <span className="font-bold mx-1">=</span>
                  <Fraction
                    numerator={resN}
                    denominator={commonD}
                    size="lg"
                    accent="green"
                  />
                </>
              )}
            </div>

            {/* Extra visuele verduidelijking bij de huidige stap */}
            <div className="bg-[#F6F8F7] rounded-xl border border-[#D9E2DF] p-4 text-sm text-[#142221] space-y-1.5">
              {step === 0 && (
                <p>
                  Noemers vermenigvuldigen: <span className="math-num font-semibold">{aD} × {bD} = {commonD}</span>. Beide breuken krijgen noemer <span className="math-num font-semibold">{commonD}</span>.
                </p>
              )}
              {step === 1 && (
                <>
                  <p>
                    Eerste breuk: teller en noemer allebei × {bD} →{' '}
                    <span className="math-num font-semibold">
                      {aN} × {bD} = {newAN}
                    </span>{' '}
                    (dus <span className="math-num">{newAN}/{commonD}</span>).
                  </p>
                  <p>
                    Tweede breuk: teller en noemer allebei × {aD} →{' '}
                    <span className="math-num font-semibold">
                      {bN} × {aD} = {newBN}
                    </span>{' '}
                    (dus <span className="math-num">{newBN}/{commonD}</span>).
                  </p>
                </>
              )}
              {step === 2 && (
                <p>
                  Tellers {isAdd ? 'optellen' : 'aftrekken'}:{' '}
                  <span className="math-num font-semibold text-[#3E6F18]">
                    {newAN} {sign} {newBN} = {resN}
                  </span>
                  . De noemer blijft gewoon <span className="math-num font-semibold">{commonD}</span>.
                </p>
              )}
              {step === 3 && (
                <p>
                  De breuk <span className="math-num font-semibold">{resN}/{commonD}</span> kan niet
                  verder worden vereenvoudigd. Het eindantwoord is{' '}
                  <span className="math-num font-bold text-[#3E6F18]">
                    {resN}/{commonD}
                  </span>
                  .
                </p>
              )}
            </div>
          </div>
        </section>

        <div className="lg:col-span-4">
          <StepSidebar
            steps={steps}
            currentStep={step}
            onChangeStep={setStep}
            coreRule={meta.coreRule}
            pdfCorrectionNote={meta.pdfCorrectionNote}
          />
        </div>
      </div>
    );
  }

  // Zelf proberen modus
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

  const commonDen = valid ? den1 * den2 : 1;
  const scaled1 = valid ? num1 * den2 : 0;
  const scaled2 = valid ? num2 * den1 : 0;
  const rawNum = op === '+' ? scaled1 + scaled2 : scaled1 - scaled2;
  const simplified = simplifyFraction(rawNum, commonDen);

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
        <InteractiveFractionBuilder kind="add-sub" problems={CARD4_PROBLEMS} coreRule={meta.coreRule} />
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
      <section className="lg:col-span-5 bg-white rounded-xl border border-[#D9E2DF] p-6 space-y-5">
        <div>
          <h2 className="font-display text-lg font-bold text-[#142221]">Reken je eigen breuken uit</h2>
          <p className="text-sm text-[#4B5E5C] mt-1">
            Vul gehele getallen in voor teller en noemer (noemer groter dan 0).
          </p>
        </div>

        <div className="flex items-center justify-center gap-4 py-2">
          <div className="flex flex-col items-center gap-1.5 w-20">
            <label htmlFor="b4-n1" className="text-[11px] font-semibold text-[#4B5E5C]">
              Teller 1
            </label>
            <input
              id="b4-n1"
              type="number"
              value={n1}
              onChange={(e) => setN1(e.target.value)}
              className="w-full text-center px-2 py-1.5 math-num text-base border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
            />
            <div className="w-full h-[2px] bg-[#142221]" aria-hidden="true" />
            <input
              id="b4-d1"
              aria-label="Noemer 1"
              type="number"
              min={1}
              value={d1}
              onChange={(e) => setD1(e.target.value)}
              className="w-full text-center px-2 py-1.5 math-num text-base border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
            />
            <span className="text-[11px] text-[#4B5E5C]">Noemer 1</span>
          </div>

          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => setOp('+')}
              aria-label="Optellen"
              aria-pressed={op === '+'}
              className={`w-10 h-10 rounded-lg font-bold text-lg border transition-colors cursor-pointer ${
                op === '+'
                  ? 'bg-[#0E7C7B] border-[#0E7C7B] text-white'
                  : 'bg-white border-[#D9E2DF] text-[#142221] hover:bg-[#EEF3F1]'
              }`}
            >
              +
            </button>
            <button
              type="button"
              onClick={() => setOp('-')}
              aria-label="Aftrekken"
              aria-pressed={op === '-'}
              className={`w-10 h-10 rounded-lg font-bold text-lg border transition-colors cursor-pointer ${
                op === '-'
                  ? 'bg-[#0E7C7B] border-[#0E7C7B] text-white'
                  : 'bg-white border-[#D9E2DF] text-[#142221] hover:bg-[#EEF3F1]'
              }`}
            >
              −
            </button>
          </div>

          <div className="flex flex-col items-center gap-1.5 w-20">
            <label htmlFor="b4-n2" className="text-[11px] font-semibold text-[#4B5E5C]">
              Teller 2
            </label>
            <input
              id="b4-n2"
              type="number"
              value={n2}
              onChange={(e) => setN2(e.target.value)}
              className="w-full text-center px-2 py-1.5 math-num text-base border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
            />
            <div className="w-full h-[2px] bg-[#142221]" aria-hidden="true" />
            <input
              id="b4-d2"
              aria-label="Noemer 2"
              type="number"
              min={1}
              value={d2}
              onChange={(e) => setD2(e.target.value)}
              className="w-full text-center px-2 py-1.5 math-num text-base border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
            />
            <span className="text-[11px] text-[#4B5E5C]">Noemer 2</span>
          </div>
        </div>
      </section>

      <section className="lg:col-span-7 bg-white rounded-xl border border-[#D9E2DF] p-6 sm:p-8 space-y-4">
        <h3 className="font-display text-base font-bold text-[#142221]">Stapsgewijze uitwerking</h3>
        {!valid ? (
          <div className="p-4 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
            Vul gehele getallen in en zorg dat beide noemers groter zijn dan 0.
          </div>
        ) : (
          <div className="space-y-3 text-sm">
            <div className="p-4 rounded-lg bg-[#F6F8F7] border border-[#D9E2DF] flex flex-wrap items-center justify-between gap-2">
              <span className="text-[#4B5E5C]">
                <strong className="text-[#142221]">Stap 1 &amp; 2 (gelijknamig):</strong> noemer{' '}
                <span className="math-num">{den1} × {den2} = {commonDen}</span>
              </span>
              <div className="flex items-center gap-1 math-num">
                <Fraction numerator={scaled1} denominator={commonDen} size="sm" />
                <span>{op === '+' ? '+' : '−'}</span>
                <Fraction numerator={scaled2} denominator={commonDen} size="sm" />
              </div>
            </div>

            <div className="p-4 rounded-lg bg-[#F6F8F7] border border-[#D9E2DF] flex flex-wrap items-center justify-between gap-2">
              <span className="text-[#4B5E5C]">
                <strong className="text-[#142221]">
                  Stap 3 (tellers {op === '+' ? 'optellen' : 'aftrekken'}):
                </strong>{' '}
                <span className="math-num">
                  {scaled1} {op === '+' ? '+' : '−'} {scaled2} = {rawNum}
                </span>
              </span>
              <Fraction numerator={rawNum} denominator={commonDen} size="md" accent="teal" />
            </div>

            <div className="p-4 rounded-lg bg-[#EEF7E6] border border-[#CFE4BC] flex flex-wrap items-center justify-between gap-2">
              <div className="text-[#142221]">
                <strong className="text-[#3E6F18]">Stap 4 (vereenvoudigen):</strong>{' '}
                {simplified.canSimplify ? (
                  <span>
                    Beide getallen delen door <span className="math-num font-semibold">{simplified.divisor}</span>.
                  </span>
                ) : (
                  <span>Kan niet kleiner worden gemaakt.</span>
                )}
              </div>
              <div className="math-num text-lg font-bold text-[#3E6F18]">
                {simplified.den === 1 ? (
                  simplified.num
                ) : (
                  <Fraction
                    numerator={simplified.num}
                    denominator={simplified.den}
                    size="md"
                    accent="green"
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </section>
        </div>
      )}
    </div>
  );
}
