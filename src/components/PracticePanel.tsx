import { FormEvent, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Lightbulb,
  ListChecks,
  PencilLine,
  RotateCcw,
  Shuffle,
  XCircle,
} from 'lucide-react';
import { getCardMeta } from '../data/cards';
import { ALL_SUBJECTS, getExercisesForCard, SUBJECT_META } from '../data/exercises';
import { EXERCISE_SCAFFOLDS } from '../data/exerciseScaffolds';
import { CardId, DifficultyLevel, PracticeExercise, Subject } from '../types/rekenkaart';
import { GeneratedExerciseBundle, generateExtraExercise } from '../utils/exerciseGenerator';
import { formatNL, gcd, parseAnswerNL, simplifyFraction } from '../utils/math';
import { InteractiveFractionBuilder } from './InteractiveFractionBuilder';
import { InteractiveMetricBuilder } from './InteractiveMetricBuilder';
import { InteractiveOrderBuilder } from './InteractiveOrderBuilder';
import { InteractiveRatioBuilder } from './InteractiveRatioBuilder';

interface PracticePanelProps {
  cardId: CardId;
  solvedIds: string[];
  onMarkSolved: (exerciseId: string) => void;
}

type SubjectFilter = 'alle' | Subject;
type LevelFilter = 'alle' | DifficultyLevel;
type SolveMode = 'direct' | 'guided';

type FeedbackState =
  | { kind: 'idle' }
  | { kind: 'correct'; message: string }
  | { kind: 'almost'; message: string }
  | { kind: 'incorrect'; message: string }
  | { kind: 'invalid'; message: string };

export function PracticePanel({ cardId, solvedIds, onMarkSolved }: PracticePanelProps) {
  const cardMeta = getCardMeta(cardId);
  const allCardExercises = useMemo(() => getExercisesForCard(cardId), [cardId]);

  const [subjectFilter, setSubjectFilter] = useState<SubjectFilter>('alle');
  const [levelFilter, setLevelFilter] = useState<LevelFilter>('alle');
  const [selectedId, setSelectedId] = useState<string>(() => allCardExercises[0]?.id ?? '');

  // Extra oefensom (ingebouwde generator) — apart van de 32 vaste voortgangsopgaven
  const [extraBundle, setExtraBundle] = useState<GeneratedExerciseBundle | null>(null);
  const [extraSolvedIds, setExtraSolvedIds] = useState<string[]>([]);

  // Antwoordinvoer & hulpstatus
  const [solveMode, setSolveMode] = useState<SolveMode>('direct');
  const [guidedJustSolved, setGuidedJustSolved] = useState(false);
  const [numberInput, setNumberInput] = useState('');
  const [numInput, setNumInput] = useState('');
  const [denInput, setDenInput] = useState('');
  const [feedback, setFeedback] = useState<FeedbackState>({ kind: 'idle' });
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);

  const filteredExercises = useMemo(() => {
    return allCardExercises.filter((ex) => {
      if (subjectFilter !== 'alle' && ex.subject !== subjectFilter) return false;
      if (levelFilter !== 'alle' && ex.level !== levelFilter) return false;
      return true;
    });
  }, [allCardExercises, subjectFilter, levelFilter]);

  const fixedActiveExercise: PracticeExercise | null = useMemo(() => {
    if (filteredExercises.length === 0) return null;
    return filteredExercises.find((ex) => ex.id === selectedId) ?? filteredExercises[0];
  }, [filteredExercises, selectedId]);

  const isExtraMode = extraBundle !== null;
  const activeExercise: PracticeExercise | null = extraBundle
    ? extraBundle.exercise
    : fixedActiveExercise;
  const activeScaffold = extraBundle
    ? extraBundle.scaffold
    : fixedActiveExercise
      ? EXERCISE_SCAFFOLDS[fixedActiveExercise.id]
      : undefined;

  const solvedSet = useMemo(() => new Set(solvedIds), [solvedIds]);
  const extraSolvedSet = useMemo(() => new Set(extraSolvedIds), [extraSolvedIds]);
  const cardSolvedCount = useMemo(
    () => allCardExercises.filter((ex) => solvedSet.has(ex.id)).length,
    [allCardExercises, solvedSet]
  );
  const isActiveSolved = activeExercise
    ? isExtraMode
      ? extraSolvedSet.has(activeExercise.id)
      : solvedSet.has(activeExercise.id)
    : false;

  const resetAttemptState = () => {
    setSolveMode('direct');
    setGuidedJustSolved(false);
    setNumberInput('');
    setNumInput('');
    setDenInput('');
    setFeedback({ kind: 'idle' });
    setShowHint(false);
    setShowSolution(false);
  };

  const markActiveSolved = (exerciseId: string) => {
    if (extraBundle && exerciseId === extraBundle.exercise.id) {
      setExtraSolvedIds((prev) => (prev.includes(exerciseId) ? prev : [...prev, exerciseId]));
      return;
    }
    onMarkSolved(exerciseId);
  };

  const handleGenerateExtra = (
    nextSubject: SubjectFilter = subjectFilter,
    nextLevel: LevelFilter = levelFilter
  ) => {
    const bundle = generateExtraExercise(cardId, nextSubject, nextLevel, extraBundle?.variantKey);
    setExtraBundle(bundle);
    resetAttemptState();
  };

  const exitExtraMode = () => {
    setExtraBundle(null);
    resetAttemptState();
  };

  const selectExercise = (exerciseId: string, clearFiltersIfHidden = false) => {
    setExtraBundle(null);
    if (clearFiltersIfHidden) {
      const visible = filteredExercises.some((ex) => ex.id === exerciseId);
      if (!visible) {
        setSubjectFilter('alle');
        setLevelFilter('alle');
      }
    }
    setSelectedId(exerciseId);
    resetAttemptState();
  };

  const handleSubjectFilterChange = (next: SubjectFilter) => {
    setSubjectFilter(next);
    if (isExtraMode) {
      handleGenerateExtra(next, levelFilter);
    } else {
      resetAttemptState();
    }
  };

  const handleLevelFilterChange = (next: LevelFilter) => {
    setLevelFilter(next);
    if (isExtraMode) {
      handleGenerateExtra(subjectFilter, next);
    } else {
      resetAttemptState();
    }
  };

  const handleCheck = (e: FormEvent) => {
    e.preventDefault();
    if (!activeExercise) return;

    if (activeExercise.answerType === 'number') {
      const expected = activeExercise.expectedNumber ?? 0;
      const tolerance = activeExercise.tolerance ?? 0.01;
      const parsed = parseAnswerNL(numberInput, expected);

      if (parsed === null) {
        setFeedback({
          kind: 'invalid',
          message: 'Vul eerst een geldig getal in (gebruik eventueel een komma voor decimalen).',
        });
        return;
      }

      if (Math.abs(parsed - expected) <= tolerance) {
        markActiveSolved(activeExercise.id);
        const formatted = `${activeExercise.prefix ?? ''}${formatNL(expected, 3)}${
          activeExercise.unit ? ` ${activeExercise.unit}` : ''
        }`;
        setFeedback({
          kind: 'correct',
          message: `Uitstekend gerekend! Het antwoord is inderdaad ${formatted}.`,
        });
        return;
      }

      setFeedback({
        kind: 'incorrect',
        message:
          'Je antwoord klopt nog niet helemaal. Bekijk de hint van de rekenkaart of controleer je tussenstappen.',
      });
      return;
    }

    // Breuk-controle
    const expectedFrac = activeExercise.expectedFraction;
    if (!expectedFrac) return;

    const parsedNum = Number.parseInt(numInput.trim(), 10);
    const parsedDen = Number.parseInt(denInput.trim(), 10);

    if (
      !Number.isFinite(parsedNum) ||
      !Number.isFinite(parsedDen) ||
      !/^-?\d+$/.test(numInput.trim()) ||
      !/^-?\d+$/.test(denInput.trim()) ||
      parsedDen === 0
    ) {
      setFeedback({
        kind: 'invalid',
        message: 'Vul voor zowel de teller (boven) als de noemer (onder) een geheel getal in (noemer niet 0).',
      });
      return;
    }

    const simplifiedInput = simplifyFraction(parsedNum, parsedDen);
    const simplifiedExpected = simplifyFraction(expectedFrac.num, expectedFrac.den);

    if (
      simplifiedInput.num === simplifiedExpected.num &&
      simplifiedInput.den === simplifiedExpected.den
    ) {
      if (parsedNum === simplifiedExpected.num && parsedDen === simplifiedExpected.den) {
        markActiveSolved(activeExercise.id);
        setFeedback({
          kind: 'correct',
          message: `Helemaal goed! ${simplifiedExpected.num}/${simplifiedExpected.den} is juist en volledig vereenvoudigd.`,
        });
      } else {
        const divisor = gcd(parsedNum, parsedDen);
        setFeedback({
          kind: 'almost',
          message: `Je breuk ${parsedNum}/${parsedDen} heeft de juiste waarde, maar je kunt nog vereenvoudigen! Deel teller en noemer door ${divisor}.`,
        });
      }
      return;
    }

    setFeedback({
      kind: 'incorrect',
      message:
        'Deze breuk klopt nog niet. Controleer met de hint of je alle stappen van de rekenkaart hebt gevolgd.',
    });
  };

  // Bepaal volgende onopgeloste of volgende opgave in deze kaart (alleen voor vaste opgaven)
  const nextExercise = useMemo(() => {
    if (!activeExercise || isExtraMode) return null;
    const currentIndex = allCardExercises.findIndex((ex) => ex.id === activeExercise.id);
    const nextUnsolved = allCardExercises.find(
      (ex) => ex.id !== activeExercise.id && !solvedSet.has(ex.id)
    );
    if (nextUnsolved) return nextUnsolved;
    if (currentIndex >= 0 && currentIndex < allCardExercises.length - 1) {
      return allCardExercises[currentIndex + 1];
    }
    return null;
  }, [activeExercise, allCardExercises, solvedSet, isExtraMode]);

  const progressPercent =
    allCardExercises.length > 0 ? Math.round((cardSolvedCount / allCardExercises.length) * 100) : 0;

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      {/* Linkerzone: filters + actieve vakopgave */}
      <div className="lg:col-span-8 space-y-5">
        {/* Filterbalk voor vak en niveau */}
        <section
          aria-label="Filter vakopgaven"
          className="bg-white rounded-2xl border border-[#D9E2DF] p-4 sm:p-5 space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EEF3F1] rounded-lg">
              <button
                type="button"
                onClick={() => handleSubjectFilterChange('alle')}
                className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  subjectFilter === 'alle'
                    ? 'bg-white text-[#142221] shadow-xs'
                    : 'text-[#4B5E5C] hover:text-[#142221]'
                }`}
              >
                Alle vakken
              </button>
              {ALL_SUBJECTS.map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => handleSubjectFilterChange(subj)}
                  className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    subjectFilter === subj
                      ? 'bg-white text-[#142221] shadow-xs'
                      : 'text-[#4B5E5C] hover:text-[#142221]'
                  }`}
                >
                  {SUBJECT_META[subj].label}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-[#EEF3F1] rounded-lg self-start sm:self-auto">
              {(
                [
                  { id: 'alle', label: 'Alle niveaus' },
                  { id: 'basis', label: 'Basis' },
                  { id: 'uitdaging', label: 'Uitdaging' },
                ] as const
              ).map((lvl) => (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => handleLevelFilterChange(lvl.id)}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    levelFilter === lvl.id
                      ? 'bg-white text-[#142221] shadow-xs'
                      : 'text-[#4B5E5C] hover:text-[#142221]'
                  }`}
                >
                  {lvl.label}
                </button>
              ))}
            </div>
          </div>

          {isExtraMode ? (
            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-[#EEF3F1]">
              <p className="text-xs font-medium text-[#4B5E5C]">
                <span className="font-semibold text-[#0A6362]">Extra oefensom actief</span>
                <span aria-hidden="true"> · </span>
                <span>Past zich direct aan je vak- en niveaufilter aan</span>
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleGenerateExtra()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#0E7C7B] hover:bg-[#0A6362] text-white transition-colors cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Nog een nieuwe som</span>
                </button>
                <button
                  type="button"
                  onClick={exitExtraMode}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#D9E2DF] bg-white text-[#4B5E5C] hover:text-[#142221] hover:border-[#0E7C7B] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Terug naar vaste 4 opgaven</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#EEF3F1]">
              <div className="flex flex-wrap gap-2">
                {filteredExercises.length > 1 &&
                  filteredExercises.map((ex) => {
                    const isSelected = activeExercise?.id === ex.id;
                    const isSolved = solvedSet.has(ex.id);
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => selectExercise(ex.id)}
                        aria-current={isSelected ? 'true' : undefined}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#E6F4F3] border-[#0E7C7B] text-[#0A6362]'
                            : 'bg-[#F6F8F7] border-[#D9E2DF] text-[#4B5E5C] hover:text-[#142221] hover:border-[#0E7C7B]/50'
                        }`}
                      >
                        {isSolved && (
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-[#3E6F18] shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <span>{SUBJECT_META[ex.subject].label}</span>
                        <span aria-hidden="true" className="text-[#526664]">
                          ·
                        </span>
                        <span className="capitalize">{ex.level}</span>
                      </button>
                    );
                  })}
              </div>

              <button
                type="button"
                onClick={() => handleGenerateExtra()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#0E7C7B] bg-[#E6F4F3] text-[#0A6362] hover:bg-[#D5ECEA] transition-colors cursor-pointer ml-auto"
              >
                <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Nieuwe extra som</span>
              </button>
            </div>
          )}
        </section>

        {/* Actieve opgave */}
        {!activeExercise ? (
          <div className="bg-white rounded-2xl border border-[#D9E2DF] p-8 text-center">
            <p className="text-base font-semibold text-[#142221]">
              Geen vaste opgave voor deze combinatie van vak en niveau.
            </p>
            <p className="text-sm text-[#4B5E5C] mt-1">
              Elke kaart heeft vier vaste vakopgaven, maar je kunt wel direct een extra oefensom
              maken voor dit vak en niveau.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => handleGenerateExtra()}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0E7C7B] hover:bg-[#0A6362] rounded-lg cursor-pointer"
              >
                <Shuffle className="w-4 h-4" aria-hidden="true" />
                <span>Maak een extra som</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSubjectFilter('alle');
                  setLevelFilter('alle');
                  resetAttemptState();
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#142221] bg-white border border-[#D9E2DF] hover:border-[#0E7C7B] rounded-lg cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Toon alle 4 vaste opgaven</span>
              </button>
            </div>
          </div>
        ) : (
          <section
            aria-label={`Opgave: ${activeExercise.title}`}
            className="bg-white rounded-2xl border border-[#D9E2DF] p-6 sm:p-8 space-y-6"
          >
            <div>
              <p className="text-xs font-medium text-[#4B5E5C] flex flex-wrap items-center gap-1.5">
                <span className="font-semibold text-[#0E7C7B]">
                  {SUBJECT_META[activeExercise.subject].label}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activeExercise.level === 'basis' ? 'Basisniveau' : 'Uitdaging'}</span>
                {isExtraMode && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#0A6362]">Extra oefensom</span>
                  </>
                )}
                {isActiveSolved && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#3E6F18]">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Opgelost
                    </span>
                  </>
                )}
              </p>

              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#142221] mt-1.5">
                {activeExercise.title}
              </h2>
            </div>

            <div className="bg-[#F6F8F7] border border-[#D9E2DF] rounded-xl p-4 sm:p-5">
              <p className="text-base sm:text-lg text-[#142221] leading-relaxed">
                {activeExercise.question}
              </p>
            </div>

            {/* Keuzebalk: direct antwoord invullen OF eerst stap voor stap opzetten */}
            {activeScaffold && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#4B5E5C]">Hoe wil je deze som aanpakken?</p>
                <div
                  role="tablist"
                  aria-label="Kies hoe je deze opgave wilt oplossen"
                  className="grid sm:grid-cols-2 gap-2.5"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={solveMode === 'direct'}
                    onClick={() => setSolveMode('direct')}
                    className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      solveMode === 'direct'
                        ? 'bg-[#E6F4F3] border-[#0E7C7B] text-[#0A6362]'
                        : 'bg-white border-[#D9E2DF] text-[#4B5E5C] hover:border-[#0E7C7B]/50 hover:text-[#142221]'
                    }`}
                  >
                    <PencilLine className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <div>
                      <span className="block text-sm font-semibold">Direct antwoord invullen</span>
                      <span className="block text-xs opacity-85">
                        Zelf uitrekenen (eventueel op kladpapier)
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={solveMode === 'guided'}
                    onClick={() => setSolveMode('guided')}
                    className={`flex items-center gap-2.5 px-4 py-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      solveMode === 'guided'
                        ? 'bg-[#E6F4F3] border-[#0E7C7B] text-[#0A6362]'
                        : 'bg-white border-[#D9E2DF] text-[#4B5E5C] hover:border-[#0E7C7B]/50 hover:text-[#142221]'
                    }`}
                  >
                    <ListChecks className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <div>
                      <span className="block text-sm font-semibold">
                        {activeScaffold.buttonLabel}
                      </span>
                      <span className="block text-xs opacity-85">
                        Eerst samen stap voor stap opzetten, dan antwoorden
                      </span>
                    </div>
                  </button>
                </div>
              </div>
            )}

            {solveMode === 'guided' && activeScaffold ? (
              <div className="pt-2 border-t border-[#EEF3F1] space-y-5">
                {activeScaffold.type === 'ratio' && (
                  <InteractiveRatioBuilder
                    key={activeExercise.id}
                    problems={[activeScaffold.problem]}
                    coreRule={cardMeta.coreRule}
                    embedded
                    onSolved={() => {
                      markActiveSolved(activeExercise.id);
                      setGuidedJustSolved(true);
                    }}
                  />
                )}

                {activeScaffold.type === 'order' && (
                  <InteractiveOrderBuilder
                    key={activeExercise.id}
                    example={activeScaffold.example}
                    expectedNumber={activeScaffold.expectedNumber}
                    prefix={activeScaffold.prefix}
                    unit={activeScaffold.unit}
                    onSolved={() => {
                      markActiveSolved(activeExercise.id);
                      setGuidedJustSolved(true);
                    }}
                  />
                )}

                {activeScaffold.type === 'fraction' && (
                  <InteractiveFractionBuilder
                    key={activeExercise.id}
                    kind={activeScaffold.kind}
                    problems={[activeScaffold.problem]}
                    coreRule={cardMeta.coreRule}
                    embedded
                    onSolved={() => {
                      markActiveSolved(activeExercise.id);
                      setGuidedJustSolved(true);
                    }}
                  />
                )}

                {activeScaffold.type === 'metric' && (
                  <InteractiveMetricBuilder
                    key={activeExercise.id}
                    problems={[activeScaffold.problem]}
                    coreRule={cardMeta.coreRule}
                    embedded
                    onSolved={() => {
                      markActiveSolved(activeExercise.id);
                      setGuidedJustSolved(true);
                    }}
                  />
                )}

                {/* Vervolgknop naar volgende opgave of extra som + optionele uitwerking */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EEF3F1]">
                  <button
                    type="button"
                    onClick={() => setShowSolution((prev) => !prev)}
                    aria-expanded={showSolution}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                      showSolution
                        ? 'bg-[#EEF3F1] border-[#4B5E5C] text-[#142221]'
                        : 'bg-white border-[#D9E2DF] text-[#4B5E5C] hover:text-[#142221] hover:border-[#0E7C7B]'
                    }`}
                  >
                    <BookOpen className="w-4 h-4" aria-hidden="true" />
                    <span>{showSolution ? 'Verberg samenvatting' : 'Bekijk korte uitwerking'}</span>
                  </button>

                  {guidedJustSolved && isExtraMode && (
                    <button
                      type="button"
                      onClick={() => handleGenerateExtra()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#3E6F18] hover:bg-[#315912] rounded-lg cursor-pointer"
                    >
                      <Shuffle className="w-4 h-4" aria-hidden="true" />
                      <span>Nog een nieuwe som</span>
                    </button>
                  )}

                  {guidedJustSolved && !isExtraMode && nextExercise && (
                    <button
                      type="button"
                      onClick={() => selectExercise(nextExercise.id, true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#3E6F18] hover:bg-[#315912] rounded-lg cursor-pointer"
                    >
                      <span>Volgende opgave</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}

                  {guidedJustSolved && !isExtraMode && !nextExercise && (
                    <button
                      type="button"
                      onClick={() => handleGenerateExtra()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#3E6F18] hover:bg-[#315912] rounded-lg cursor-pointer"
                    >
                      <Shuffle className="w-4 h-4" aria-hidden="true" />
                      <span>Maak een extra som</span>
                    </button>
                  )}
                </div>

                {showSolution && (
                  <div className="rounded-xl bg-[#F6F8F7] border border-[#D9E2DF] p-4 sm:p-5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#4B5E5C] mb-2.5">
                      Uitwerking volgens de rekenkaart
                    </p>
                    <ol className="space-y-2">
                      {activeExercise.workedSolution.map((stepText, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-sm text-[#142221]">
                          <span className="math-num font-semibold text-[#0E7C7B] shrink-0">
                            {idx + 1}.
                          </span>
                          <span className="leading-relaxed">{stepText}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            ) : (
              <>
                <form onSubmit={handleCheck} className="space-y-4">
                  {activeExercise.answerType === 'number' ? (
                    <div>
                      <label
                        htmlFor="practice-number-answer"
                        className="block text-sm font-semibold text-[#142221] mb-2"
                      >
                        Jouw antwoord
                      </label>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <div className="inline-flex items-center bg-white border border-[#C6D4D0] rounded-lg focus-within:border-[#0E7C7B] focus-within:ring-2 focus-within:ring-[#0E7C7B]/20 overflow-hidden">
                          {activeExercise.prefix && (
                            <span className="pl-3.5 pr-1 text-base font-semibold text-[#4B5E5C] select-none">
                              {activeExercise.prefix}
                            </span>
                          )}
                          <input
                            id="practice-number-answer"
                            type="text"
                            inputMode="decimal"
                            autoComplete="off"
                            value={numberInput}
                            onChange={(e) => {
                              setNumberInput(e.target.value);
                              if (feedback.kind !== 'idle') setFeedback({ kind: 'idle' });
                            }}
                            placeholder="Typ je getal..."
                            className="w-44 sm:w-52 px-3.5 py-2.5 text-base math-num font-medium text-[#142221] placeholder:text-[#526664] outline-none bg-transparent"
                          />
                          {activeExercise.unit && (
                            <span className="pr-3.5 pl-1 text-sm font-medium text-[#4B5E5C] select-none">
                              {activeExercise.unit}
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="text-xs text-[#4B5E5C] mt-1.5">
                        Je mag een komma of punt gebruiken (bijvoorbeeld 17,5 of 17.5).
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-sm font-semibold text-[#142221] mb-2">
                        Vul de vereenvoudigde breuk in
                      </p>
                      <div className="inline-flex flex-col items-center bg-[#F6F8F7] border border-[#D9E2DF] rounded-xl px-5 py-3.5">
                        <input
                          type="text"
                          inputMode="numeric"
                          autoComplete="off"
                          aria-label="Teller (bovenste getal van de breuk)"
                          value={numInput}
                          onChange={(e) => {
                            setNumInput(e.target.value);
                            if (feedback.kind !== 'idle') setFeedback({ kind: 'idle' });
                          }}
                          placeholder="Teller"
                          className="w-24 text-center py-1.5 px-2 text-lg math-num font-semibold bg-white border border-[#C6D4D0] rounded-lg text-[#142221] focus:border-[#0E7C7B] outline-none"
                        />
                        <span className="w-24 h-0.5 bg-[#142221] my-2 rounded-full" aria-hidden="true" />
                        <input
                          type="text"
                          inputMode="numeric"
                          autoComplete="off"
                          aria-label="Noemer (onderste getal van de breuk)"
                          value={denInput}
                          onChange={(e) => {
                            setDenInput(e.target.value);
                            if (feedback.kind !== 'idle') setFeedback({ kind: 'idle' });
                          }}
                          placeholder="Noemer"
                          className="w-24 text-center py-1.5 px-2 text-lg math-num font-semibold bg-white border border-[#C6D4D0] rounded-lg text-[#142221] focus:border-[#0E7C7B] outline-none"
                        />
                      </div>
                      <p className="text-xs text-[#4B5E5C] mt-1.5">
                        Maak je eindantwoord zo klein mogelijk (vereenvoudigen).
                      </p>
                    </div>
                  )}

                  {/* Actieknoppen */}
                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="submit"
                      className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0E7C7B] hover:bg-[#0A6362] rounded-lg transition-colors cursor-pointer"
                    >
                      Controleer antwoord
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowHint((prev) => !prev)}
                      aria-expanded={showHint}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                        showHint
                          ? 'bg-[#E6F4F3] border-[#0E7C7B] text-[#0A6362]'
                          : 'bg-white border-[#D9E2DF] text-[#142221] hover:border-[#0E7C7B]'
                      }`}
                    >
                      <Lightbulb className="w-4 h-4" aria-hidden="true" />
                      <span>{showHint ? 'Verberg hint' : 'Hint (rekenkaart)'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowSolution((prev) => !prev)}
                      aria-expanded={showSolution}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                        showSolution
                          ? 'bg-[#EEF3F1] border-[#4B5E5C] text-[#142221]'
                          : 'bg-white border-[#D9E2DF] text-[#4B5E5C] hover:text-[#142221] hover:border-[#0E7C7B]'
                      }`}
                    >
                      <BookOpen className="w-4 h-4" aria-hidden="true" />
                      <span>{showSolution ? 'Verberg uitwerking' : 'Toon uitwerking'}</span>
                    </button>
                  </div>
                </form>

                {/* Feedbackmelding met icoon + expliciet label */}
                {feedback.kind !== 'idle' && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      feedback.kind === 'correct'
                        ? 'bg-[#EEF7E6] border-[#68A832] text-[#28490E]'
                        : feedback.kind === 'almost' || feedback.kind === 'invalid'
                          ? 'bg-[#FFF8E6] border-[#D99B00] text-[#734A00]'
                          : 'bg-[#FDF2F2] border-[#D9534F] text-[#7F1D1D]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {feedback.kind === 'correct' && (
                        <CheckCircle2 className="w-5 h-5 text-[#3E6F18] shrink-0 mt-0.5" aria-hidden="true" />
                      )}
                      {(feedback.kind === 'almost' || feedback.kind === 'invalid') && (
                        <AlertCircle className="w-5 h-5 text-[#B47800] shrink-0 mt-0.5" aria-hidden="true" />
                      )}
                      {feedback.kind === 'incorrect' && (
                        <XCircle className="w-5 h-5 text-[#C53030] shrink-0 mt-0.5" aria-hidden="true" />
                      )}
                      <p className="text-sm leading-relaxed">
                        <strong className="font-semibold">
                          {feedback.kind === 'correct'
                            ? 'Goed! '
                            : feedback.kind === 'almost' || feedback.kind === 'invalid'
                              ? 'Let op: '
                              : 'Nog niet helemaal: '}
                        </strong>
                        {feedback.message}
                      </p>
                    </div>

                    {feedback.kind === 'correct' && isExtraMode && (
                      <button
                        type="button"
                        onClick={() => handleGenerateExtra()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#3E6F18] hover:bg-[#315912] rounded-lg whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
                      >
                        <Shuffle className="w-4 h-4" aria-hidden="true" />
                        <span>Nog een nieuwe som</span>
                      </button>
                    )}

                    {feedback.kind === 'correct' && !isExtraMode && nextExercise && (
                      <button
                        type="button"
                        onClick={() => selectExercise(nextExercise.id, true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#3E6F18] hover:bg-[#315912] rounded-lg whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
                      >
                        <span>Volgende opgave</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}

                    {feedback.kind === 'correct' && !isExtraMode && !nextExercise && (
                      <button
                        type="button"
                        onClick={() => handleGenerateExtra()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#3E6F18] hover:bg-[#315912] rounded-lg whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
                      >
                        <Shuffle className="w-4 h-4" aria-hidden="true" />
                        <span>Maak een extra som</span>
                      </button>
                    )}
                  </div>
                )}

                {/* Uitklapbare hint van de rekenkaart */}
                {showHint && (
                  <div className="rounded-xl bg-[#E6F4F3] border border-[#0E7C7B]/30 p-4 flex items-start gap-3">
                    <Lightbulb className="w-5 h-5 text-[#0A6362] shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#0A6362]">
                        Hint van de rekenkaart
                      </p>
                      <p className="text-sm text-[#142221] leading-relaxed mt-1">
                        {activeExercise.cardStepHint}
                      </p>
                    </div>
                  </div>
                )}

                {/* Uitklapbare stap-voor-stap uitwerking */}
                {showSolution && (
                  <div className="rounded-xl bg-[#F6F8F7] border border-[#D9E2DF] p-4 sm:p-5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#4B5E5C] mb-2.5">
                      Uitwerking volgens de rekenkaart
                    </p>
                    <ol className="space-y-2">
                      {activeExercise.workedSolution.map((stepText, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-sm text-[#142221]">
                          <span className="math-num font-semibold text-[#0E7C7B] shrink-0">
                            {idx + 1}.
                          </span>
                          <span className="leading-relaxed">{stepText}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </>
            )}
          </section>
        )}
      </div>

      {/* Rechterzone: vakoverzicht van deze kaart + vuistregel */}
      <aside className="lg:col-span-4 space-y-5">
        <section className="bg-white rounded-2xl border border-[#D9E2DF] p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-[#142221]">
              Opgaven bij deze kaart
            </h3>
            <span className="math-num text-xs font-semibold text-[#3E6F18]">
              {cardSolvedCount} van {allCardExercises.length} opgelost
            </span>
          </div>

          <div
            className="w-full h-2 bg-[#EEF3F1] rounded-full overflow-hidden mt-3"
            role="progressbar"
            aria-valuenow={cardSolvedCount}
            aria-valuemin={0}
            aria-valuemax={allCardExercises.length}
            aria-label={`Voortgang voor kaart ${cardMeta.numberLabel}`}
          >
            <div
              className="h-full bg-[#68A832] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <ul className="mt-4 space-y-2">
            {allCardExercises.map((ex) => {
              const isCurrent = !isExtraMode && activeExercise?.id === ex.id;
              const isSolved = solvedSet.has(ex.id);
              return (
                <li key={ex.id}>
                  <button
                    type="button"
                    onClick={() => selectExercise(ex.id, true)}
                    aria-current={isCurrent ? 'true' : undefined}
                    className={`w-full text-left p-3 rounded-xl border transition-colors flex items-start justify-between gap-3 cursor-pointer ${
                      isCurrent
                        ? 'bg-[#E6F4F3] border-[#0E7C7B]'
                        : 'bg-[#F6F8F7] border-transparent hover:border-[#D9E2DF] hover:bg-white'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-[#4B5E5C]">
                        <span className="font-semibold text-[#0A6362]">
                          {SUBJECT_META[ex.subject].label}
                        </span>
                        <span aria-hidden="true"> · </span>
                        <span>{ex.level === 'basis' ? 'Basis' : 'Uitdaging'}</span>
                      </p>
                      <p className="text-sm font-medium text-[#142221] truncate mt-0.5">
                        {ex.title}
                      </p>
                    </div>

                    {isSolved ? (
                      <CheckCircle2
                        className="w-4 h-4 text-[#3E6F18] shrink-0 mt-1"
                        aria-label="Opgelost"
                      />
                    ) : (
                      <span className="text-xs text-[#526664] shrink-0 mt-1">Open</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section
          aria-label="Extra oefenen bij deze kaart"
          className="bg-white rounded-2xl border border-[#D9E2DF] p-5 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-[#142221]">Extra oefenen</h3>
            {extraSolvedIds.length > 0 && (
              <span className="inline-flex items-center gap-1 math-num text-xs font-semibold text-[#3E6F18]">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                {extraSolvedIds.length} opgelost
              </span>
            )}
          </div>
          <p className="text-sm text-[#4B5E5C] leading-relaxed">
            Klaar met de vaste opgaven of nog even doortrainen? Maak direct een nieuwe som met
            andere getallen, een nieuw verhaal en stap-voor-stap hulp.
          </p>
          <button
            type="button"
            onClick={() => handleGenerateExtra()}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl text-white bg-[#0E7C7B] hover:bg-[#0A6362] transition-colors cursor-pointer"
          >
            <Shuffle className="w-4 h-4" aria-hidden="true" />
            <span>{isExtraMode ? 'Nog een nieuwe som' : 'Maak een nieuwe extra som'}</span>
          </button>
        </section>

        <section className="bg-[#EEF7E6] rounded-2xl border border-[#C7DFB0] p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#3E6F18]">
            Vuistregel van kaart {cardMeta.numberLabel}
          </p>
          <p className="text-sm font-medium text-[#142221] leading-relaxed mt-1.5">
            {cardMeta.coreRule}
          </p>
        </section>
      </aside>
    </div>
  );
}
