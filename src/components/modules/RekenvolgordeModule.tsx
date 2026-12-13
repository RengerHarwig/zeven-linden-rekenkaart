import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { getCardMeta } from '../../data/cards';
import { WorkspaceTab } from '../../types/rekenkaart';
import { ORDER_OF_OPS_EXAMPLES } from '../../utils/math';
import { StepItem, StepSidebar } from '../MathDisplay';

const ORDER_RULES = [
  { nr: 1 as const, title: 'Haakjes', symbol: '( )' },
  { nr: 2 as const, title: 'Kwadraat en wortel', symbol: '² en √' },
  { nr: 3 as const, title: 'Vermenigvuldigen en delen', symbol: '× en :' },
  { nr: 4 as const, title: 'Optellen en aftrekken', symbol: '+ en −' },
];

interface ChoiceOption {
  id: string;
  stage: 1 | 2 | 3 | 4;
  leftToRight: boolean;
  kicker: string;
  title: string;
  subtitle: string;
  symbol: string;
}

const QUIZ_CHOICES: ChoiceOption[] = [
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
    subtitle: 'Meerdere × / : in de som → eerst links',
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
    subtitle: 'Meerdere + / − in de som → eerst links',
    symbol: '+ / − →',
  },
];

export function RekenvolgordeModule({ tab }: { tab: WorkspaceTab }) {
  const meta = getCardMeta(3);
  const [exampleIdx, setExampleIdx] = useState(0);
  const [step, setStep] = useState(0);

  // Zelf proberen: kies stap + links-naar-rechts regel (+ welk deel links staat)
  const [quizIdx, setQuizIdx] = useState(4); // Start met som waarin ×/: én +/− links-naar-rechts voorkomen
  const [quizStep, setQuizStep] = useState(0);
  const [awaitingLtrPick, setAwaitingLtrPick] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'hint' | 'error'; text: string } | null>(
    null
  );

  if (tab === 'uitleg') {
    const example = ORDER_OF_OPS_EXAMPLES[exampleIdx];
    const current = example.steps[Math.min(step, example.steps.length - 1)];

    const sidebarSteps: StepItem[] = example.steps.map((s) => ({
      title: `${s.stageName} (${s.ruleLabel})`,
      description: s.explanation,
    }));

    return (
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-8 bg-white rounded-xl border border-[#D9E2DF] p-6 sm:p-8 space-y-6">
          {/* Keuze uit 3 voorbeeldsommen: kaartvoorbeeld, ×/: links→rechts, +/− links→rechts */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EEF3F1]">
            <p className="text-xs font-semibold text-[#0E7C7B]">Kies een voorbeeldsom</p>
            <div className="inline-flex flex-wrap gap-1.5">
              {ORDER_OF_OPS_EXAMPLES.slice(0, 3).map((ex, idx) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => {
                    setExampleIdx(idx);
                    setStep(0);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    exampleIdx === idx
                      ? 'bg-[#E6F4F3] border-[#0E7C7B] text-[#0A6362]'
                      : 'bg-white border-[#D9E2DF] text-[#4B5E5C] hover:text-[#142221]'
                  }`}
                >
                  {ex.label}
                </button>
              ))}
            </div>
          </div>

          {/* 4 vaste regels met actieve markering */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {ORDER_RULES.map((rule) => {
              const active = current.stage === rule.nr;
              return (
                <div
                  key={rule.nr}
                  className={`rounded-lg border p-3 transition-colors ${
                    active
                      ? 'bg-[#E6F4F3] border-[#0E7C7B] text-[#0A6362]'
                      : 'bg-[#F6F8F7] border-[#D9E2DF] text-[#4B5E5C]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>Stap {rule.nr}</span>
                    <span className="math-num">{rule.symbol}</span>
                  </div>
                  <div className="text-xs sm:text-sm font-semibold text-[#142221] mt-1">
                    {rule.title}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Uitwerking regel voor regel */}
          <div className="bg-[#F6F8F7] rounded-xl border border-[#D9E2DF] p-5 sm:p-6">
            <p className="text-xs font-semibold text-[#4B5E5C] mb-3">
              Voorbeeldsom: <span className="math-num text-[#142221]">{example.expression} =</span>
            </p>

            <div className="space-y-3">
              {example.steps.slice(0, step + 1).map((s, i) => {
                const isCurrent = i === step;
                return (
                  <div
                    key={s.stageName}
                    className={`rounded-lg border p-4 transition-colors ${
                      isCurrent
                        ? 'bg-white border-[#0E7C7B]'
                        : 'bg-white/70 border-[#D9E2DF]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B5E5C] mb-1.5">
                      <span className="font-semibold text-[#0E7C7B]">{s.stageName}</span>
                      <span className="math-num">
                        {s.needsLeftToRight ? 'Regel: van links naar rechts →' : s.ruleLabel}
                      </span>
                    </div>
                    <div className="math-num text-lg sm:text-xl text-[#142221] flex flex-wrap items-center gap-x-2">
                      <span>
                        {s.before}
                        <mark className="bg-[#E6F4F3] text-[#0A6362] font-bold px-1.5 py-0.5 rounded">
                          {s.highlight}
                        </mark>
                        {s.after}
                      </span>
                      <span className="text-[#4B5E5C]">=</span>
                      <span
                        className={
                          i === example.steps.length - 1
                            ? 'font-bold text-[#3E6F18]'
                            : 'font-semibold text-[#142221]'
                        }
                      >
                        {s.resultExpr}
                      </span>
                    </div>
                    {isCurrent && (
                      <p className="text-sm text-[#4B5E5C] mt-2">{s.explanation}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl bg-[#FFFBEB] border border-[#FDE68A] p-4 text-sm text-[#78350F]">
            <strong>Let op!</strong> Staan er meerdere <span className="math-num font-semibold">×</span>{' '}
            en <span className="math-num font-semibold">:</span> tekens in de som, of meerdere{' '}
            <span className="math-num font-semibold">+</span> en{' '}
            <span className="math-num font-semibold">−</span> tekens? Werk dan altijd{' '}
            <strong>van links naar rechts</strong>.
          </div>
        </section>

        <div className="lg:col-span-4">
          <StepSidebar
            steps={sidebarSteps}
            currentStep={step}
            onChangeStep={setStep}
            coreRule={meta.coreRule}
            pdfCorrectionNote={meta.pdfCorrectionNote}
          />
        </div>
      </div>
    );
  }

  // Zelf proberen: kies steeds de juiste rekenstap én geef aan wanneer "van links naar rechts" geldt
  const quizEx = ORDER_OF_OPS_EXAMPLES[quizIdx];
  const isFinished = quizStep >= quizEx.steps.length;
  const activeQuizStep = quizEx.steps[Math.min(quizStep, quizEx.steps.length - 1)];

  const resetQuiz = (newIdx: number) => {
    setQuizIdx(newIdx);
    setQuizStep(0);
    setAwaitingLtrPick(false);
    setFeedback(null);
  };

  const handleChooseOption = (opt: ChoiceOption) => {
    if (isFinished) return;
    const expectedStage = activeQuizStep.stage;
    const expectedLtr = Boolean(activeQuizStep.needsLeftToRight);

    if (opt.stage !== expectedStage) {
      setAwaitingLtrPick(false);
      setFeedback({
        kind: 'error',
        text: 'Nog niet helemaal. Kijk rustig van stap 1 naar stap 4: staat er nog een hogere bewerking in deze som?',
      });
      return;
    }

    // Juiste stap, maar vergeten "van links naar rechts" aan te geven
    if (expectedLtr && !opt.leftToRight) {
      const pairLabel = expectedStage === 3 ? '× en :' : '+ en −';
      setAwaitingLtrPick(false);
      setFeedback({
        kind: 'hint',
        text: `De stap (${pairLabel}) klopt, maar er staan meerdere gelijkwaardige tekens in de som! Kies daarom expliciet de regel “${pairLabel} van links naar rechts”.`,
      });
      return;
    }

    // Juiste stap, maar "van links naar rechts" aangeklikt terwijl er maar 1 teken is
    if (!expectedLtr && opt.leftToRight) {
      const pairLabel = expectedStage === 3 ? '× of :' : '+ of −';
      setAwaitingLtrPick(false);
      setFeedback({
        kind: 'hint',
        text: `Stap ${expectedStage} klopt! Hier staat maar één ${pairLabel} in de som, dus de regel “van links naar rechts” is bij deze stap niet nodig. Kies de gewone knop voor Stap ${expectedStage}.`,
      });
      return;
    }

    // Helemaal goed! Als het een links-naar-rechts stap is, laat de leerling ook het linkerdeel aanwijzen
    if (expectedLtr && activeQuizStep.ltrChoices) {
      setAwaitingLtrPick(true);
      setFeedback({
        kind: 'ok',
        text: 'Goed gezien! Hier geldt de regel van links naar rechts. Kies nu welk deel links staat en dus als eerste uitgerekend wordt.',
      });
      return;
    }

    // Normale stap direct doorzetten
    setQuizStep((prev) => prev + 1);
    setAwaitingLtrPick(false);
    setFeedback({
      kind: 'ok',
      text: `Goed gekozen! ${activeQuizStep.explanation}`,
    });
  };

  const handlePickLtrSubExpr = (chosenExpr: string) => {
    if (!activeQuizStep) return;
    if (chosenExpr === activeQuizStep.highlight) {
      setQuizStep((prev) => prev + 1);
      setAwaitingLtrPick(false);
      setFeedback({
        kind: 'ok',
        text: `Precies! ${activeQuizStep.explanation}`,
      });
    } else {
      setFeedback({
        kind: 'error',
        text: `Niet helemaal: “${chosenExpr}” staat meer naar rechts. Bij de regel van links naar rechts begin je altijd met het linker deel.`,
      });
    }
  };

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      <section className="lg:col-span-8 bg-white rounded-xl border border-[#D9E2DF] p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EEF3F1]">
          <div>
            <h2 className="font-display text-lg font-bold text-[#142221]">
              Welke rekenstap en regel gelden nu?
            </h2>
            <p className="text-sm text-[#4B5E5C] mt-0.5">
              Geef per stap aan welke rekenregel aan de beurt is — en let goed op wanneer{' '}
              <strong>van links naar rechts</strong> bij <span className="math-num">× / :</span> of{' '}
              <span className="math-num">+ / −</span> nodig is.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {ORDER_OF_OPS_EXAMPLES.map((ex, i) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => resetQuiz(i)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                  quizIdx === i
                    ? 'bg-[#E6F4F3] border-[#0E7C7B] text-[#0A6362]'
                    : 'bg-white border-[#D9E2DF] text-[#4B5E5C] hover:text-[#142221]'
                }`}
              >
                Som {i + 1}
              </button>
            ))}
          </div>
        </div>

        {/* Huidige expressie */}
        <div className="bg-[#F6F8F7] rounded-xl border border-[#D9E2DF] p-6 text-center">
          <p className="text-xs font-medium text-[#4B5E5C] mb-2">
            {isFinished ? 'Eindantwoord bereikt!' : `Huidige som · ${quizEx.label}`}
          </p>
          <p
            className={`math-num text-2xl sm:text-3xl font-bold ${
              isFinished ? 'text-[#3E6F18]' : 'text-[#142221]'
            }`}
          >
            {quizStep === 0 ? quizEx.expression : quizEx.steps[quizStep - 1].resultExpr}
          </p>
        </div>

        {/* Vervolgvraag bij van links naar rechts: welk deel eerst? */}
        {!isFinished && awaitingLtrPick && activeQuizStep.ltrChoices ? (
          <div className="rounded-xl bg-[#E6F4F3]/70 border border-[#0E7C7B] p-5 space-y-3">
            <p className="text-sm font-semibold text-[#0A6362]">
              Van links naar rechts: welk deel reken je als eerste uit?
            </p>
            <div className="grid sm:grid-cols-2 gap-3">
              {activeQuizStep.ltrChoices.map((expr) => (
                <button
                  key={expr}
                  type="button"
                  onClick={() => handlePickLtrSubExpr(expr)}
                  className="px-4 py-3.5 rounded-xl bg-white border border-[#0E7C7B]/40 hover:border-[#0E7C7B] hover:bg-[#F6F8F7] math-num text-lg font-bold text-[#142221] transition-colors cursor-pointer"
                >
                  {expr}
                </button>
              ))}
            </div>
          </div>
        ) : !isFinished ? (
          /* 6 keuzeknoppen inclusief expliciete "van links naar rechts" opties voor ×/: en +/− */
          <div className="grid sm:grid-cols-2 gap-3">
            {QUIZ_CHOICES.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleChooseOption(opt)}
                className={`text-left p-4 rounded-xl border transition-colors flex items-center justify-between gap-3 cursor-pointer ${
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
                <span className="math-num text-sm font-semibold text-[#4B5E5C] whitespace-nowrap shrink-0">
                  {opt.symbol}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-[#EEF7E6] border border-[#CFE4BC]">
            <p className="text-sm font-semibold text-[#3E6F18]">
              Gelukt! De hele som <span className="math-num">{quizEx.expression}</span> is gelijk aan{' '}
              <span className="math-num">{quizEx.answer}</span>.
            </p>
            <button
              type="button"
              onClick={() => resetQuiz(quizIdx)}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0E7C7B] hover:bg-[#0A6362] rounded-lg cursor-pointer"
            >
              Nog een keer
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
      </section>

      <aside className="lg:col-span-4 bg-white rounded-xl border border-[#D9E2DF] p-5 space-y-3">
        <h3 className="font-display text-sm font-bold text-[#142221]">Gemaakte stappen</h3>
        {quizStep === 0 ? (
          <p className="text-sm text-[#4B5E5C]">
            Kies links de eerste stap (en geef aan of de links-naar-rechtsregel nodig is) om de
            uitwerking op te bouwen.
          </p>
        ) : (
          <ol className="space-y-2.5 text-sm">
            {quizEx.steps.slice(0, quizStep).map((s, idx) => (
              <li
                key={`${s.stageName}-${idx}`}
                className="p-3 rounded-lg bg-[#F6F8F7] border border-[#D9E2DF]"
              >
                <div className="text-xs font-semibold text-[#0E7C7B]">
                  {idx + 1}. {s.stageName}
                </div>
                {s.needsLeftToRight && (
                  <div className="text-[11px] font-medium text-[#3E6F18] mt-0.5">
                    Regel toegepast: van links naar rechts ({s.highlight})
                  </div>
                )}
                <div className="math-num text-sm font-semibold text-[#142221] mt-1">
                  → {s.resultExpr}
                </div>
              </li>
            ))}
          </ol>
        )}
      </aside>
    </div>
  );
}
