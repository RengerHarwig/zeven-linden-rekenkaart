import { FormEvent, useState } from 'react';
import { ArrowRight, CheckCircle2, RotateCcw } from 'lucide-react';
import { formatNL, OrderExample, parseAnswerNL } from '../utils/math';

interface ChoiceOption {
  id: string;
  stage: 1 | 2 | 3 | 4;
  leftToRight: boolean;
  kicker: string;
  title: string;
  subtitle: string;
  symbol: string;
}

const ORDER_CHOICES: ChoiceOption[] = [
  {
    id: 's1',
    stage: 1,
    leftToRight: false,
    kicker: 'Stap 1',
    title: 'Haakjes',
    subtitle: 'Eerst uitrekenen wat tussen haakjes staat',
    symbol: '( )',
  },
  {
    id: 's2',
    stage: 2,
    leftToRight: false,
    kicker: 'Stap 2',
    title: 'Kwadraat en wortel',
    subtitle: 'Machten en wortels uitrekenen',
    symbol: '² en √',
  },
  {
    id: 's3',
    stage: 3,
    leftToRight: false,
    kicker: 'Stap 3',
    title: 'Vermenigvuldigen of delen',
    subtitle: 'Er staat één × of : in de som',
    symbol: '× of :',
  },
  {
    id: 's3-ltr',
    stage: 3,
    leftToRight: true,
    kicker: 'Stap 3 · extra regel',
    title: '× en : van links naar rechts',
    subtitle: 'Meerdere × / : → werk van links naar rechts',
    symbol: '× / : →',
  },
  {
    id: 's4',
    stage: 4,
    leftToRight: false,
    kicker: 'Stap 4',
    title: 'Optellen of aftrekken',
    subtitle: 'Er staat één + of − in de som',
    symbol: '+ of −',
  },
  {
    id: 's4-ltr',
    stage: 4,
    leftToRight: true,
    kicker: 'Stap 4 · extra regel',
    title: '+ en − van links naar rechts',
    subtitle: 'Meerdere + / − → werk van links naar rechts',
    symbol: '+ / − →',
  },
];

interface InteractiveOrderBuilderProps {
  example: OrderExample;
  expectedNumber: number;
  prefix?: string;
  unit?: string;
  onSolved?: () => void;
}

export function InteractiveOrderBuilder({
  example,
  expectedNumber,
  prefix,
  unit,
  onSolved,
}: InteractiveOrderBuilderProps) {
  // Leerling kiest eerst alle rekenvolgorde-stappen tot de laatste stap, en rekent daarna zelf het eindantwoord uit.
  const totalRuleSteps = Math.max(1, example.steps.length - 1);
  const [stepIdx, setStepIdx] = useState(0);
  const [awaitingLtrPick, setAwaitingLtrPick] = useState(false);
  const [answerInput, setAnswerInput] = useState('');
  const [solved, setSolved] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'hint' | 'error'; text: string } | null>(
    null
  );

  const inFinalCalc = !solved && stepIdx >= totalRuleSteps;
  const activeStep = example.steps[Math.min(stepIdx, example.steps.length - 1)];
  const currentExpr = stepIdx === 0 ? example.expression : example.steps[stepIdx - 1].resultExpr;

  const handleReset = () => {
    setStepIdx(0);
    setAwaitingLtrPick(false);
    setAnswerInput('');
    setSolved(false);
    setFeedback(null);
  };

  const handleChooseOption = (opt: ChoiceOption) => {
    if (inFinalCalc || solved) return;
    const expectedStage = activeStep.stage;
    const expectedLtr = Boolean(activeStep.needsLeftToRight);

    if (opt.stage !== expectedStage) {
      setAwaitingLtrPick(false);
      setFeedback({
        kind: 'error',
        text: 'Nog niet helemaal. Loop de volgorde van stap 1 naar stap 4 langs: staat er nog een hogere bewerking in de som?',
      });
      return;
    }

    if (expectedLtr && !opt.leftToRight) {
      const pairLabel = expectedStage === 3 ? '× en :' : '+ en −';
      setAwaitingLtrPick(false);
      setFeedback({
        kind: 'hint',
        text: `De stap (${pairLabel}) klopt, maar er staan meerdere tekens van deze stap in de som! Kies daarom “${pairLabel} van links naar rechts”.`,
      });
      return;
    }

    if (!expectedLtr && opt.leftToRight) {
      const pairLabel = expectedStage === 3 ? '× of :' : '+ of −';
      setAwaitingLtrPick(false);
      setFeedback({
        kind: 'hint',
        text: `Stap ${expectedStage} klopt! Hier staat maar één ${pairLabel}, dus “van links naar rechts” is bij deze stap niet nodig.`,
      });
      return;
    }

    if (expectedLtr && activeStep.ltrChoices) {
      setAwaitingLtrPick(true);
      setFeedback({
        kind: 'ok',
        text: 'Goed gezien! Hier geldt de regel van links naar rechts. Klik nu aan welk deel links staat.',
      });
      return;
    }

    const nextIdx = stepIdx + 1;
    setStepIdx(nextIdx);
    setAwaitingLtrPick(false);
    setFeedback({
      kind: 'ok',
      text:
        nextIdx >= totalRuleSteps
          ? `Goed gekozen! ${activeStep.explanation} Reken nu zelf de laatste som uit.`
          : `Goed gekozen! ${activeStep.explanation}`,
    });
  };

  const handlePickLtrSubExpr = (chosenExpr: string) => {
    if (chosenExpr === activeStep.highlight) {
      const nextIdx = stepIdx + 1;
      setStepIdx(nextIdx);
      setAwaitingLtrPick(false);
      setFeedback({
        kind: 'ok',
        text:
          nextIdx >= totalRuleSteps
            ? `Precies! ${activeStep.explanation} Reken nu zelf het eindantwoord uit.`
            : `Precies! ${activeStep.explanation}`,
      });
    } else {
      setFeedback({
        kind: 'error',
        text: `Niet helemaal: “${chosenExpr}” staat meer naar rechts. Begin bij links-naar-rechts altijd met het linker deel.`,
      });
    }
  };

  const handleCheckFinal = (e: FormEvent) => {
    e.preventDefault();
    const parsed = parseAnswerNL(answerInput, expectedNumber);
    if (parsed === null) {
      setFeedback({ kind: 'error', text: 'Vul eerst een geldig getal in.' });
      return;
    }

    if (Math.abs(parsed - expectedNumber) <= 0.001) {
      setSolved(true);
      onSolved?.();
      setFeedback({
        kind: 'ok',
        text: `Helemaal goed! ${currentExpr} = ${prefix ?? ''}${formatNL(expectedNumber, 2)}${
          unit ? ` ${unit}` : ''
        }.`,
      });
    } else {
      setFeedback({
        kind: 'error',
        text: `Nog niet helemaal. Reken de laatste stap (${currentExpr}) nog een keer rustig uit.`,
      });
    }
  };

  return (
    <div className="space-y-5">
      {/* Compacte voortgangsbalk */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B5E5C]">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span
            className={`inline-flex items-center gap-1 ${
              stepIdx >= totalRuleSteps
                ? 'text-[#3E6F18] font-medium'
                : 'text-[#0A6362] font-semibold'
            }`}
          >
            {stepIdx >= totalRuleSteps && <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />}
            <span>
              Rekenvolgorde opzetten ({Math.min(stepIdx, totalRuleSteps)}/{totalRuleSteps})
            </span>
          </span>
          <span aria-hidden="true" className="text-[#C6D4D0]">
            →
          </span>
          <span
            className={`inline-flex items-center gap-1 ${
              solved
                ? 'text-[#3E6F18] font-medium'
                : inFinalCalc
                ? 'text-[#0A6362] font-semibold'
                : 'text-[#526664]'
            }`}
          >
            {solved && <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />}
            <span>Eindantwoord uitrekenen</span>
          </span>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="text-xs font-medium text-[#4B5E5C] hover:text-[#0E7C7B] underline underline-offset-4 cursor-pointer"
        >
          Opnieuw beginnen
        </button>
      </div>

      {/* Live som + gemaakte tussenstappen */}
      <div className="bg-[#F6F8F7] rounded-xl border border-[#D9E2DF] p-5 space-y-3">
        <div className="text-center">
          <p className="text-xs font-medium text-[#4B5E5C] mb-1">
            {solved
              ? 'Eindantwoord bereikt!'
              : inFinalCalc
              ? 'Laatste stap — reken nu uit:'
              : 'Huidige som:'}
          </p>
          <p
            className={`math-num text-2xl sm:text-3xl font-bold ${
              solved ? 'text-[#3E6F18]' : 'text-[#142221]'
            }`}
          >
            {solved
              ? `${prefix ?? ''}${formatNL(expectedNumber, 2)}${unit ? ` ${unit}` : ''}`
              : currentExpr}
          </p>
        </div>

        {stepIdx > 0 && (
          <ol className="pt-3 border-t border-[#D9E2DF] space-y-1.5 text-xs sm:text-sm">
            {example.steps.slice(0, stepIdx).map((s, idx) => (
              <li key={idx} className="flex flex-wrap items-center justify-between gap-2 text-[#4B5E5C]">
                <span>
                  <span className="font-semibold text-[#0E7C7B]">
                    {idx + 1}. {s.stageName}
                  </span>
                  {s.needsLeftToRight && (
                    <span className="text-[#3E6F18] ml-1.5">(links → rechts: {s.highlight})</span>
                  )}
                </span>
                <span className="math-num font-semibold text-[#142221]">→ {s.resultExpr}</span>
              </li>
            ))}
          </ol>
        )}
      </div>

      {/* Stap-keuze of links-naar-rechts deelkeuze */}
      {!inFinalCalc && !solved && awaitingLtrPick && activeStep.ltrChoices && (
        <div className="rounded-xl bg-[#E6F4F3]/70 border border-[#0E7C7B] p-5 space-y-3">
          <p className="text-sm font-semibold text-[#0A6362]">
            Van links naar rechts: welk deel reken je als eerste uit?
          </p>
          <div className="grid sm:grid-cols-2 gap-3">
            {activeStep.ltrChoices.map((expr) => (
              <button
                key={expr}
                type="button"
                onClick={() => handlePickLtrSubExpr(expr)}
                className="px-4 py-3 rounded-xl bg-white border border-[#0E7C7B]/40 hover:border-[#0E7C7B] math-num text-lg font-bold text-[#142221] transition-colors cursor-pointer"
              >
                {expr}
              </button>
            ))}
          </div>
        </div>
      )}

      {!inFinalCalc && !solved && !awaitingLtrPick && (
        <div className="space-y-2.5">
          <p className="text-sm font-semibold text-[#0A6362]">
            Stap {stepIdx + 1} — Welke rekenregel geldt nu als eerste?
          </p>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {ORDER_CHOICES.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleChooseOption(opt)}
                className={`text-left p-3.5 rounded-xl border transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                  opt.leftToRight
                    ? 'bg-[#F6F8F7] border-[#B8D4D2] hover:border-[#0E7C7B] hover:bg-[#E6F4F3]/50'
                    : 'bg-white border-[#D9E2DF] hover:border-[#0E7C7B] hover:bg-[#F6F8F7]'
                }`}
              >
                <div className="min-w-0">
                  <span
                    className={`text-xs font-semibold flex items-center gap-1 ${
                      opt.leftToRight ? 'text-[#3E6F18]' : 'text-[#0E7C7B]'
                    }`}
                  >
                    <span>{opt.kicker}</span>
                    {opt.leftToRight && <ArrowRight className="w-3 h-3" aria-hidden="true" />}
                  </span>
                  <div className="text-sm font-semibold text-[#142221] mt-0.5">{opt.title}</div>
                  <div className="text-xs text-[#4B5E5C] mt-0.5">{opt.subtitle}</div>
                </div>
                <span className="math-num text-xs font-semibold text-[#4B5E5C] whitespace-nowrap shrink-0">
                  {opt.symbol}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Laatste stap: eindantwoord zelf typen */}
      {inFinalCalc && (
        <form
          onSubmit={handleCheckFinal}
          className="rounded-xl bg-[#E6F4F3]/60 border border-[#0E7C7B] p-5 space-y-3"
        >
          <label htmlFor="order-final-answer" className="block text-sm font-semibold text-[#0A6362]">
            Laatste stap — Reken <span className="math-num">{currentExpr}</span> uit:
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center bg-white border border-[#C6D4D0] rounded-lg focus-within:border-[#0E7C7B] overflow-hidden">
              {prefix && (
                <span className="pl-3 pr-1 text-base font-semibold text-[#4B5E5C]">{prefix}</span>
              )}
              <input
                id="order-final-answer"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={answerInput}
                onChange={(e) => setAnswerInput(e.target.value)}
                placeholder="Eindantwoord..."
                className="w-40 px-3 py-2 text-base math-num font-medium text-[#142221] outline-none bg-transparent"
              />
              {unit && <span className="pr-3 pl-1 text-sm font-medium text-[#4B5E5C]">{unit}</span>}
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold text-white bg-[#0E7C7B] hover:bg-[#0A6362] rounded-lg cursor-pointer"
            >
              Controleer
            </button>
          </div>
        </form>
      )}

      {solved && (
        <div className="rounded-xl bg-[#EEF7E6] border border-[#CFE4BC] p-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold text-[#3E6F18]">
            Helemaal goed! <span className="math-num">{example.expression}</span> ={' '}
            <span className="math-num">
              {prefix ?? ''}
              {formatNL(expectedNumber, 2)}
              {unit ? ` ${unit}` : ''}
            </span>
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#CFE4BC] bg-white text-[#142221] hover:border-[#0E7C7B] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Opnieuw</span>
          </button>
        </div>
      )}

      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className={`p-4 rounded-xl border text-sm ${
            feedback.kind === 'ok'
              ? 'bg-[#EEF7E6] border-[#CFE4BC] text-[#142221]'
              : feedback.kind === 'hint'
              ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#78350F]'
              : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
          }`}
        >
          <strong>
            {feedback.kind === 'ok' ? 'Goed: ' : feedback.kind === 'hint' ? 'Let op: ' : 'Tip: '}
          </strong>
          {feedback.text}
        </div>
      )}
    </div>
  );
}
