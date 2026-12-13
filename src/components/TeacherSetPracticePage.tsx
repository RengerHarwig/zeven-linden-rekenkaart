import { FormEvent, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  Lightbulb,
  XCircle,
} from 'lucide-react';
import { getCardMeta } from '../data/cards';
import { SUBJECT_META } from '../data/exercises';
import { CardId } from '../types/rekenkaart';
import { TeacherExerciseSet } from '../types/teacherSet';
import { formatNL, gcd, parseAnswerNL, simplifyFraction } from '../utils/math';
import { KladRekenhulp } from './KladRekenhulp';

interface TeacherSetPracticePageProps {
  teacherSet: TeacherExerciseSet;
  solvedIds: string[];
  onMarkSolved: (exerciseId: string) => void;
  onOpenCardHelp: (cardId: CardId) => void;
  onExitSet: () => void;
  isPreviewFromTeacher?: boolean;
  onBackToTeacherTool?: () => void;
}

type FeedbackState =
  | { kind: 'idle' }
  | { kind: 'correct'; message: string }
  | { kind: 'almost'; message: string }
  | { kind: 'incorrect'; message: string }
  | { kind: 'invalid'; message: string };

export function TeacherSetPracticePage({
  teacherSet,
  solvedIds,
  onMarkSolved,
  onOpenCardHelp,
  onExitSet,
  isPreviewFromTeacher = false,
  onBackToTeacherTool,
}: TeacherSetPracticePageProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [numberInput, setNumberInput] = useState('');
  const [numInput, setNumInput] = useState('');
  const [denInput, setDenInput] = useState('');
  const [feedback, setFeedback] = useState<FeedbackState>({ kind: 'idle' });
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [showScratchpad, setShowScratchpad] = useState(false);

  const solvedSet = useMemo(() => new Set(solvedIds), [solvedIds]);
  const safeIndex = Math.min(selectedIndex, Math.max(0, teacherSet.exercises.length - 1));
  const activeExercise = teacherSet.exercises[safeIndex];
  const cardMeta = getCardMeta(activeExercise.cardId);

  const solvedCount = useMemo(
    () => teacherSet.exercises.filter((ex) => solvedSet.has(ex.id)).length,
    [teacherSet.exercises, solvedSet]
  );
  const progressPercent =
    teacherSet.exercises.length > 0
      ? Math.round((solvedCount / teacherSet.exercises.length) * 100)
      : 0;

  const resetAttempt = () => {
    setNumberInput('');
    setNumInput('');
    setDenInput('');
    setFeedback({ kind: 'idle' });
    setShowHint(false);
    setShowSolution(false);
    setShowScratchpad(false);
  };

  const selectByIndex = (idx: number) => {
    setSelectedIndex(idx);
    resetAttempt();
  };

  const nextIndex = useMemo(() => {
    const firstUnsolvedAfter = teacherSet.exercises.findIndex(
      (ex, idx) => idx > safeIndex && !solvedSet.has(ex.id)
    );
    if (firstUnsolvedAfter >= 0) return firstUnsolvedAfter;
    const anyUnsolved = teacherSet.exercises.findIndex(
      (ex, idx) => idx !== safeIndex && !solvedSet.has(ex.id)
    );
    if (anyUnsolved >= 0) return anyUnsolved;
    if (safeIndex + 1 < teacherSet.exercises.length) return safeIndex + 1;
    return null;
  }, [teacherSet.exercises, safeIndex, solvedSet]);

  const handleCheck = (e: FormEvent) => {
    e.preventDefault();

    if (activeExercise.answerType === 'number') {
      const expected = activeExercise.expectedNumber ?? 0;
      // Ruime, leerlingvriendelijke afrondingstolerantie (0,01 of 0,5% bij grote getallen)
      const tolerance = Math.max(0.01, Math.abs(expected) * 0.001);
      const parsed = parseAnswerNL(numberInput, expected);

      if (parsed === null) {
        setFeedback({
          kind: 'invalid',
          message: 'Vul eerst een geldig getal in (gebruik eventueel een komma voor decimalen).',
        });
        return;
      }

      if (Math.abs(parsed - expected) <= tolerance) {
        onMarkSolved(activeExercise.id);
        const formatted =
          activeExercise.unit === '€'
            ? `€ ${formatNL(expected, 3)}`
            : `${formatNL(expected, 3)}${activeExercise.unit ? ` ${activeExercise.unit}` : ''}`;
        setFeedback({
          kind: 'correct',
          message: `Uitstekend gerekend! Het antwoord is inderdaad ${formatted}.`,
        });
        return;
      }

      setFeedback({
        kind: 'incorrect',
        message:
          'Je antwoord klopt nog niet helemaal. Bekijk de hint of open de bijbehorende rekenkaart voor de stappen.',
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
        message:
          'Vul voor zowel de teller (boven) als de noemer (onder) een geheel getal in (noemer niet 0).',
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
        onMarkSolved(activeExercise.id);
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
      message: 'Deze breuk klopt nog niet. Bekijk de hint of open de bijbehorende rekenkaart.',
    });
  };

  const hintText = activeExercise.hint || cardMeta.coreRule;
  const isCurrencyPrefix = activeExercise.unit === '€';
  const scratchpadLabel =
    activeExercise.cardId === 1 || activeExercise.cardId === 2 || activeExercise.cardId === 8
      ? 'Klad-verhoudingstabel'
      : activeExercise.cardId === 3
        ? 'Klad-rekenvolgorde'
        : activeExercise.cardId === 7
          ? 'Klad-metrieke trap'
          : 'Klad-breukenhulp';

  return (
    <main
      id="hoofdinhoud"
      tabIndex={-1}
      className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 outline-none"
    >
      {/* Bovenste balk */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        {isPreviewFromTeacher && onBackToTeacherTool ? (
          <button
            type="button"
            onClick={onBackToTeacherTool}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E7C7B] hover:text-[#0A6362] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Terug naar docententool (bewerken & QR-code)</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onExitSet}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4B5E5C] hover:text-[#0E7C7B] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Sluit oefenset en ga naar alle 8 kaarten</span>
          </button>
        )}

        <span className="math-num text-xs sm:text-sm font-semibold text-[#3E6F18]">
          {solvedCount} van {teacherSet.exercises.length} opgelost
        </span>
      </div>

      {/* Titelblok van de gedeelde oefenset */}
      <section className="bg-white rounded-2xl border border-[#D9E2DF] p-5 sm:p-7 mb-6">
        <p className="text-xs font-medium text-[#4B5E5C] flex flex-wrap items-center gap-1.5">
          <span className="font-semibold text-[#0E7C7B]">
            {isPreviewFromTeacher ? 'Voorbeeldweergave voor leerling' : 'Tijdelijke oefenset'}
          </span>
          {teacherSet.teacher && (
            <>
              <span aria-hidden="true">·</span>
              <span>{teacherSet.teacher}</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>
            {teacherSet.exercises.length}{' '}
            {teacherSet.exercises.length === 1 ? 'opgave' : 'opgaven'}
          </span>
        </p>

        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#142221] mt-1">
          {teacherSet.title}
        </h1>

        <div
          className="w-full h-2 bg-[#EEF3F1] rounded-full overflow-hidden mt-4"
          role="progressbar"
          aria-valuenow={solvedCount}
          aria-valuemin={0}
          aria-valuemax={teacherSet.exercises.length}
          aria-label={`Voortgang voor ${teacherSet.title}`}
        >
          <div
            className="h-full bg-[#68A832] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </section>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Linkerkolom: Actieve opgave */}
        <div className="lg:col-span-8 space-y-5">
          <section
            aria-label={`Opgave ${safeIndex + 1}`}
            className="bg-white rounded-2xl border border-[#D9E2DF] p-6 sm:p-8 space-y-6"
          >
            <div>
              <p className="text-xs font-medium text-[#4B5E5C] flex flex-wrap items-center gap-1.5">
                <span className="math-num font-semibold text-[#0E7C7B]">
                  Opgave {safeIndex + 1} van {teacherSet.exercises.length}
                </span>
                <span aria-hidden="true">·</span>
                <span>{SUBJECT_META[activeExercise.subject].label}</span>
                <span aria-hidden="true">·</span>
                <span>
                  Kaart {cardMeta.numberLabel}: {cardMeta.shortTitle}
                </span>
                {solvedSet.has(activeExercise.id) && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#3E6F18]">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Opgelost
                    </span>
                  </>
                )}
              </p>

              <div className="bg-[#F6F8F7] border border-[#D9E2DF] rounded-xl p-4 sm:p-5 mt-4">
                <p className="text-base sm:text-lg text-[#142221] leading-relaxed">
                  {activeExercise.question}
                </p>
              </div>
            </div>

            {/* Uitklapbare klad-rekenhulp (automatisch passend bij de gekozen kaart, bijv. verhoudingstabel) */}
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setShowScratchpad((prev) => !prev)}
                aria-expanded={showScratchpad}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border transition-colors cursor-pointer ${
                  showScratchpad
                    ? 'bg-[#E6F4F3] border-[#0E7C7B] text-[#0A6362]'
                    : 'bg-white border-[#D9E2DF] text-[#142221] hover:border-[#0E7C7B] hover:bg-[#F6F8F7]'
                }`}
              >
                <Calculator className="w-4 h-4 text-[#0E7C7B]" aria-hidden="true" />
                <span>
                  {showScratchpad
                    ? `Verberg ${scratchpadLabel.toLowerCase()}`
                    : `Open ${scratchpadLabel.toLowerCase()}`}
                </span>
              </button>

              {showScratchpad && (
                <KladRekenhulp key={activeExercise.id} cardId={activeExercise.cardId} />
              )}
            </div>

            <form onSubmit={handleCheck} className="space-y-4">
              {activeExercise.answerType === 'number' ? (
                <div>
                  <label
                    htmlFor="teacher-practice-number"
                    className="block text-sm font-semibold text-[#142221] mb-2"
                  >
                    Jouw antwoord
                  </label>
                  <div className="inline-flex items-center bg-white border border-[#C6D4D0] rounded-lg focus-within:border-[#0E7C7B] focus-within:ring-2 focus-within:ring-[#0E7C7B]/20 overflow-hidden">
                    {isCurrencyPrefix && (
                      <span className="pl-3.5 pr-1 text-base font-semibold text-[#4B5E5C] select-none">
                        €
                      </span>
                    )}
                    <input
                      id="teacher-practice-number"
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
                    {activeExercise.unit && !isCurrencyPrefix && (
                      <span className="pr-3.5 pl-1 text-sm font-medium text-[#4B5E5C] select-none">
                        {activeExercise.unit}
                      </span>
                    )}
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
                      className="w-24 text-center py-1.5 px-2 text-lg math-num font-semibold bg-white border border-[#C6D4D0] rounded-lg text-[#142221] placeholder:text-[#526664] focus:border-[#0E7C7B] outline-none"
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
                      className="w-24 text-center py-1.5 px-2 text-lg math-num font-semibold bg-white border border-[#C6D4D0] rounded-lg text-[#142221] placeholder:text-[#526664] focus:border-[#0E7C7B] outline-none"
                    />
                  </div>
                  <p className="text-xs text-[#4B5E5C] mt-1.5">
                    Maak je eindantwoord zo klein mogelijk (vereenvoudigen).
                  </p>
                </div>
              )}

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
                  <span>{showHint ? 'Verberg hint' : 'Hint'}</span>
                </button>

                {activeExercise.solution && (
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
                )}
              </div>
            </form>

            {/* Feedbackmelding */}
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

                {feedback.kind === 'correct' && nextIndex !== null && (
                  <button
                    type="button"
                    onClick={() => selectByIndex(nextIndex)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#3E6F18] hover:bg-[#315912] rounded-lg whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
                  >
                    <span>Volgende opgave</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}

            {/* Hint */}
            {showHint && (
              <div className="rounded-xl bg-[#E6F4F3] border border-[#0E7C7B]/30 p-4 flex items-start gap-3">
                <Lightbulb className="w-5 h-5 text-[#0A6362] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#0A6362]">
                    {activeExercise.hint ? 'Hint van je docent' : `Vuistregel van kaart ${cardMeta.numberLabel}`}
                  </p>
                  <p className="text-sm text-[#142221] leading-relaxed mt-1">{hintText}</p>
                </div>
              </div>
            )}

            {/* Uitwerking */}
            {showSolution && activeExercise.solution && (
              <div className="rounded-xl bg-[#F6F8F7] border border-[#D9E2DF] p-4 sm:p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#4B5E5C] mb-1.5">
                  Uitwerking
                </p>
                <p className="text-sm text-[#142221] leading-relaxed whitespace-pre-line">
                  {activeExercise.solution}
                </p>
              </div>
            )}

            {/* Directe brug naar de bijbehorende rekenkaart */}
            <div className="pt-4 border-t border-[#EEF3F1] flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-[#4B5E5C]">
                Even de stappen opfrissen? Deze som hoort bij{' '}
                <strong className="font-semibold text-[#142221]">
                  Kaart {cardMeta.numberLabel}: {cardMeta.title}
                </strong>
                .
              </p>
              <button
                type="button"
                onClick={() => onOpenCardHelp(activeExercise.cardId)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg border border-[#0E7C7B] bg-[#E6F4F3] text-[#0A6362] hover:bg-[#D5ECEA] transition-colors cursor-pointer"
              >
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                <span>Bekijk kaart {cardMeta.numberLabel}</span>
              </button>
            </div>
          </section>
        </div>

        {/* Rechterkolom: Opgavenlijst van deze docentenset + vuistregel */}
        <aside className="lg:col-span-4 space-y-5">
          <section className="bg-white rounded-2xl border border-[#D9E2DF] p-5">
            <h2 className="font-display text-base font-bold text-[#142221]">
              Opgaven in deze set
            </h2>

            <ul className="mt-3 space-y-2">
              {teacherSet.exercises.map((ex, idx) => {
                const isCurrent = idx === safeIndex;
                const isSolved = solvedSet.has(ex.id);
                const exCard = getCardMeta(ex.cardId);
                return (
                  <li key={ex.id}>
                    <button
                      type="button"
                      onClick={() => selectByIndex(idx)}
                      aria-current={isCurrent ? 'true' : undefined}
                      className={`w-full text-left p-3 rounded-xl border transition-colors flex items-start justify-between gap-3 cursor-pointer ${
                        isCurrent
                          ? 'bg-[#E6F4F3] border-[#0E7C7B]'
                          : 'bg-[#F6F8F7] border-transparent hover:border-[#D9E2DF] hover:bg-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs text-[#4B5E5C]">
                          <span className="math-num font-semibold text-[#0A6362]">
                            Opgave {idx + 1}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span>Kaart {exCard.numberLabel}</span>
                        </p>
                        <p className="text-sm font-medium text-[#142221] line-clamp-2 mt-0.5">
                          {ex.question}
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
    </main>
  );
}
