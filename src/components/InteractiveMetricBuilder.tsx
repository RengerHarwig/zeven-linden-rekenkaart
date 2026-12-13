import { useState } from 'react';
import { ArrowDown, CheckCircle2, HelpCircle, RotateCcw } from 'lucide-react';
import {
  formatNL,
  METRIC_UNITS,
  MetricDimension,
  parseAnswerNL,
} from '../utils/math';

export interface MetricBuilderProblem {
  id: string;
  label: string;
  prompt: string;
  dimension: MetricDimension;
  startId: string;
  targetId: string;
  startValue: number;
  startDisplay: string;
  targetLabel: string;
  direction: 'multiply' | 'divide';
  factorChoices: { label: string; correct: boolean; reason?: string }[];
  correctFactorLabel: string;
  expectedAnswer: number;
  answerUnit: string;
  hint: string;
  bridgeNote?: string;
}

const METRIC_PROBLEMS: MetricBuilderProblem[] = [
  {
    id: 'm1-km-m',
    label: 'Lengte: km → m',
    prompt: 'Reken 3,5 km om naar meter (m).',
    dimension: 'lengte',
    startId: 'km',
    targetId: 'm',
    startValue: 3.5,
    startDisplay: '3,5 km',
    targetLabel: 'm',
    direction: 'multiply',
    factorChoices: [
      { label: '× 10', correct: false, reason: 'Van km naar m zijn het 3 stappen, niet 1 stap.' },
      { label: '× 30', correct: false, reason: 'Elke stap is × 10, dus 3 stappen is 10 × 10 × 10 = 1000 (niet 3 × 10!).' },
      { label: '× 100', correct: false, reason: 'Van km → hm → dam → m zijn 3 stappen (3 nullen), niet 2.' },
      { label: '× 1.000', correct: true },
    ],
    correctFactorLabel: '× 1.000',
    expectedAnswer: 3500,
    answerUnit: 'm',
    hint: '3,5 × 1.000 = 3.500 m (komma 3 plekken naar rechts).',
  },
  {
    id: 'm2-cm-m',
    label: 'Lengte: cm → m',
    prompt: 'Reken 450 cm om naar meter (m).',
    dimension: 'lengte',
    startId: 'cm',
    targetId: 'm',
    startValue: 450,
    startDisplay: '450 cm',
    targetLabel: 'm',
    direction: 'divide',
    factorChoices: [
      { label: ': 10', correct: false, reason: 'Van cm → dm → m zijn het 2 stappen naar links.' },
      { label: ': 100', correct: true },
      { label: ': 20', correct: false, reason: 'Elke stap is : 10, dus 2 stappen is : 100 (niet : 20!).' },
      { label: ': 1.000', correct: false, reason: 'Dat zouden 3 stappen zijn (van mm naar m), hier zijn het 2 stappen.' },
    ],
    correctFactorLabel: ': 100',
    expectedAnswer: 4.5,
    answerUnit: 'm',
    hint: '450 : 100 = 4,5 m (komma 2 plekken naar links).',
  },
  {
    id: 'm3-ha-m2',
    label: 'Oppervlakte: hectare → m²',
    prompt: 'Een weiland is 2,5 hectare (hm²) groot. Hoeveel m² is dat?',
    dimension: 'oppervlakte',
    startId: 'hm2',
    targetId: 'm2',
    startValue: 2.5,
    startDisplay: '2,5 hm²',
    targetLabel: 'm²',
    direction: 'multiply',
    factorChoices: [
      { label: '× 100', correct: false, reason: 'Van hm² → dam² → m² zijn het 2 stappen van elk × 100.' },
      { label: '× 1.000', correct: false, reason: 'Bij oppervlakte (²) is elke stap × 100 (2 nullen per stap), dus 2 stappen = 4 nullen!' },
      { label: '× 10.000', correct: true },
      { label: '× 100.000', correct: false, reason: 'Tel de nullen rustig: 2 stappen × 2 nullen = 4 nullen (10.000).' },
    ],
    correctFactorLabel: '× 10.000',
    expectedAnswer: 25000,
    answerUnit: 'm²',
    hint: '2,5 × 10.000 = 25.000 m².',
  },
  {
    id: 'm4-cm2-dm2',
    label: 'Oppervlakte: cm² → dm²',
    prompt: 'Reken 8.500 cm² om naar dm².',
    dimension: 'oppervlakte',
    startId: 'cm2',
    targetId: 'dm2',
    startValue: 8500,
    startDisplay: '8.500 cm²',
    targetLabel: 'dm²',
    direction: 'divide',
    factorChoices: [
      { label: ': 10', correct: false, reason: 'Let op het tweetje (²): bij oppervlakte is 1 stap : 100, niet : 10!' },
      { label: ': 100', correct: true },
      { label: ': 1.000', correct: false, reason: 'Dat hoort bij inhoud (³). Bij oppervlakte (²) is 1 stap : 100.' },
      { label: ': 10.000', correct: false, reason: 'Van cm² naar dm² is maar 1 stap naar links.' },
    ],
    correctFactorLabel: ': 100',
    expectedAnswer: 85,
    answerUnit: 'dm²',
    hint: '8.500 : 100 = 85 dm².',
  },
  {
    id: 'm5-m3-l',
    label: 'Inhoud: kuub (m³) → liter',
    prompt: 'In een regenton past 1,2 kuub (m³) water. Hoeveel liter (l) is dat?',
    dimension: 'inhoud',
    startId: 'm3',
    targetId: 'l',
    startValue: 1.2,
    startDisplay: '1,2 m³',
    targetLabel: 'l',
    direction: 'multiply',
    factorChoices: [
      { label: '× 10', correct: false, reason: 'Van m³ naar dm³ (= liter) is 1 kubieke stap van × 1000!' },
      { label: '× 100', correct: false, reason: 'Bij inhoud (³) is elke stap × 1000 (3 nullen).' },
      { label: '× 1.000', correct: true },
      { label: '× 10.000', correct: false, reason: 'Van m³ naar dm³ is precies 1 stap (× 1000), en 1 dm³ = 1 liter.' },
    ],
    correctFactorLabel: '× 1.000',
    expectedAnswer: 1200,
    answerUnit: 'l',
    hint: '1,2 m³ = 1.200 dm³ = 1.200 liter.',
    bridgeNote: 'Gebruik de brug: 1 dm³ = 1 liter!',
  },
  {
    id: 'm6-l-cm3',
    label: 'Inhoud: liter → cm³',
    prompt: 'Een fles bevat 0,75 liter (l) sap. Hoeveel cm³ is dat?',
    dimension: 'inhoud',
    startId: 'l',
    targetId: 'cm3',
    startValue: 0.75,
    startDisplay: '0,75 l',
    targetLabel: 'cm³',
    direction: 'multiply',
    factorChoices: [
      { label: '× 10', correct: false, reason: 'Van liter naar ml (= cm³) zijn 3 literstappen: l → dl → cl → ml.' },
      { label: '× 100', correct: false, reason: 'Dat is van liter naar cl; voor ml (= cm³) moet je nog 1 stap verder.' },
      { label: '× 1.000', correct: true },
      { label: '× 10.000', correct: false, reason: '1 liter = 1 dm³ = 1000 cm³ (ook: 3 stappen van × 10 naar ml = cm³).' },
    ],
    correctFactorLabel: '× 1.000',
    expectedAnswer: 750,
    answerUnit: 'cm³',
    hint: '0,75 l = 750 ml = 750 cm³ (want 1 ml = 1 cm³).',
    bridgeNote: 'Gebruik de brug: 1 dm³ = 1 liter én 1 cm³ = 1 ml!',
  },
];

const DIM_LABELS: { id: MetricDimension; title: string; subtitle: string }[] = [
  { id: 'lengte', title: 'Lengte', subtitle: 'km t/m mm (×10 / :10)' },
  { id: 'oppervlakte', title: 'Oppervlakte (²)', subtitle: 'km² t/m mm², hectare & are (×100 / :100)' },
  { id: 'inhoud', title: 'Inhoud (³ & liter)', subtitle: 'm³ (kuub), dm³, cm³ en l t/m ml' },
];

interface InteractiveMetricBuilderProps {
  coreRule: string;
  problems?: MetricBuilderProblem[];
  embedded?: boolean;
  onSolved?: () => void;
}

export function InteractiveMetricBuilder({
  coreRule,
  problems = METRIC_PROBLEMS,
  embedded = false,
  onSolved,
}: InteractiveMetricBuilderProps) {
  const [probIdx, setProbIdx] = useState(0);
  const prob = problems[probIdx];

  // Fasen: 1 = kies trap (lengte/opp/inhoud), 2 = klik start & doel, 3 = richting & factor, 4 = antwoord typen, 5 = klaar
  const [phase, setPhase] = useState(1);
  const [pickedStart, setPickedStart] = useState(false);
  const [step3Sub, setStep3Sub] = useState<'dir' | 'factor'>('dir');
  const [answerInput, setAnswerInput] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'hint' | 'error'; text: string } | null>(
    null
  );

  const resetForProblem = (idx: number) => {
    setProbIdx(idx);
    setPhase(1);
    setPickedStart(false);
    setStep3Sub('dir');
    setAnswerInput('');
    setShowHint(false);
    setFeedback(null);
  };

  const units = METRIC_UNITS[prob.dimension];

  const handlePickDimension = (dim: MetricDimension) => {
    if (dim === prob.dimension) {
      setPhase(2);
      setPickedStart(false);
      setFeedback({
        kind: 'ok',
        text: `Goed herkend! Klik nu op de trap eerst de start-eenheid (${prob.startDisplay.split(' ')[1]}) aan.`,
      });
    } else {
      const hintText =
        prob.dimension === 'oppervlakte'
          ? 'Kijk goed naar het tweetje (²) of het woord hectare: dat hoort bij Oppervlakte!'
          : prob.dimension === 'inhoud'
          ? 'Kijk naar het drietje (³), kuub of liter: dat hoort bij Inhoud!'
          : 'Er staat geen ² of ³ bij de eenheden: dit is een gewone Lengte.';
      setFeedback({ kind: 'error', text: hintText });
    }
  };

  const handleUnitClick = (unitId: string) => {
    if (phase !== 2) return;
    if (!pickedStart) {
      if (unitId === prob.startId) {
        setPickedStart(true);
        setFeedback({
          kind: 'ok',
          text: `Goed! Dat is de start-eenheid. Klik nu op de doel-eenheid (${prob.targetLabel}).`,
        });
      } else {
        const extra =
          prob.startId === 'hm2'
            ? ' Onthoud: hectare = hm² (en are = dam²).'
            : prob.startId === 'dam2'
            ? ' Onthoud: are = dam² (en hectare = hm²).'
            : prob.startId === 'm3'
            ? ' Onthoud: kuub = m³.'
            : '';
        setFeedback({
          kind: 'error',
          text: `Dat is nog niet de start-eenheid uit de vraag (${prob.startDisplay}).${extra}`,
        });
      }
    } else {
      if (unitId === prob.targetId) {
        setPhase(3);
        setStep3Sub('dir');
        setFeedback({
          kind: 'ok',
          text: 'Top, je route op de trap staat vast! Bepaal nu of je moet vermenigvuldigen (×) of delen (:).',
        });
      } else {
        setFeedback({
          kind: 'error',
          text: `Dat is niet de gevraagde doel-eenheid (${prob.targetLabel}). Probeer nog eens.`,
        });
      }
    }
  };

  const handlePickDirection = (dir: 'multiply' | 'divide') => {
    if (dir === prob.direction) {
      setStep3Sub('factor');
      setFeedback({
        kind: 'ok',
        text:
          dir === 'multiply'
            ? 'Klopt! Je gaat naar een kleinere eenheid (naar rechts), dus je vermenigvuldigt (×). Kies nu de juiste factor.'
            : 'Klopt! Je gaat naar een grotere eenheid (naar links), dus je deelt (:). Kies nu de juiste factor.',
      });
    } else {
      setFeedback({
        kind: 'error',
        text:
          prob.direction === 'multiply'
            ? 'Kijk naar de richting op de trap: je gaat naar rechts (kleinere eenheid), dus het getal wordt groter → vermenigvuldigen (×).'
            : 'Kijk naar de richting op de trap: je gaat naar links (grotere eenheid), dus het getal wordt kleiner → delen (:).',
      });
    }
  };

  const handlePickFactor = (choice: (typeof prob.factorChoices)[number]) => {
    if (choice.correct) {
      setPhase(4);
      setShowHint(false);
      setFeedback({
        kind: 'ok',
        text: `Precies! De omrekenfactor is ${choice.label}. Reken nu het eindantwoord uit.`,
      });
    } else {
      setFeedback({
        kind: 'error',
        text: choice.reason ?? 'Tel het aantal stappen en het aantal nullen per stap nog een keer rustig na.',
      });
    }
  };

  const handleCheckAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseAnswerNL(answerInput, prob.expectedAnswer);
    if (parsed === null) {
      setFeedback({ kind: 'error', text: 'Vul een geldig getal in (komma of punt mag allebei).' });
      return;
    }

    const tol = Math.max(0.0005, Math.abs(prob.expectedAnswer) * 0.0005);
    if (Math.abs(parsed - prob.expectedAnswer) <= tol) {
      setPhase(5);
      onSolved?.();
      setFeedback({
        kind: 'ok',
        text: `Helemaal goed! ${prob.startDisplay} = ${formatNL(prob.expectedAnswer, 4)} ${prob.answerUnit}.`,
      });
      return;
    }

    // Factor 10 naast het antwoord?
    if (
      Math.abs(parsed * 10 - prob.expectedAnswer) <= tol * 10 ||
      Math.abs(parsed / 10 - prob.expectedAnswer) <= tol
    ) {
      setFeedback({
        kind: 'hint',
        text: `Je zit er precies een factor 10 (één nul of één kommaplek) naast! Reken ${formatNL(
          prob.startValue
        )} ${prob.correctFactorLabel} nog een keer rustig uit.`,
      });
      return;
    }

    setFeedback({
      kind: 'error',
      text: `Nog niet helemaal. Gebruik de gevonden factor: ${formatNL(prob.startValue)} ${
        prob.correctFactorLabel
      }.`,
    });
  };

  const renderInteractiveLadder = () => {
    const startDone = phase > 2 || pickedStart;
    const endDone = phase >= 3;

    if (prob.dimension !== 'inhoud') {
      const factorTxt = prob.dimension === 'lengte' ? '10' : '100';
      return (
        <div className="overflow-x-auto pb-1">
          <div className="min-w-[540px] py-2">
            <div className="grid grid-cols-7 mb-1 text-center text-[11px] math-num text-[#526664]">
              {units.map((u, idx) =>
                idx < units.length - 1 ? (
                  <span key={`t-${u.id}`} className="translate-x-1/2">
                    ×{factorTxt} →
                  </span>
                ) : (
                  <span key={`t-${u.id}`} />
                )
              )}
            </div>
            <div className="grid grid-cols-7 gap-2">
              {units.map((u) => {
                const isStart = startDone && u.id === prob.startId;
                const isEnd = endDone && u.id === prob.targetId;
                return (
                  <button
                    key={u.id}
                    type="button"
                    disabled={phase !== 2}
                    onClick={() => handleUnitClick(u.id)}
                    className={`rounded-xl border px-2 py-2.5 text-center transition-all ${
                      isStart
                        ? 'bg-[#E6F4F3] border-[#0E7C7B] text-[#0A6362] ring-2 ring-[#0E7C7B]/20'
                        : isEnd
                        ? 'bg-[#EEF7E6] border-[#68A832] text-[#3E6F18] ring-2 ring-[#68A832]/20'
                        : phase === 2
                        ? 'bg-white border-[#D9E2DF] text-[#142221] hover:border-[#0E7C7B] cursor-pointer'
                        : 'bg-[#F6F8F7] border-[#EEF3F1] text-[#4B5E5C]'
                    }`}
                  >
                    <div className="math-num text-sm sm:text-base font-bold">{u.label}</div>
                    {u.alias && <div className="text-[10px] opacity-80">{u.alias}</div>}
                    {(isStart || isEnd) && (
                      <div className="text-[10px] font-semibold uppercase mt-0.5">
                        {isStart ? 'van' : 'naar'}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-7 mt-1 text-center text-[11px] math-num text-[#526664]">
              {units.map((u, idx) =>
                idx < units.length - 1 ? (
                  <span key={`b-${u.id}`} className="translate-x-1/2">
                    ← :{factorTxt}
                  </span>
                ) : (
                  <span key={`b-${u.id}`} />
                )
              )}
            </div>
          </div>
        </div>
      );
    }

    // Inhoud + liter trap
    const kubiek = units.filter((u) => u.system === 'kubiek');
    const liter = units.filter((u) => u.system === 'liter');

    const renderBtn = (u: (typeof units)[number]) => {
      const isStart = startDone && u.id === prob.startId;
      const isEnd = endDone && u.id === prob.targetId;
      return (
        <button
          key={u.id}
          type="button"
          disabled={phase !== 2}
          onClick={() => handleUnitClick(u.id)}
          className={`w-full rounded-xl border px-3 py-2.5 text-center transition-all ${
            isStart
              ? 'bg-[#E6F4F3] border-[#0E7C7B] text-[#0A6362] ring-2 ring-[#0E7C7B]/20'
              : isEnd
              ? 'bg-[#EEF7E6] border-[#68A832] text-[#3E6F18] ring-2 ring-[#68A832]/20'
              : phase === 2
              ? 'bg-white border-[#D9E2DF] text-[#142221] hover:border-[#0E7C7B] cursor-pointer'
              : 'bg-[#F6F8F7] border-[#EEF3F1] text-[#4B5E5C]'
          }`}
        >
          <div className="math-num text-sm sm:text-base font-bold">{u.label}</div>
          {u.alias && <div className="text-[10px] opacity-80">{u.alias}</div>}
          {(isStart || isEnd) && (
            <div className="text-[10px] font-semibold uppercase mt-0.5">
              {isStart ? 'van' : 'naar'}
            </div>
          )}
        </button>
      );
    };

    return (
      <div className="space-y-3 py-1">
        <div className="grid grid-cols-3 gap-3 max-w-md">{kubiek.map(renderBtn)}</div>
        <div className="grid grid-cols-3 gap-3 max-w-md text-[11px] font-semibold text-[#0E7C7B]">
          <div />
          <div className="flex flex-col items-center">
            <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>1 dm³ = 1 l</span>
          </div>
          <div className="flex flex-col items-center">
            <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>1 cm³ = 1 ml</span>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-2.5 max-w-md">{liter.map(renderBtn)}</div>
      </div>
    );
  };

  const checklist = [
    { id: 1, label: 'Juiste trap kiezen (lengte / opp / inhoud)' },
    { id: 2, label: 'Start- en doeleenheid aanklikken' },
    { id: 3, label: 'Richting (× of :) en factor bepalen' },
    { id: 4, label: 'Eindantwoord uitrekenen' },
  ];

  const mainStage = (
    <div className="space-y-5">
      {!embedded ? (
        <>
          {/* Somkiezer */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EEF3F1]">
            <div>
              <h2 className="font-display text-lg font-bold text-[#142221]">
                Reken de eenheid stap voor stap zelf om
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

          {/* Opdracht */}
          <div className="bg-[#F6F8F7] rounded-xl border border-[#D9E2DF] p-4 sm:p-5">
            <p className="text-xs font-semibold text-[#0E7C7B] mb-1">Opdracht</p>
            <p className="text-base sm:text-lg font-semibold text-[#142221]">{prob.prompt}</p>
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

        {/* Stap 1: Kies de juiste trap */}
        {phase === 1 && (
          <div className="rounded-xl bg-[#E6F4F3]/60 border border-[#0E7C7B] p-5 space-y-3">
            <p className="text-sm font-semibold text-[#0A6362]">
              Stap 1 — Welke trap van het metriek stelsel heb je hier nodig?
            </p>
            <div className="grid sm:grid-cols-3 gap-3">
              {DIM_LABELS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => handlePickDimension(d.id)}
                  className="text-left p-4 rounded-xl bg-white border border-[#0E7C7B]/40 hover:border-[#0E7C7B] transition-colors cursor-pointer"
                >
                  <div className="text-sm font-bold text-[#142221]">{d.title}</div>
                  <div className="text-xs text-[#4B5E5C] mt-1">{d.subtitle}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Vanaf Stap 2: toon de gekozen trap */}
        {phase >= 2 && (
          <div className="space-y-3">
            {phase === 2 && (
              <div className="rounded-xl bg-[#E6F4F3]/60 border border-[#0E7C7B] p-4">
                <p className="text-sm font-semibold text-[#0A6362]">
                  {!pickedStart
                    ? `Stap 2a — Klik op de trap waar je begint (${prob.startDisplay}).`
                    : `Stap 2b — Klik nu op de eenheid waar je naartoe wilt (${prob.targetLabel}).`}
                </p>
              </div>
            )}

            {renderInteractiveLadder()}
          </div>
        )}

        {/* Stap 3: Richting & factor */}
        {phase === 3 && (
          <div className="rounded-xl bg-[#E6F4F3]/60 border border-[#0E7C7B] p-5 space-y-3">
            {prob.bridgeNote && (
              <p className="text-xs font-semibold text-[#3E6F18] bg-[#EEF7E6] border border-[#CFE4BC] rounded-lg px-3 py-2">
                {prob.bridgeNote}
              </p>
            )}

            {step3Sub === 'dir' ? (
              <>
                <p className="text-sm font-semibold text-[#0A6362]">
                  Stap 3a — Ga je bij deze omrekening vermenigvuldigen (×) of delen (:)?
                </p>
                <div className="grid sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handlePickDirection('multiply')}
                    className="p-3.5 rounded-xl bg-white border border-[#0E7C7B]/40 hover:border-[#0E7C7B] text-sm font-semibold text-[#142221] cursor-pointer"
                  >
                    Vermenigvuldigen (×) — naar rechts / kleinere eenheid
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePickDirection('divide')}
                    className="p-3.5 rounded-xl bg-white border border-[#0E7C7B]/40 hover:border-[#0E7C7B] text-sm font-semibold text-[#142221] cursor-pointer"
                  >
                    Delen (:) — naar links / grotere eenheid
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm font-semibold text-[#0A6362]">
                  Stap 3b — Welke totale omrekenfactor hoort bij deze route op de trap?
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {prob.factorChoices.map((c) => (
                    <button
                      key={c.label}
                      type="button"
                      onClick={() => handlePickFactor(c)}
                      className="py-2.5 px-3 rounded-lg bg-white border border-[#0E7C7B]/40 hover:border-[#0E7C7B] math-num text-sm font-bold text-[#142221] cursor-pointer"
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* Stap 4: Eindantwoord typen */}
        {phase === 4 && (
          <form
            onSubmit={handleCheckAnswer}
            className="rounded-xl bg-[#F6F8F7] border border-[#0E7C7B] p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="metric-builder-ans" className="text-sm font-semibold text-[#142221]">
                Stap 4 — Reken uit:{' '}
                <span className="math-num text-[#0E7C7B]">
                  {formatNL(prob.startValue)} {prob.correctFactorLabel} = ? {prob.answerUnit}
                </span>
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
                {prob.hint}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <input
                  id="metric-builder-ans"
                  type="text"
                  inputMode="decimal"
                  value={answerInput}
                  onChange={(e) => setAnswerInput(e.target.value)}
                  placeholder="Typ je antwoord..."
                  className="w-44 px-3 py-2 text-base math-num bg-white border border-[#D9E2DF] rounded-lg focus:border-[#0E7C7B] outline-none"
                />
                <span className="text-sm font-medium text-[#4B5E5C]">{prob.answerUnit}</span>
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

        {/* Klaar */}
        {phase === 5 && (
          <div className="rounded-xl bg-[#EEF7E6] border border-[#CFE4BC] p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-[#3E6F18]">Helemaal goed omgerekend!</p>
              <p className="text-sm text-[#142221] mt-0.5 math-num font-semibold">
                {prob.startDisplay} = {formatNL(prob.expectedAnswer, 4)} {prob.answerUnit}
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
