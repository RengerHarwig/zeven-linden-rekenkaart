import { useState } from 'react';
import { CheckCircle2, HelpCircle, RotateCcw } from 'lucide-react';
import { formatNL, parseAnswerNL } from '../utils/math';

export interface RatioBuilderProblem {
  id: string;
  label: string;
  story: string;
  rowHeaders: [string, string]; // [bovenrij, onderrij]
  topUnit: string;
  bottomUnit: string;
  /** In welke rij staan de twee bekende getallen (en komt dus de 1 in het midden)? */
  knownRow: 'top' | 'bottom';
  startTop: number;
  startBottom: number;
  targetKnown: number; // het doelgetal in knownRow
  expectedTableAnswer: number; // het gevraagde getal in de andere rij
  tableAnswerUnit: string;
  tableTolerance?: number;
  /** Optionele voorstap (bijv. minuten naar seconden bij Kaart 8) */
  prepStep?: {
    prompt: string;
    choices: string[];
    correctChoice: string;
    explanation: string;
  };
  /** Optionele extra eindstap (bijv. × kiloprijs bij Kaart 2 of : 1000 bij Kaart 8) */
  finalStep?: {
    title: string;
    prompt: string;
    hint: string;
    expected: number;
    unit: string;
    prefix?: string;
    tolerance?: number;
    explanation: string;
  };
}

interface InteractiveRatioBuilderProps {
  problems: RatioBuilderProblem[];
  coreRule: string;
  embedded?: boolean;
  onSolved?: () => void;
}

type CellSlot = 'topLeft' | 'bottomLeft' | 'topRight' | 'bottomRight';

export function InteractiveRatioBuilder({
  problems,
  coreRule,
  embedded = false,
  onSolved,
}: InteractiveRatioBuilderProps) {
  const [probIdx, setProbIdx] = useState(0);
  const prob = problems[probIdx];

  const hasPrep = Boolean(prob.prepStep);
  const hasFinal = Boolean(prob.finalStep);

  // Fase: 0 = prepStep (optioneel), 1 = gegevens plaatsen, 2 = 1 plaatsen, 3 = bogen, 4 = tabel antwoord, 5 = extra eindstap, 6 = klaar
  const [phase, setPhase] = useState<number>(hasPrep ? 0 : 1);

  // Stap 1: welke van de 3 gegevens zijn al geplaatst?
  const [placedSlots, setPlacedSlots] = useState<Partial<Record<CellSlot, string>>>({});
  const [itemIndex, setItemIndex] = useState(0);

  // Stap 3: deelstappen bogen ('div' | 'mul' | 'mirror')
  const [arrowSubStep, setArrowSubStep] = useState<'div' | 'mul' | 'mirror'>('div');

  // Stap 4 & 5: invoervelden + hint
  const [tableInput, setTableInput] = useState('');
  const [showTableHint, setShowTableHint] = useState(false);
  const [finalInput, setFinalInput] = useState('');
  const [showFinalHint, setShowFinalHint] = useState(false);

  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'hint' | 'error'; text: string } | null>(
    null
  );

  const resetForProblem = (nextIdx: number) => {
    const nextProb = problems[nextIdx];
    setProbIdx(nextIdx);
    setPhase(nextProb.prepStep ? 0 : 1);
    setPlacedSlots({});
    setItemIndex(0);
    setArrowSubStep('div');
    setTableInput('');
    setShowTableHint(false);
    setFinalInput('');
    setShowFinalHint(false);
    setFeedback(null);
  };

  // De 3 items die in Stap 1 geplaatst moeten worden
  const startKnownVal = prob.knownRow === 'top' ? prob.startTop : prob.startBottom;
  const startOtherVal = prob.knownRow === 'top' ? prob.startBottom : prob.startTop;
  const knownUnit = prob.knownRow === 'top' ? prob.topUnit : prob.bottomUnit;
  const otherUnit = prob.knownRow === 'top' ? prob.bottomUnit : prob.topUnit;
  const knownRowName = prob.knownRow === 'top' ? prob.rowHeaders[0] : prob.rowHeaders[1];
  const otherRowName = prob.knownRow === 'top' ? prob.rowHeaders[1] : prob.rowHeaders[0];

  const startsAtOne = startKnownVal === 1;
  const endsAtOne = prob.targetKnown === 1;
  const isDirectTwoCol = startsAtOne || endsAtOne;

  const itemsToPlace: { label: string; expectedSlot: CellSlot; unitName: string }[] = [
    {
      label: `${formatNL(prob.startTop)} ${prob.topUnit}`,
      expectedSlot: 'topLeft',
      unitName: prob.rowHeaders[0],
    },
    {
      label: `${formatNL(prob.startBottom)} ${prob.bottomUnit}`,
      expectedSlot: 'bottomLeft',
      unitName: prob.rowHeaders[1],
    },
    {
      label: `${formatNL(prob.targetKnown)} ${knownUnit}`,
      expectedSlot: prob.knownRow === 'top' ? 'topRight' : 'bottomRight',
      unitName: knownRowName,
    },
  ];

  const currentItem = itemsToPlace[itemIndex];

  // Bogen opties genereren (deterministisch, geen willekeurige sprongen bij re-render)
  const divLabel = `: ${formatNL(startKnownVal)}`;
  const mulLabel = `× ${formatNL(prob.targetKnown)}`;
  const wrongDiffDiv = `− ${formatNL(Math.max(1, startKnownVal - 1))}`;
  const wrongDiffMul = `+ ${formatNL(Math.max(1, prob.targetKnown - 1))}`;

  const divChoices = [
    { label: divLabel, correct: true, reason: '' },
    {
      label: `× ${formatNL(startKnownVal)}`,
      correct: false,
      reason: `Om van ${formatNL(startKnownVal)} naar 1 te komen moet je delen (:), niet vermenigvuldigen (×).`,
    },
    {
      label: wrongDiffDiv,
      correct: false,
      reason: 'In een verhoudingstabel mag je nooit optellen of aftrekken — alleen delen (:) en vermenigvuldigen (×)!',
    },
    {
      label: `: ${formatNL(prob.targetKnown)}`,
      correct: false,
      reason: `Je begint bij ${formatNL(startKnownVal)}, dus deel door ${formatNL(startKnownVal)} om op 1 te komen.`,
    },
  ];

  const mulChoices = [
    {
      label: `: ${formatNL(prob.targetKnown)}`,
      correct: false,
      reason: `Om van 1 naar ${formatNL(prob.targetKnown)} te komen moet je vermenigvuldigen (×), niet delen (:).`,
    },
    { label: mulLabel, correct: true, reason: '' },
    {
      label: wrongDiffMul,
      correct: false,
      reason: 'In een verhoudingstabel mag je alleen delen (:) en vermenigvuldigen (×), nooit optellen!',
    },
    {
      label: `× ${formatNL(startKnownVal)}`,
      correct: false,
      reason: `Je wilt naar ${formatNL(prob.targetKnown)}, dus vermenigvuldig 1 met ${formatNL(prob.targetKnown)}.`,
    },
  ];

  const handlePrepChoice = (choice: string) => {
    if (!prob.prepStep) return;
    if (choice === prob.prepStep.correctChoice) {
      setPhase(1);
      setFeedback({ kind: 'ok', text: `Goed! ${prob.prepStep.explanation}` });
    } else {
      setFeedback({
        kind: 'error',
        text: 'Nog niet helemaal. Onthoud: 1 minuut is 60 seconden.',
      });
    }
  };

  const handlePlaceSlot = (slot: CellSlot) => {
    if (phase !== 1 || !currentItem) return;

    if (slot === currentItem.expectedSlot) {
      const nextPlaced = { ...placedSlots, [slot]: currentItem.label };
      setPlacedSlots(nextPlaced);
      if (itemIndex < itemsToPlace.length - 1) {
        setItemIndex(itemIndex + 1);
        setFeedback({
          kind: 'ok',
          text: `Goed geplaatst! Zet nu ook het volgende gegeven in de tabel.`,
        });
      } else if (isDirectTwoCol) {
        setPhase(3);
        setArrowSubStep(startsAtOne ? 'mul' : 'div');
        setFeedback({
          kind: 'ok',
          text: startsAtOne
            ? `Alle gegevens staan op de juiste plek! Omdat je al bij 1 ${knownUnit} begint, kies je direct de boog naar ${formatNL(
                prob.targetKnown
              )}.`
            : `Alle gegevens staan op de juiste plek! Omdat je direct naar 1 ${knownUnit} rekent, kies je meteen de boog naar 1.`,
        });
      } else {
        setPhase(2);
        setFeedback({
          kind: 'ok',
          text: 'Alle gegevens staan op de juiste plek! Kies nu waar de tussenstap 1 moet komen.',
        });
      }
    } else {
      const clickedTop = slot === 'topLeft' || slot === 'topRight';
      const expectedTop =
        currentItem.expectedSlot === 'topLeft' || currentItem.expectedSlot === 'topRight';
      if (clickedTop !== expectedTop) {
        setFeedback({
          kind: 'error',
          text: `Let op de eenheid: “${currentItem.label}” hoort in de rij ${currentItem.unitName}.`,
        });
      } else {
        setFeedback({
          kind: 'hint',
          text:
            itemIndex < 2
              ? `Zet de gegevens die bij elkaar horen eerst links onder elkaar in de eerste kolom.`
              : `Dit is de nieuwe waarde waar je naartoe wilt rekenen — zet die helemaal rechts in de tabel.`,
        });
      }
    }
  };

  const handlePlaceOne = (row: 'top' | 'bottom') => {
    if (phase !== 2) return;
    if (row === prob.knownRow) {
      setPhase(3);
      setArrowSubStep('div');
      setFeedback({
        kind: 'ok',
        text: `Precies! De 1 staat tussen ${formatNL(startKnownVal)} en ${formatNL(
          prob.targetKnown
        )}. Kies nu de eerste boog naar 1.`,
      });
    } else {
      setFeedback({
        kind: 'error',
        text: `Zet de 1 altijd precies tússen de twee bekende getallen (in de rij ${knownRowName}).`,
      });
    }
  };

  const handleDivChoice = (choice: (typeof divChoices)[number]) => {
    if (choice.correct) {
      if (endsAtOne) {
        setArrowSubStep('mirror');
        setFeedback({
          kind: 'ok',
          text: `Goed! ${formatNL(startKnownVal)} ${divLabel} = 1. Bevestig nu de vuistregel voor de andere rij.`,
        });
      } else {
        setArrowSubStep('mul');
        setFeedback({
          kind: 'ok',
          text: `Goed! ${formatNL(startKnownVal)} ${divLabel} = 1. Kies nu de tweede boog van 1 naar ${formatNL(
            prob.targetKnown
          )}.`,
        });
      }
    } else {
      setFeedback({ kind: 'error', text: choice.reason });
    }
  };

  const handleMulChoice = (choice: (typeof mulChoices)[number]) => {
    if (choice.correct) {
      setArrowSubStep('mirror');
      setFeedback({
        kind: 'ok',
        text: `Top! 1 ${mulLabel} = ${formatNL(prob.targetKnown)}. Bevestig nu de vuistregel voor de andere rij.`,
      });
    } else {
      setFeedback({ kind: 'error', text: choice.reason });
    }
  };

  const handleMirrorChoice = (same: boolean) => {
    if (same) {
      setPhase(4);
      setFeedback({
        kind: 'ok',
        text: `Helemaal goed! Wat je in de ene rij doet, doe je in de andere rij ook. Reken nu het gevraagde getal uit.`,
      });
    } else {
      setFeedback({
        kind: 'error',
        text: 'Pas op: bij een verhoudingstabel doe je in de andere rij altijd precies hetzelfde (niet het omgekeerde)!',
      });
    }
  };

  const handleCheckTableAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseAnswerNL(tableInput, prob.expectedTableAnswer);
    if (parsed === null) {
      setFeedback({ kind: 'error', text: 'Vul een geldig getal in (bijvoorbeeld 22,5).' });
      return;
    }

    const tol = prob.tableTolerance ?? Math.max(0.02, Math.abs(prob.expectedTableAnswer) * 0.002);
    if (Math.abs(parsed - prob.expectedTableAnswer) <= tol) {
      if (hasFinal) {
        setPhase(5);
        setFeedback({
          kind: 'ok',
          text: `Goed uitgerekend (${formatNL(prob.expectedTableAnswer)} ${
            prob.tableAnswerUnit
          })! Maak nu de laatste rekenstap af.`,
        });
      } else {
        setPhase(6);
        onSolved?.();
        const opSummary = startsAtOne ? mulLabel : endsAtOne ? divLabel : `${divLabel} ${mulLabel}`;
        setFeedback({
          kind: 'ok',
          text: `Geweldig! ${formatNL(startOtherVal)} ${opSummary} = ${formatNL(
            prob.expectedTableAnswer
          )} ${prob.tableAnswerUnit}.`,
        });
      }
      return;
    }

    // Didactische foutdiagnose: × en : omgedraaid?
    const swapped = (startOtherVal * startKnownVal) / prob.targetKnown;
    if (!isDirectTwoCol && Math.abs(parsed - swapped) <= Math.max(0.1, swapped * 0.02)) {
      setFeedback({
        kind: 'hint',
        text: `Het lijkt erop dat je × en : hebt omgedraaid. Volg de pijlen van links naar rechts: eerst ${divLabel}, daarna ${mulLabel}.`,
      });
      return;
    }

    const opHint = startsAtOne
      ? `doe ${mulLabel}`
      : endsAtOne
      ? `doe ${divLabel}`
      : `doe ${divLabel} en daarna ${mulLabel}`;
    setFeedback({
      kind: 'error',
      text: `Nog niet helemaal. Gebruik de bogen van links naar rechts: begin bij ${formatNL(
        startOtherVal
      )}, ${opHint}.`,
    });
  };

  const handleCheckFinalStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prob.finalStep) return;
    const parsed = parseAnswerNL(finalInput, prob.finalStep.expected);
    if (parsed === null) {
      setFeedback({ kind: 'error', text: 'Vul een geldig getal in.' });
      return;
    }

    const tol = prob.finalStep.tolerance ?? 0.02;
    if (Math.abs(parsed - prob.finalStep.expected) <= tol) {
      setPhase(6);
      onSolved?.();
      setFeedback({
        kind: 'ok',
        text: `Helemaal goed! ${prob.finalStep.explanation}`,
      });
    } else {
      setFeedback({
        kind: 'error',
        text: `Nog niet helemaal. Controleer je berekening en let op het afronden. Klik eventueel op de hint.`,
      });
    }
  };

  // Zichtbaarheid van bogen op basis van huidige fase
  const showKnownDiv = !startsAtOne && ((phase === 3 && arrowSubStep !== 'div') || phase >= 4);
  const showKnownMul = !endsAtOne && ((phase === 3 && arrowSubStep === 'mirror') || phase >= 4);
  const showBothRowsArrows = phase >= 4;

  const topDivArrow =
    prob.knownRow === 'top' ? (showKnownDiv ? divLabel : undefined) : showBothRowsArrows && !startsAtOne ? divLabel : undefined;
  const topMulArrow =
    prob.knownRow === 'top' ? (showKnownMul ? mulLabel : undefined) : showBothRowsArrows && !endsAtOne ? mulLabel : undefined;
  const botDivArrow =
    prob.knownRow === 'bottom' ? (showKnownDiv ? divLabel : undefined) : showBothRowsArrows && !startsAtOne ? divLabel : undefined;
  const botMulArrow =
    prob.knownRow === 'bottom' ? (showKnownMul ? mulLabel : undefined) : showBothRowsArrows && !endsAtOne ? mulLabel : undefined;

  const viaOneOtherVal = startOtherVal / startKnownVal;

  const renderArcBar = (left?: string, right?: string, pos: 'top' | 'bottom' = 'top') => {
    const singleLabel = startsAtOne ? right : endsAtOne ? left : undefined;
    if (isDirectTwoCol) {
      if (!singleLabel) return null;
    } else if (!left && !right) {
      return null;
    }
    const isTop = pos === 'top';
    const arc = (label?: string) => {
      if (!label) return <div />;
      return (
        <div className="flex flex-col items-center justify-center px-1">
          {isTop && <span className="math-num text-xs sm:text-sm font-semibold text-[#0E7C7B] mb-0.5">{label}</span>}
          <svg viewBox="0 0 120 24" className="w-full max-w-[120px] h-5 overflow-visible" aria-hidden="true">
            {isTop ? (
              <>
                <path d="M 10 20 Q 60 2 108 18" fill="none" stroke="#0E7C7B" strokeWidth="2.2" strokeLinecap="round" />
                <path d="M 101 11 L 109 18.5 L 99 20.5" fill="none" stroke="#0E7C7B" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </>
            ) : (
              <>
                <path d="M 10 4 Q 60 22 108 6" fill="none" stroke="#0E7C7B" strokeWidth="2.2" strokeLinecap="round" />
                <path d="M 101 13 L 109 5.5 L 99 3.5" fill="none" stroke="#0E7C7B" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </>
            )}
          </svg>
          {!isTop && <span className="math-num text-xs sm:text-sm font-semibold text-[#0E7C7B] mt-0.5">{label}</span>}
        </div>
      );
    };

    if (isDirectTwoCol) {
      return (
        <div className="grid grid-cols-[120px_1fr_1fr] items-center">
          <div />
          <div className="col-span-2 flex justify-center px-[18%]">{arc(singleLabel)}</div>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-[120px_1fr_1fr_1fr] items-center">
        <div />
        <div className="col-span-3 grid grid-cols-2 px-[14%]">
          {arc(left)}
          {arc(right)}
        </div>
      </div>
    );
  };

  const renderSelectableCell = (slot: CellSlot, emptyHint: string) => {
    const filled = placedSlots[slot];
    const isAnswerSlot =
      (prob.knownRow === 'top' && slot === 'bottomRight') ||
      (prob.knownRow === 'bottom' && slot === 'topRight');

    if (filled) {
      return <span className="font-semibold text-[#142221]">{filled}</span>;
    }

    if (phase === 1) {
      return (
        <button
          type="button"
          onClick={() => handlePlaceSlot(slot)}
          className="w-full py-2 px-2 rounded-md border border-dashed border-[#0E7C7B]/60 bg-[#E6F4F3]/40 hover:bg-[#E6F4F3] text-xs font-sans font-semibold text-[#0A6362] transition-colors cursor-pointer"
        >
          {emptyHint}
        </button>
      );
    }

    if (isAnswerSlot) {
      if (phase >= 5) {
        return (
          <span className="font-bold text-[#3E6F18]">
            {formatNL(prob.expectedTableAnswer)} {prob.tableAnswerUnit}
          </span>
        );
      }
      return <span className="font-bold text-[#0E7C7B]">?</span>;
    }

    return <span className="text-[#94A3B8]">—</span>;
  };

  const renderMiddleCell = (row: 'top' | 'bottom') => {
    if (phase < 2) return <span className="text-[#CBD5E1]">—</span>;

    if (phase === 2) {
      return (
        <button
          type="button"
          onClick={() => handlePlaceOne(row)}
          className="w-full py-2 px-2 rounded-md border border-dashed border-[#0E7C7B] bg-[#E6F4F3]/50 hover:bg-[#E6F4F3] text-xs font-sans font-semibold text-[#0A6362] transition-colors cursor-pointer"
        >
          Zet hier 1
        </button>
      );
    }

    if (row === prob.knownRow) {
      return (
        <span className="font-bold text-[#0A6362]">
          1 {knownUnit}
        </span>
      );
    }

    if (phase >= 5) {
      return (
        <span className="text-xs text-[#4B5E5C]">
          {formatNL(viaOneOtherVal, 3)} {otherUnit}
        </span>
      );
    }

    return <span className="text-[#94A3B8]">...</span>;
  };

  const checklist = [
    ...(hasPrep ? [{ id: 0, label: 'Eenheid omrekenen' }] : []),
    { id: 1, label: 'Gegevens in de tabel zetten' },
    ...(!isDirectTwoCol ? [{ id: 2, label: 'Tussenstap 1 op de juiste plek' }] : []),
    { id: 3, label: isDirectTwoCol ? 'Boog & vuistregel' : 'Bogen (: en ×) & vuistregel' },
    { id: 4, label: 'Tabel uitrekenen' },
    ...(hasFinal ? [{ id: 5, label: prob.finalStep!.title }] : []),
  ];

  const colWidthClass = isDirectTwoCol ? 'w-1/2' : 'w-1/3';

  const mainStage = (
    <div className="space-y-5">
      {!embedded ? (
        <>
          {/* Somkiezer */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EEF3F1]">
            <div>
              <h2 className="font-display text-lg font-bold text-[#142221]">
                Vul de verhoudingstabel zelf in
              </h2>
              <p className="text-sm text-[#4B5E5C] mt-0.5">
                Doorloop dezelfde stappen als op de rekenkaart: gegevens → via 1 → bogen → antwoord.
              </p>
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

          {/* Opdrachttekst */}
          <div className="bg-[#F6F8F7] rounded-xl border border-[#D9E2DF] p-4 sm:p-5">
            <p className="text-xs font-semibold text-[#0E7C7B] mb-1">{prob.label}</p>
            <p className="text-sm sm:text-base text-[#142221] leading-relaxed font-medium">
              {prob.story}
            </p>
          </div>
        </>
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

      {/* De interactieve verhoudingstabel */}
      <div className="w-full overflow-x-auto py-1">
        <div className={isDirectTwoCol ? 'min-w-[360px]' : 'min-w-[460px]'}>
          {renderArcBar(topDivArrow, topMulArrow, 'top')}

          <table className="w-full border-collapse border border-[#142221]/25 text-sm sm:text-base my-1">
            <caption className="sr-only">Interactieve verhoudingstabel om zelf in te vullen</caption>
            <tbody>
              <tr className="border-b border-[#142221]/20">
                <th
                  scope="row"
                  className="w-[120px] px-3 py-3.5 text-left text-xs sm:text-sm font-semibold text-[#4B5E5C] bg-[#F6F8F7] border-r border-[#142221]/20"
                >
                  {prob.rowHeaders[0]}
                </th>
                <td className={`${colWidthClass} px-2.5 py-3 text-center math-num border-r border-[#142221]/15 bg-white`}>
                  {renderSelectableCell('topLeft', 'Hier plaatsen')}
                </td>
                {!isDirectTwoCol && (
                  <td
                    className={`w-1/3 px-2.5 py-3 text-center math-num border-r border-[#142221]/15 ${
                      phase >= 3 && prob.knownRow === 'top' ? 'bg-[#E6F4F3]' : 'bg-white'
                    }`}
                  >
                    {renderMiddleCell('top')}
                  </td>
                )}
                <td
                  className={`${colWidthClass} px-2.5 py-3 text-center math-num ${
                    phase >= 5 && prob.knownRow === 'bottom' ? 'bg-[#EEF7E6]' : 'bg-white'
                  }`}
                >
                  {renderSelectableCell('topRight', 'Hier plaatsen')}
                </td>
              </tr>
              <tr>
                <th
                  scope="row"
                  className="w-[120px] px-3 py-3.5 text-left text-xs sm:text-sm font-semibold text-[#4B5E5C] bg-[#F6F8F7] border-r border-[#142221]/20"
                >
                  {prob.rowHeaders[1]}
                </th>
                <td className={`${colWidthClass} px-2.5 py-3 text-center math-num border-r border-[#142221]/15 bg-white`}>
                  {renderSelectableCell('bottomLeft', 'Hier plaatsen')}
                </td>
                {!isDirectTwoCol && (
                  <td
                    className={`w-1/3 px-2.5 py-3 text-center math-num border-r border-[#142221]/15 ${
                      phase >= 3 && prob.knownRow === 'bottom' ? 'bg-[#E6F4F3]' : 'bg-white'
                    }`}
                  >
                    {renderMiddleCell('bottom')}
                  </td>
                )}
                <td
                  className={`${colWidthClass} px-2.5 py-3 text-center math-num ${
                    phase >= 5 && prob.knownRow === 'top' ? 'bg-[#EEF7E6]' : 'bg-white'
                  }`}
                >
                  {renderSelectableCell('bottomRight', 'Hier plaatsen')}
                </td>
              </tr>
            </tbody>
          </table>

          {renderArcBar(botDivArrow, botMulArrow, 'bottom')}
        </div>
      </div>

        {/* Actiepaneel per fase */}
        {phase === 0 && prob.prepStep && (
          <div className="rounded-xl bg-[#E6F4F3]/60 border border-[#0E7C7B] p-5 space-y-3">
            <p className="text-sm font-semibold text-[#0A6362]">
              Voorstap — {prob.prepStep.prompt}
            </p>
            <div className="flex flex-wrap gap-2.5">
              {prob.prepStep.choices.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => handlePrepChoice(c)}
                  className="px-4 py-2.5 rounded-lg bg-white border border-[#0E7C7B]/40 hover:border-[#0E7C7B] math-num text-sm font-semibold text-[#142221] cursor-pointer"
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        )}

        {phase === 1 && currentItem && (
          <div className="rounded-xl bg-[#E6F4F3]/60 border border-[#0E7C7B] p-5">
            <p className="text-xs font-semibold text-[#0A6362] mb-1">
              Stap 1 ({itemIndex + 1} van 3) — Klik in de tabel waar dit gegeven hoort
            </p>
            <p className="text-base text-[#142221]">
              Plaats in de tabel:{' '}
              <span className="math-num font-bold text-[#0E7C7B] bg-white px-2.5 py-1 rounded-md border border-[#0E7C7B]/30 ml-1">
                {currentItem.label}
              </span>
            </p>
          </div>
        )}

        {phase === 2 && (
          <div className="rounded-xl bg-[#E6F4F3]/60 border border-[#0E7C7B] p-5">
            <p className="text-sm font-semibold text-[#0A6362]">
              Stap 2 — Klik in de tabel op het middelste hokje waar de 1 moet staan.
            </p>
            <p className="text-xs text-[#4B5E5C] mt-1">
              Tip: de 1 komt altijd tussen de twee bekende getallen in.
            </p>
          </div>
        )}

        {phase === 3 && (
          <div className="rounded-xl bg-[#E6F4F3]/60 border border-[#0E7C7B] p-5 space-y-3">
            {arrowSubStep === 'div' && (
              <>
                <p className="text-sm font-semibold text-[#0A6362]">
                  Stap 3a — Welke boog brengt je van <span className="math-num">{formatNL(startKnownVal)}</span> naar{' '}
                  <span className="math-num">1</span>?
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {divChoices.map((c) => (
                    <button
                      key={c.label}
                      type="button"
                      onClick={() => handleDivChoice(c)}
                      className="py-2.5 px-3 rounded-lg bg-white border border-[#0E7C7B]/40 hover:border-[#0E7C7B] math-num text-sm font-bold text-[#142221] cursor-pointer"
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </>
            )}

            {arrowSubStep === 'mul' && (
              <>
                <p className="text-sm font-semibold text-[#0A6362]">
                  Stap 3b — Welke boog brengt je van <span className="math-num">1</span> naar{' '}
                  <span className="math-num">{formatNL(prob.targetKnown)}</span>?
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {mulChoices.map((c) => (
                    <button
                      key={c.label}
                      type="button"
                      onClick={() => handleMulChoice(c)}
                      className="py-2.5 px-3 rounded-lg bg-white border border-[#0E7C7B]/40 hover:border-[#0E7C7B] math-num text-sm font-bold text-[#142221] cursor-pointer"
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </>
            )}

            {arrowSubStep === 'mirror' && (
              <>
                <p className="text-sm font-semibold text-[#0A6362]">
                  Stap 3c — Wat doe je nu in de andere rij ({otherRowName})?
                </p>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleMirrorChoice(true)}
                    className="text-left p-3.5 rounded-lg bg-white border border-[#0E7C7B]/40 hover:border-[#0E7C7B] text-sm font-semibold text-[#142221] cursor-pointer"
                  >
                    Precies hetzelfde (
                    {startsAtOne ? (
                      <span className="math-num text-[#0E7C7B]">{mulLabel}</span>
                    ) : endsAtOne ? (
                      <span className="math-num text-[#0E7C7B]">{divLabel}</span>
                    ) : (
                      <>
                        <span className="math-num text-[#0E7C7B]">{divLabel}</span> en{' '}
                        <span className="math-num text-[#0E7C7B]">{mulLabel}</span>
                      </>
                    )}
                    )
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMirrorChoice(false)}
                    className="text-left p-3.5 rounded-lg bg-white border border-[#0E7C7B]/40 hover:border-[#0E7C7B] text-sm font-semibold text-[#142221] cursor-pointer"
                  >
                    Het omgekeerde (
                    {startsAtOne ? (
                      <span className="math-num">: {formatNL(prob.targetKnown)}</span>
                    ) : endsAtOne ? (
                      <span className="math-num">× {formatNL(startKnownVal)}</span>
                    ) : (
                      <>
                        <span className="math-num">× {formatNL(startKnownVal)}</span> en{' '}
                        <span className="math-num">: {formatNL(prob.targetKnown)}</span>
                      </>
                    )}
                    )
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {phase === 4 && (
          <form
            onSubmit={handleCheckTableAnswer}
            className="rounded-xl bg-[#F6F8F7] border border-[#0E7C7B] p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="ratio-table-answer" className="text-sm font-semibold text-[#142221]">
                Stap 4 — Reken het vraagteken uit ({prob.tableAnswerUnit})
              </label>
              <button
                type="button"
                onClick={() => setShowTableHint((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0E7C7B] hover:underline cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{showTableHint ? 'Verberg som' : 'Hint: welke som hoort hierbij?'}</span>
              </button>
            </div>

            {showTableHint && (
              <p className="text-xs text-[#4B5E5C] bg-white rounded-lg border border-[#D9E2DF] px-3 py-2 math-num">
                Som: {formatNL(startOtherVal)}{' '}
                {startsAtOne ? mulLabel : endsAtOne ? divLabel : `${divLabel} ${mulLabel}`} = ?
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <input
                  id="ratio-table-answer"
                  type="text"
                  inputMode="decimal"
                  value={tableInput}
                  onChange={(e) => setTableInput(e.target.value)}
                  placeholder="Typ je antwoord..."
                  className="w-44 px-3 py-2 text-base math-num bg-white border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
                />
                <span className="text-sm font-medium text-[#4B5E5C]">{prob.tableAnswerUnit}</span>
              </div>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0E7C7B] hover:bg-[#0A6362] rounded-lg transition-colors cursor-pointer"
              >
                Controleer
              </button>
            </div>
          </form>
        )}

        {phase === 5 && prob.finalStep && (
          <form
            onSubmit={handleCheckFinalStep}
            className="rounded-xl bg-[#F6F8F7] border border-[#0E7C7B] p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="ratio-final-answer" className="text-sm font-semibold text-[#142221]">
                Stap 5 — {prob.finalStep.prompt}
              </label>
              <button
                type="button"
                onClick={() => setShowFinalHint((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0E7C7B] hover:underline cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{showFinalHint ? 'Verberg hint' : 'Hint'}</span>
              </button>
            </div>

            {showFinalHint && (
              <p className="text-xs text-[#4B5E5C] bg-white rounded-lg border border-[#D9E2DF] px-3 py-2 math-num">
                {prob.finalStep.hint}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                {prob.finalStep.prefix && (
                  <span className="math-num font-semibold text-[#142221]">
                    {prob.finalStep.prefix}
                  </span>
                )}
                <input
                  id="ratio-final-answer"
                  type="text"
                  inputMode="decimal"
                  value={finalInput}
                  onChange={(e) => setFinalInput(e.target.value)}
                  placeholder="Typ je eindantwoord..."
                  className="w-44 px-3 py-2 text-base math-num bg-white border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
                />
                {prob.finalStep.unit && (
                  <span className="text-sm font-medium text-[#4B5E5C]">{prob.finalStep.unit}</span>
                )}
              </div>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0E7C7B] hover:bg-[#0A6362] rounded-lg transition-colors cursor-pointer"
              >
                Controleer
              </button>
            </div>
          </form>
        )}

        {phase === 6 && (
          <div className="rounded-xl bg-[#EEF7E6] border border-[#CFE4BC] p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-[#3E6F18]">Helemaal gelukt!</p>
              <p className="text-sm text-[#142221] mt-0.5">
                Eindantwoord:{' '}
                <strong className="math-num">
                  {prob.finalStep
                    ? `${prob.finalStep.prefix ?? ''}${formatNL(prob.finalStep.expected, 2)} ${prob.finalStep.unit}`.trim()
                    : `${formatNL(prob.expectedTableAnswer, 2)} ${prob.tableAnswerUnit}`}
                </strong>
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
              {probIdx < problems.length - 1 && (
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
            <h3 className="font-display text-sm font-bold text-[#142221]">Voortgang van deze tabel</h3>
            <button
              type="button"
              onClick={() => resetForProblem(probIdx)}
              className="text-xs font-medium text-[#4B5E5C] hover:text-[#0E7C7B] cursor-pointer"
            >
              Reset
            </button>
          </div>
          <ol className="space-y-2 text-sm">
            {checklist.map((item, idx) => {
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
                      {idx + 1}.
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
