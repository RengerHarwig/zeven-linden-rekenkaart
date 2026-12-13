import { useState } from 'react';
import { ArrowUpDown, CheckCircle2, HelpCircle, RotateCcw } from 'lucide-react';
import { simplifyFraction } from '../utils/math';
import { Fraction } from './MathDisplay';

export interface FractionBuilderProblem {
  id: string;
  op: '+' | '-' | '×' | ':';
  n1: number;
  d1: number;
  n2: number;
  d2: number;
  label: string;
  wholeUnit?: string;
}

interface InteractiveFractionBuilderProps {
  kind: 'add-sub' | 'multiply' | 'divide';
  problems: FractionBuilderProblem[];
  coreRule: string;
  embedded?: boolean;
  onSolved?: () => void;
}

export function InteractiveFractionBuilder({
  kind,
  problems,
  coreRule,
  embedded = false,
  onSolved,
}: InteractiveFractionBuilderProps) {
  const [probIdx, setProbIdx] = useState(0);
  const prob = problems[probIdx];

  // Fasen:
  // add-sub: 1 = gelijknamig noemer, 2 = nieuwe tellers, 3 = optellen/aftrekken, 4 = vereenvoudigen, 5 = klaar
  // multiply: 1 = tellers ×, 2 = noemers ×, 3 = vereenvoudigen, 4 = klaar
  // divide: 1 = achterste omdraaien, 2 = : wordt ×, 3 = tellers ×, 4 = noemers ×, 5 = vereenvoudigen, 6 = klaar
  const [phase, setPhase] = useState(1);

  // Invoerwaarden per stap
  const [chosenCommonDen, setChosenCommonDen] = useState<number>(prob.d1 * prob.d2);
  const [commonDenInput, setCommonDenInput] = useState('');
  const [scaled1Input, setScaled1Input] = useState('');
  const [scaled2Input, setScaled2Input] = useState('');
  const [resNumInput, setResNumInput] = useState('');
  const [resDenInput, setResDenInput] = useState('');
  const [simpDecision, setSimpDecision] = useState<'none' | 'yes'>('none');
  const [simpNumInput, setSimpNumInput] = useState('');
  const [simpDenInput, setSimpDenInput] = useState('');
  const [showHint, setShowHint] = useState(false);

  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'hint' | 'error'; text: string } | null>(
    null
  );

  const resetForProblem = (nextIdx: number) => {
    const next = problems[nextIdx];
    setProbIdx(nextIdx);
    setPhase(1);
    setChosenCommonDen(next.d1 * next.d2);
    setCommonDenInput('');
    setScaled1Input('');
    setScaled2Input('');
    setResNumInput('');
    setResDenInput('');
    setSimpDecision('none');
    setSimpNumInput('');
    setSimpDenInput('');
    setShowHint(false);
    setFeedback(null);
  };

  // Berekende verwachte waarden voor de actieve som
  const scaled1Expected = (prob.n1 * chosenCommonDen) / prob.d1;
  const scaled2Expected = (prob.n2 * chosenCommonDen) / prob.d2;

  const rawResultNum =
    kind === 'add-sub'
      ? prob.op === '+'
        ? scaled1Expected + scaled2Expected
        : scaled1Expected - scaled2Expected
      : kind === 'multiply'
      ? prob.n1 * prob.n2
      : prob.n1 * prob.d2;

  const rawResultDen =
    kind === 'add-sub'
      ? chosenCommonDen
      : kind === 'multiply'
      ? prob.d1 * prob.d2
      : prob.d1 * prob.n2;

  const simplified = simplifyFraction(rawResultNum, rawResultDen);

  const simplifyPhase = kind === 'add-sub' ? 4 : kind === 'multiply' ? 3 : 5;
  const donePhase = simplifyPhase + 1;

  // --- Handlers voor Kaart 4 (Optellen & Aftrekken) ---
  const handleCheckCommonDen = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number.parseInt(commonDenInput.trim(), 10);
    if (!Number.isInteger(val) || val <= 0) {
      setFeedback({ kind: 'error', text: 'Vul een positief geheel getal in voor de noemer.' });
      return;
    }

    if (val % prob.d1 === 0 && val % prob.d2 === 0) {
      setChosenCommonDen(val);
      setPhase(2);
      setShowHint(false);
      setFeedback({
        kind: 'ok',
        text: `Goed! Beide breuken kunnen naar noemer ${val}. Reken nu beide nieuwe tellers uit.`,
      });
      return;
    }

    if (val === prob.d1 + prob.d2) {
      setFeedback({
        kind: 'error',
        text: `Pas op: tel de noemers niet bij elkaar op (${prob.d1} + ${prob.d2}), maar vermenigvuldig ze met elkaar (${prob.d1} × ${prob.d2}).`,
      });
      return;
    }

    setFeedback({
      kind: 'error',
      text: `${val} is niet deelbaar door zowel ${prob.d1} als ${prob.d2}. Tip: vermenigvuldig de noemers met elkaar (${prob.d1} × ${prob.d2}).`,
    });
  };

  const handleCheckScaledNums = (e: React.FormEvent) => {
    e.preventDefault();
    const v1 = Number.parseInt(scaled1Input.trim(), 10);
    const v2 = Number.parseInt(scaled2Input.trim(), 10);
    if (!Number.isInteger(v1) || !Number.isInteger(v2)) {
      setFeedback({ kind: 'error', text: 'Vul voor beide tellers een geheel getal in.' });
      return;
    }

    if (v1 === scaled1Expected && v2 === scaled2Expected) {
      setPhase(3);
      setShowHint(false);
      setFeedback({
        kind: 'ok',
        text: `Helemaal goed! ${scaled1Expected}/${chosenCommonDen} ${prob.op === '+' ? '+' : '−'} ${scaled2Expected}/${chosenCommonDen}. Reken nu de uitkomst uit.`,
      });
      return;
    }

    if (v1 === prob.n1 && v2 === prob.n2) {
      setFeedback({
        kind: 'error',
        text: 'Vergeet niet om de tellers ook mee te vermenigvuldigen! Wat je onder keer doet, doe je boven ook keer.',
      });
      return;
    }

    const f1 = chosenCommonDen / prob.d1;
    const f2 = chosenCommonDen / prob.d2;
    setFeedback({
      kind: 'hint',
      text: `Kijk nog even goed: bij de eerste breuk is de noemer × ${f1} gegaan (dus teller ${prob.n1} × ${f1}), en bij de tweede breuk × ${f2} (dus teller ${prob.n2} × ${f2}).`,
    });
  };

  const handleCheckAddSubResult = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number.parseInt(resNumInput.trim(), 10);
    const d = Number.parseInt(resDenInput.trim(), 10);
    if (!Number.isInteger(n) || !Number.isInteger(d)) {
      setFeedback({ kind: 'error', text: 'Vul zowel de teller als de noemer in.' });
      return;
    }

    if (n === rawResultNum && d === chosenCommonDen) {
      setPhase(4);
      setShowHint(false);
      setFeedback({
        kind: 'ok',
        text: `Goed uitgerekend (${rawResultNum}/${chosenCommonDen})! Controleer als laatste stap of je nog kunt vereenvoudigen.`,
      });
      return;
    }

    if (d === chosenCommonDen + chosenCommonDen || d === 0) {
      setFeedback({
        kind: 'error',
        text: `Let op: de noemer blijft altijd hetzelfde (${chosenCommonDen})! Je rekent alleen met de tellers.`,
      });
      return;
    }

    if (d !== chosenCommonDen) {
      setFeedback({
        kind: 'error',
        text: `De noemer verandert niet bij optellen of aftrekken — die blijft gewoon ${chosenCommonDen}.`,
      });
      return;
    }

    setFeedback({
      kind: 'error',
      text: `Reken de tellers nog een keer rustig uit: ${scaled1Expected} ${
        prob.op === '+' ? '+' : '−'
      } ${scaled2Expected}.`,
    });
  };

  // --- Handlers voor Kaart 5 & 6 (Tellers × en Noemers ×) ---
  const handleCheckMulNum = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number.parseInt(resNumInput.trim(), 10);
    const a = prob.n1;
    const b = kind === 'multiply' ? prob.n2 : prob.d2;
    if (!Number.isInteger(val)) {
      setFeedback({ kind: 'error', text: 'Vul een geheel getal in voor de nieuwe teller.' });
      return;
    }

    if (val === a * b) {
      setPhase((prev) => prev + 1);
      setShowHint(false);
      setFeedback({
        kind: 'ok',
        text: `Goed! ${a} × ${b} = ${a * b}. Vermenigvuldig nu de noemers met elkaar.`,
      });
      return;
    }

    if (val === a + b) {
      setFeedback({
        kind: 'error',
        text: `Let op het keerteken (×): vermenigvuldig ${a} × ${b}, niet optellen!`,
      });
      return;
    }

    setFeedback({
      kind: 'error',
      text: `Nog niet helemaal. Reken de bovenste getallen keer elkaar uit: ${a} × ${b}.`,
    });
  };

  const handleCheckMulDen = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number.parseInt(resDenInput.trim(), 10);
    const a = prob.d1;
    const b = kind === 'multiply' ? prob.d2 : prob.n2;
    if (!Number.isInteger(val)) {
      setFeedback({ kind: 'error', text: 'Vul een geheel getal in voor de nieuwe noemer.' });
      return;
    }

    if (val === a * b) {
      setPhase((prev) => prev + 1);
      setShowHint(false);
      setFeedback({
        kind: 'ok',
        text: `Goed! ${a} × ${b} = ${a * b}, dus je krijgt ${rawResultNum}/${rawResultDen}. Controleer nu of je kunt vereenvoudigen.`,
      });
      return;
    }

    if (val === a + b) {
      setFeedback({
        kind: 'error',
        text: `Let op: vermenigvuldig de onderste getallen (${a} × ${b}), tel ze niet bij elkaar op.`,
      });
      return;
    }

    setFeedback({
      kind: 'error',
      text: `Reken de onderste getallen keer elkaar uit: ${a} × ${b}.`,
    });
  };

  // --- Handlers voor Kaart 6 (Omdraaien & : wordt ×) ---
  const handlePickFlip = (choice: 'correct' | 'same' | 'wrongFirst') => {
    if (choice === 'correct') {
      setPhase(2);
      setFeedback({
        kind: 'ok',
        text: `Precies! De achterste breuk ${prob.n2}/${prob.d2} draait om naar ${prob.d2}/${prob.n2}. Wat gebeurt er nu met het deeldoorteken (:)?`,
      });
    } else if (choice === 'wrongFirst') {
      setFeedback({
        kind: 'error',
        text: `Pas op: je draait altijd de achterste breuk (${prob.n2}/${prob.d2}) om, nooit de voorste!`,
      });
    } else {
      setFeedback({
        kind: 'error',
        text: `Bij breuken delen moet je eerst de teller en noemer van de achterste breuk (${prob.n2}/${prob.d2}) omwisselen.`,
      });
    }
  };

  const handlePickOperatorSwap = (toMultiply: boolean) => {
    if (toMultiply) {
      setPhase(3);
      setFeedback({
        kind: 'ok',
        text: `Top! “:” wordt “×”. Nu heb je de keersom ${prob.n1}/${prob.d1} × ${prob.d2}/${prob.n2}. Vermenigvuldig eerst de tellers.`,
      });
    } else {
      setFeedback({
        kind: 'error',
        text: 'Nadat je de achterste breuk hebt omgedraaid, maak je van het deeldoorteken “:” altijd een keerteken “×”.',
      });
    }
  };

  // --- Handler voor Vereenvoudigen (alle 3 de breukenkaarten) ---
  const handleSimpDecision = (wantsToSimplify: boolean) => {
    if (wantsToSimplify) {
      if (simplified.canSimplify) {
        setSimpDecision('yes');
        setFeedback({
          kind: 'ok',
          text: `Goed gezien! Deel teller en noemer door hetzelfde getal en vul de vereenvoudigde breuk in.`,
        });
      } else {
        setFeedback({
          kind: 'hint',
          text: `Kijk nog eens goed naar ${rawResultNum} en ${rawResultDen}: er is geen getal groter dan 1 waardoor je ze allebei kunt delen. Deze breuk kan dus niet kleiner!`,
        });
      }
    } else {
      if (!simplified.canSimplify) {
        setPhase(donePhase);
        onSolved?.();
        setFeedback({
          kind: 'ok',
          text: `Klopt helemaal! ${rawResultNum}/${rawResultDen} kan niet verder worden vereenvoudigd.`,
        });
      } else {
        setFeedback({
          kind: 'hint',
          text: `Let op: ${rawResultNum} en ${rawResultDen} kun je nog allebei door hetzelfde getal delen! Kies dus “Ja, nog vereenvoudigen”.`,
        });
      }
    }
  };

  const handleCheckSimplified = (e: React.FormEvent) => {
    e.preventDefault();
    const isWholeResult = simplified.den === 1;
    const n = Number.parseInt(simpNumInput.trim(), 10);
    const d = isWholeResult && simpDenInput.trim() === '' ? 1 : Number.parseInt(simpDenInput.trim(), 10);
    if (!Number.isInteger(n) || !Number.isInteger(d) || d <= 0) {
      setFeedback({
        kind: 'error',
        text: isWholeResult
          ? 'Vul het gehele getal in.'
          : 'Vul gehele getallen in (noemer groter dan 0).',
      });
      return;
    }

    if (n === simplified.num && d === simplified.den) {
      setPhase(donePhase);
      onSolved?.();
      setFeedback({
        kind: 'ok',
        text: isWholeResult
          ? `Geweldig! ${rawResultNum}/${rawResultDen} = ${rawResultNum} : ${rawResultDen} = ${simplified.num}${
              prob.wholeUnit ? ` ${prob.wholeUnit}` : ''
            }.`
          : `Geweldig! Door boven en onder te delen door ${simplified.divisor} wordt ${rawResultNum}/${rawResultDen} precies ${simplified.num}/${simplified.den}.`,
      });
      return;
    }

    // Gedeeltelijk vereenvoudigd?
    if (n * rawResultDen === rawResultNum * d && d < rawResultDen) {
      setFeedback({
        kind: 'hint',
        text: `Goede richting! ${n}/${d} heeft dezelfde waarde, maar je kunt nog verder vereenvoudigen tot het echt niet kleiner kan.`,
      });
      return;
    }

    setFeedback({
      kind: 'error',
      text: isWholeResult
        ? `Nog niet helemaal. Reken uit hoeveel keer ${rawResultDen} in ${rawResultNum} past (${rawResultNum} : ${rawResultDen}).`
        : `Nog niet helemaal. Zorg dat je zowel de teller (${rawResultNum}) als de noemer (${rawResultDen}) door hetzelfde getal deelt.`,
    });
  };

  const checklist =
    kind === 'add-sub'
      ? [
          { id: 1, label: 'Gelijknamig maken (noemer)' },
          { id: 2, label: 'Tellers mee-vermenigvuldigen' },
          { id: 3, label: prob.op === '+' ? 'Tellers optellen' : 'Tellers aftrekken' },
          { id: 4, label: 'Controleren op vereenvoudigen' },
        ]
      : kind === 'multiply'
      ? [
          { id: 1, label: 'Tellers × tellers' },
          { id: 2, label: 'Noemers × noemers' },
          { id: 3, label: 'Controleren op vereenvoudigen' },
        ]
      : [
          { id: 1, label: 'Achterste breuk omdraaien' },
          { id: 2, label: '“:” veranderen in “×”' },
          { id: 3, label: 'Tellers × tellers' },
          { id: 4, label: 'Noemers × noemers' },
          { id: 5, label: 'Controleren op vereenvoudigen' },
        ];

  const opSymbol = prob.op === '-' ? '−' : prob.op;
  const isWholeResult = simplified.den === 1;

  const mainStage = (
    <div className="space-y-5">
      {!embedded ? (
        /* Somkiezer */
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EEF3F1]">
          <div>
            <h2 className="font-display text-lg font-bold text-[#142221]">
              Los de breukensom stap voor stap zelf op
            </h2>
            <p className="text-sm text-[#4B5E5C] mt-0.5">{prob.label}</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {problems.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => resetForProblem(idx)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                  probIdx === idx
                    ? 'bg-[#E6F4F3] border-[#0E7C7B] text-[#0A6362]'
                    : 'bg-white border-[#D9E2DF] text-[#4B5E5C] hover:text-[#142221]'
                }`}
              >
                Som {idx + 1}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B5E5C]">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {checklist.map((item, idx) => {
              const done = phase > item.id;
              const current = phase === item.id;
              return (
                <span
                  key={item.id}
                  className={`inline-flex items-center gap-1 ${
                    done
                      ? 'text-[#3E6F18] font-medium'
                      : current
                      ? 'text-[#0A6362] font-semibold'
                      : 'text-[#526664]'
                  }`}
                >
                  {idx > 0 && <span aria-hidden="true" className="text-[#C6D4D0] mr-1">→</span>}
                  {done && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                  <span>{item.label}</span>
                </span>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => resetForProblem(probIdx)}
            className="text-xs font-medium text-[#4B5E5C] hover:text-[#0E7C7B] underline underline-offset-4 cursor-pointer shrink-0"
          >
            Opnieuw beginnen
          </button>
        </div>
      )}

      {/* Live opbouwende breukenregel */}
      <div className="bg-[#F6F8F7] rounded-xl border border-[#D9E2DF] p-5 sm:p-6 flex flex-wrap items-center justify-center gap-2.5 text-xl math-num">
          <Fraction numerator={prob.n1} denominator={prob.d1} size="lg" />
          <span className="font-bold">{opSymbol}</span>
          <Fraction numerator={prob.n2} denominator={prob.d2} size="lg" />
          <span className="font-bold">=</span>

          {/* Add/Sub tussenstappen */}
          {kind === 'add-sub' && phase === 1 && (
            <>
              <Fraction numerator="?" denominator="?" size="lg" accent="teal" />
              <span className="font-bold">{opSymbol}</span>
              <Fraction numerator="?" denominator="?" size="lg" accent="teal" />
            </>
          )}
          {kind === 'add-sub' && phase === 2 && (
            <>
              <Fraction numerator="?" denominator={chosenCommonDen} size="lg" highlightNum accent="teal" />
              <span className="font-bold">{opSymbol}</span>
              <Fraction numerator="?" denominator={chosenCommonDen} size="lg" highlightNum accent="teal" />
            </>
          )}
          {kind === 'add-sub' && phase >= 3 && (
            <>
              <Fraction numerator={scaled1Expected} denominator={chosenCommonDen} size="lg" />
              <span className="font-bold">{opSymbol}</span>
              <Fraction numerator={scaled2Expected} denominator={chosenCommonDen} size="lg" />
              {phase >= 4 && (
                <>
                  <span className="font-bold">=</span>
                  <Fraction
                    numerator={rawResultNum}
                    denominator={chosenCommonDen}
                    size="lg"
                    accent={phase === donePhase && !simplified.canSimplify ? 'green' : 'teal'}
                  />
                </>
              )}
            </>
          )}

          {/* Multiply tussenstappen */}
          {kind === 'multiply' && phase === 1 && (
            <Fraction numerator="?" denominator="..." size="lg" highlightNum accent="teal" />
          )}
          {kind === 'multiply' && phase === 2 && (
            <Fraction numerator={rawResultNum} denominator="?" size="lg" highlightDen accent="teal" />
          )}
          {kind === 'multiply' && phase >= 3 && (
            <Fraction
              numerator={rawResultNum}
              denominator={rawResultDen}
              size="lg"
              accent={phase === donePhase && !simplified.canSimplify ? 'green' : 'teal'}
            />
          )}

          {/* Divide tussenstappen */}
          {kind === 'divide' && phase === 1 && (
            <span className="text-sm font-sans font-medium text-[#0A6362]">
              (draai eerst de achterste breuk om)
            </span>
          )}
          {kind === 'divide' && phase === 2 && (
            <>
              <Fraction numerator={prob.n1} denominator={prob.d1} size="lg" />
              <span className="px-2 py-0.5 rounded bg-[#E6F4F3] text-[#0A6362] font-bold">?</span>
              <Fraction numerator={prob.d2} denominator={prob.n2} size="lg" accent="teal" />
            </>
          )}
          {kind === 'divide' && phase >= 3 && (
            <>
              <Fraction numerator={prob.n1} denominator={prob.d1} size="lg" />
              <span className="font-bold text-[#0E7C7B]">×</span>
              <Fraction numerator={prob.d2} denominator={prob.n2} size="lg" />
              <span className="font-bold">=</span>
              {phase === 3 && (
                <Fraction numerator="?" denominator="..." size="lg" highlightNum accent="teal" />
              )}
              {phase === 4 && (
                <Fraction numerator={rawResultNum} denominator="?" size="lg" highlightDen accent="teal" />
              )}
              {phase >= 5 && (
                <Fraction
                  numerator={rawResultNum}
                  denominator={rawResultDen}
                  size="lg"
                  accent={phase === donePhase && !simplified.canSimplify ? 'green' : 'teal'}
                />
              )}
            </>
          )}

          {/* Vereenvoudigd eindresultaat */}
          {phase === donePhase && simplified.canSimplify && (
            <>
              <span className="font-bold">=</span>
              <Fraction
                numerator={simplified.num}
                denominator={simplified.den}
                size="lg"
                accent="green"
              />
            </>
          )}
        </div>

        {/* === ACTIEPANEEL PER SOORT & STAP === */}

        {/* KAART 4: STAP 1 (gemeenschappelijke noemer) */}
        {kind === 'add-sub' && phase === 1 && (
          <form
            onSubmit={handleCheckCommonDen}
            className="rounded-xl bg-[#E6F4F3]/60 border border-[#0E7C7B] p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="fb-common-den" className="text-sm font-semibold text-[#0A6362]">
                Stap 1 — Maak de noemers ({prob.d1} en {prob.d2}) gelijknamig. Wat wordt de nieuwe noemer?
              </label>
              <button
                type="button"
                onClick={() => setShowHint((p) => !p)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0E7C7B] hover:underline cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Hint</span>
              </button>
            </div>
            {showHint && (
              <p className="text-xs text-[#4B5E5C] bg-white rounded-lg border border-[#D9E2DF] px-3 py-2 math-num">
                Vermenigvuldig de noemers met elkaar: {prob.d1} × {prob.d2} = ?
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <input
                id="fb-common-den"
                type="number"
                min={1}
                value={commonDenInput}
                onChange={(e) => setCommonDenInput(e.target.value)}
                placeholder="Nieuwe noemer"
                className="w-40 px-3 py-2 text-base math-num bg-white border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0E7C7B] hover:bg-[#0A6362] rounded-lg cursor-pointer"
              >
                Controleer
              </button>
            </div>
          </form>
        )}

        {/* KAART 4: STAP 2 (beide nieuwe tellers) */}
        {kind === 'add-sub' && phase === 2 && (
          <form
            onSubmit={handleCheckScaledNums}
            className="rounded-xl bg-[#E6F4F3]/60 border border-[#0E7C7B] p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[#0A6362]">
                Stap 2 — Vul nu beide nieuwe tellers in (bij noemer {chosenCommonDen}):
              </p>
              <button
                type="button"
                onClick={() => setShowHint((p) => !p)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0E7C7B] hover:underline cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Hint</span>
              </button>
            </div>
            {showHint && (
              <p className="text-xs text-[#4B5E5C] bg-white rounded-lg border border-[#D9E2DF] px-3 py-2 math-num">
                Eerste teller: {prob.n1} × {chosenCommonDen / prob.d1}. Tweede teller: {prob.n2} ×{' '}
                {chosenCommonDen / prob.d2}.
              </p>
            )}
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="flex flex-col items-center w-20">
                  <input
                    aria-label="Eerste nieuwe teller"
                    type="number"
                    value={scaled1Input}
                    onChange={(e) => setScaled1Input(e.target.value)}
                    placeholder="?"
                    className="w-full text-center px-2 py-1.5 math-num bg-white border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
                  />
                  <div className="w-full h-[2px] bg-[#142221] my-1" aria-hidden="true" />
                  <span className="math-num text-sm font-semibold text-[#4B5E5C]">
                    {chosenCommonDen}
                  </span>
                </div>
                <span className="math-num text-lg font-bold">{opSymbol}</span>
                <div className="flex flex-col items-center w-20">
                  <input
                    aria-label="Tweede nieuwe teller"
                    type="number"
                    value={scaled2Input}
                    onChange={(e) => setScaled2Input(e.target.value)}
                    placeholder="?"
                    className="w-full text-center px-2 py-1.5 math-num bg-white border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
                  />
                  <div className="w-full h-[2px] bg-[#142221] my-1" aria-hidden="true" />
                  <span className="math-num text-sm font-semibold text-[#4B5E5C]">
                    {chosenCommonDen}
                  </span>
                </div>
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

        {/* KAART 4: STAP 3 (tellers optellen/aftrekken + noemer blijft gelijk) */}
        {kind === 'add-sub' && phase === 3 && (
          <form
            onSubmit={handleCheckAddSubResult}
            className="rounded-xl bg-[#E6F4F3]/60 border border-[#0E7C7B] p-5 space-y-4"
          >
            <p className="text-sm font-semibold text-[#0A6362]">
              Stap 3 — Reken uit: {scaled1Expected}/{chosenCommonDen} {opSymbol} {scaled2Expected}/
              {chosenCommonDen} =
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex flex-col items-center w-24">
                <input
                  aria-label="Uitkomst teller"
                  type="number"
                  value={resNumInput}
                  onChange={(e) => setResNumInput(e.target.value)}
                  placeholder="Teller"
                  className="w-full text-center px-2 py-1.5 math-num bg-white border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
                />
                <div className="w-full h-[2px] bg-[#142221] my-1" aria-hidden="true" />
                <input
                  aria-label="Uitkomst noemer"
                  type="number"
                  value={resDenInput}
                  onChange={(e) => setResDenInput(e.target.value)}
                  placeholder="Noemer"
                  className="w-full text-center px-2 py-1.5 math-num bg-white border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
                />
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

        {/* KAART 6: STAP 1 (achterste breuk omdraaien) */}
        {kind === 'divide' && phase === 1 && (
          <div className="rounded-xl bg-[#E6F4F3]/60 border border-[#0E7C7B] p-5 space-y-3">
            <p className="text-sm font-semibold text-[#0A6362] flex items-center gap-1.5">
              <ArrowUpDown className="w-4 h-4" aria-hidden="true" />
              <span>Stap 1 — Welke breuk draai je om, en hoe ziet de som er dan uit?</span>
            </p>
            <div className="grid sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => handlePickFlip('wrongFirst')}
                className="p-3.5 rounded-xl bg-white border border-[#0E7C7B]/40 hover:border-[#0E7C7B] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Fraction numerator={prob.d1} denominator={prob.n1} size="sm" />
                <span className="math-num text-xs text-[#4B5E5C]">en</span>
                <Fraction numerator={prob.n2} denominator={prob.d2} size="sm" />
              </button>
              <button
                type="button"
                onClick={() => handlePickFlip('correct')}
                className="p-3.5 rounded-xl bg-white border border-[#0E7C7B]/40 hover:border-[#0E7C7B] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Fraction numerator={prob.n1} denominator={prob.d1} size="sm" />
                <span className="math-num text-xs text-[#4B5E5C]">en</span>
                <Fraction numerator={prob.d2} denominator={prob.n2} size="sm" />
              </button>
              <button
                type="button"
                onClick={() => handlePickFlip('same')}
                className="p-3.5 rounded-xl bg-white border border-[#0E7C7B]/40 hover:border-[#0E7C7B] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Fraction numerator={prob.n1} denominator={prob.d1} size="sm" />
                <span className="math-num text-xs text-[#4B5E5C]">en</span>
                <Fraction numerator={prob.n2} denominator={prob.d2} size="sm" />
              </button>
            </div>
          </div>
        )}

        {/* KAART 6: STAP 2 (: wordt ×) */}
        {kind === 'divide' && phase === 2 && (
          <div className="rounded-xl bg-[#E6F4F3]/60 border border-[#0E7C7B] p-5 space-y-3">
            <p className="text-sm font-semibold text-[#0A6362]">
              Stap 2 — Wat gebeurt er nu met het deeldoorteken (:)?
            </p>
            <div className="grid sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handlePickOperatorSwap(true)}
                className="p-3.5 rounded-xl bg-white border border-[#0E7C7B]/40 hover:border-[#0E7C7B] text-sm font-semibold text-[#142221] cursor-pointer"
              >
                “:” wordt een keerteken (“×”)
              </button>
              <button
                type="button"
                onClick={() => handlePickOperatorSwap(false)}
                className="p-3.5 rounded-xl bg-white border border-[#0E7C7B]/40 hover:border-[#0E7C7B] text-sm font-semibold text-[#142221] cursor-pointer"
              >
                “:” blijft een deeldoorteken (“:”)
              </button>
            </div>
          </div>
        )}

        {/* KAART 5 (Stap 1) & KAART 6 (Stap 3): Tellers × tellers */}
        {((kind === 'multiply' && phase === 1) || (kind === 'divide' && phase === 3)) && (
          <form
            onSubmit={handleCheckMulNum}
            className="rounded-xl bg-[#E6F4F3]/60 border border-[#0E7C7B] p-5 space-y-3"
          >
            <label htmlFor="fb-mul-num" className="block text-sm font-semibold text-[#0A6362]">
              Stap {phase} — Vermenigvuldig de tellers (bovenste getallen):{' '}
              <span className="math-num">
                {prob.n1} × {kind === 'multiply' ? prob.n2 : prob.d2} = ?
              </span>
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <input
                id="fb-mul-num"
                type="number"
                value={resNumInput}
                onChange={(e) => setResNumInput(e.target.value)}
                placeholder="Nieuwe teller"
                className="w-40 px-3 py-2 text-base math-num bg-white border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0E7C7B] hover:bg-[#0A6362] rounded-lg cursor-pointer"
              >
                Controleer
              </button>
            </div>
          </form>
        )}

        {/* KAART 5 (Stap 2) & KAART 6 (Stap 4): Noemers × noemers */}
        {((kind === 'multiply' && phase === 2) || (kind === 'divide' && phase === 4)) && (
          <form
            onSubmit={handleCheckMulDen}
            className="rounded-xl bg-[#E6F4F3]/60 border border-[#0E7C7B] p-5 space-y-3"
          >
            <label htmlFor="fb-mul-den" className="block text-sm font-semibold text-[#0A6362]">
              Stap {phase} — Vermenigvuldig nu de noemers (onderste getallen):{' '}
              <span className="math-num">
                {prob.d1} × {kind === 'multiply' ? prob.d2 : prob.n2} = ?
              </span>
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <input
                id="fb-mul-den"
                type="number"
                value={resDenInput}
                onChange={(e) => setResDenInput(e.target.value)}
                placeholder="Nieuwe noemer"
                className="w-40 px-3 py-2 text-base math-num bg-white border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0E7C7B] hover:bg-[#0A6362] rounded-lg cursor-pointer"
              >
                Controleer
              </button>
            </div>
          </form>
        )}

        {/* LAATSTE STAP (alle 3 kaarten): Vereenvoudigen */}
        {phase === simplifyPhase && simpDecision === 'none' && (
          <div className="rounded-xl bg-[#E6F4F3]/60 border border-[#0E7C7B] p-5 space-y-3">
            <p className="text-sm font-semibold text-[#0A6362]">
              Stap {simplifyPhase} — Kan de breuk{' '}
              <span className="math-num font-bold">
                {rawResultNum}/{rawResultDen}
              </span>{' '}
              nog worden vereenvoudigd?
            </p>
            <div className="grid sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleSimpDecision(true)}
                className="p-3.5 rounded-xl bg-white border border-[#0E7C7B]/40 hover:border-[#0E7C7B] text-sm font-semibold text-[#142221] cursor-pointer"
              >
                Ja, ik kan nog vereenvoudigen
              </button>
              <button
                type="button"
                onClick={() => handleSimpDecision(false)}
                className="p-3.5 rounded-xl bg-white border border-[#0E7C7B]/40 hover:border-[#0E7C7B] text-sm font-semibold text-[#142221] cursor-pointer"
              >
                Nee, hij is al zo klein mogelijk
              </button>
            </div>
          </div>
        )}

        {phase === simplifyPhase && simpDecision === 'yes' && (
          <form
            onSubmit={handleCheckSimplified}
            className="rounded-xl bg-[#E6F4F3]/60 border border-[#0E7C7B] p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[#0A6362]">
                Vereenvoudig <span className="math-num">{rawResultNum}/{rawResultDen}</span> zo ver mogelijk:
              </p>
              <button
                type="button"
                onClick={() => setShowHint((p) => !p)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0E7C7B] hover:underline cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Hint</span>
              </button>
            </div>
            {showHint && (
              <p className="text-xs text-[#4B5E5C] bg-white rounded-lg border border-[#D9E2DF] px-3 py-2 math-num">
                Je kunt zowel {rawResultNum} als {rawResultDen} delen door {simplified.divisor}.
              </p>
            )}
            <div className="flex flex-wrap items-center gap-4">
              {isWholeResult ? (
                <div className="flex items-center gap-2">
                  <input
                    aria-label="Vereenvoudigd geheel getal"
                    type="number"
                    value={simpNumInput}
                    onChange={(e) => setSimpNumInput(e.target.value)}
                    placeholder="Geheel getal"
                    className="w-36 px-3 py-2 text-base math-num bg-white border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
                  />
                  {prob.wholeUnit && (
                    <span className="text-sm font-medium text-[#4B5E5C]">{prob.wholeUnit}</span>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center w-24">
                  <input
                    aria-label="Vereenvoudigde teller"
                    type="number"
                    value={simpNumInput}
                    onChange={(e) => setSimpNumInput(e.target.value)}
                    placeholder="Teller"
                    className="w-full text-center px-2 py-1.5 math-num bg-white border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
                  />
                  <div className="w-full h-[2px] bg-[#142221] my-1" aria-hidden="true" />
                  <input
                    aria-label="Vereenvoudigde noemer"
                    type="number"
                    min={1}
                    value={simpDenInput}
                    onChange={(e) => setSimpDenInput(e.target.value)}
                    placeholder="Noemer"
                    className="w-full text-center px-2 py-1.5 math-num bg-white border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
                  />
                </div>
              )}
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0E7C7B] hover:bg-[#0A6362] rounded-lg cursor-pointer"
              >
                Controleer
              </button>
            </div>
          </form>
        )}

        {/* AFGEROND */}
        {phase === donePhase && (
          <div className="rounded-xl bg-[#EEF7E6] border border-[#CFE4BC] p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-[#3E6F18]">Helemaal goed opgelost!</p>
              <p className="text-sm text-[#142221] mt-0.5">
                Eindantwoord:{' '}
                <strong className="math-num">
                  {isWholeResult
                    ? `${simplified.num}${prob.wholeUnit ? ` ${prob.wholeUnit}` : ''}`
                    : `${simplified.num}/${simplified.den}`}
                </strong>
                {!isWholeResult && simplified.num > simplified.den && (
                  <span className="text-xs text-[#4B5E5C] ml-1.5">
                    (dat is ook {Math.floor(simplified.num / simplified.den)}{' '}
                    {simplified.num % simplified.den}/{simplified.den})
                  </span>
                )}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => resetForProblem(probIdx)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-[#CFE4BC] bg-white text-[#142221] hover:border-[#0E7C7B] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Opnieuw</span>
              </button>
              {!embedded && probIdx < problems.length - 1 && (
                <button
                  type="button"
                  onClick={() => resetForProblem(probIdx + 1)}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0E7C7B] hover:bg-[#0A6362] rounded-lg cursor-pointer"
                >
                  Volgende som
                </button>
              )}
            </div>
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

  if (embedded) {
    return mainStage;
  }

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      <section className="lg:col-span-8 bg-white rounded-xl border border-[#D9E2DF] p-6 sm:p-8">
        {mainStage}
      </section>

      {/* Rechterkolom: stappen-voortgang + vuistregel */}
      <aside className="lg:col-span-4 space-y-5">
        <div className="bg-white rounded-xl border border-[#D9E2DF] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-[#142221]">Voortgang van deze som</h3>
            <button
              type="button"
              onClick={() => resetForProblem(probIdx)}
              className="text-xs font-medium text-[#4B5E5C] hover:text-[#0E7C7B] cursor-pointer"
            >
              Reset
            </button>
          </div>
          <ol className="space-y-2 text-sm">
            {checklist.map((item) => {
              const done = phase > item.id;
              const current = phase === item.id;
              return (
                <li
                  key={item.id}
                  className={`flex items-center gap-2.5 p-2.5 rounded-lg border ${
                    done
                      ? 'bg-[#EEF7E6]/70 border-[#CFE4BC] text-[#142221]'
                      : current
                      ? 'bg-[#E6F4F3] border-[#0E7C7B] text-[#0A6362] font-semibold'
                      : 'bg-[#F6F8F7] border-[#EEF3F1] text-[#526664]'
                  }`}
                >
                  {done ? (
                    <CheckCircle2 className="w-4 h-4 text-[#3E6F18] shrink-0" aria-hidden="true" />
                  ) : (
                    <span className="math-num text-xs font-semibold w-4 text-center shrink-0">
                      {item.id}.
                    </span>
                  )}
                  <span>{item.label}</span>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="bg-[#EEF7E6] rounded-xl border border-[#CFE4BC] p-4">
          <p className="text-xs font-semibold text-[#3E6F18] mb-1">Vuistregel van de kaart</p>
          <p className="text-sm text-[#142221] leading-relaxed">{coreRule}</p>
        </div>
      </aside>
    </div>
  );
}
