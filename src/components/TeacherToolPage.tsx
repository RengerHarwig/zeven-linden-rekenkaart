import { ChangeEvent, DragEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Maximize2,
  Pencil,
  Plus,
  QrCode,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { getCardMeta, REKENKAARTEN } from '../data/cards';
import { ALL_SUBJECTS, SUBJECT_META } from '../data/exercises';
import { CardId, Subject } from '../types/rekenkaart';
import {
  parseTeacherAnswerInput,
  TeacherExercise,
  TeacherExerciseSet,
} from '../types/teacherSet';
import {
  downloadTeacherExcelTemplate,
  parseTeacherSpreadsheetFile,
  SAMPLE_TEACHER_EXERCISES,
} from '../utils/teacherExcel';
import {
  buildShareableTeacherUrl,
  getQrReadiness,
  MAX_TEACHER_EXERCISES,
} from '../utils/teacherSetCodec';

interface TeacherToolPageProps {
  onGoHome: () => void;
  onPreviewAsStudent: (set: TeacherExerciseSet, shareUrl: string) => void;
}

export function TeacherToolPage({ onGoHome, onPreviewAsStudent }: TeacherToolPageProps) {
  const [title, setTitle] = useState('Extra oefenset');
  const [teacher, setTeacher] = useState('');
  const [exercises, setExercises] = useState<TeacherExercise[]>([]);

  // Formulier voor toevoegen / bewerken van één opgave
  const [editingId, setEditingId] = useState<string | null>(null);
  const [cardId, setCardId] = useState<CardId>(1);
  const [subject, setSubject] = useState<Subject>('wiskunde');
  const [question, setQuestion] = useState('');
  const [rawAnswer, setRawAnswer] = useState('');
  const [unit, setUnit] = useState('');
  const [hint, setHint] = useState('');
  const [solution, setSolution] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Excel-import feedback
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [importStatus, setImportStatus] = useState<{
    kind: 'success' | 'warning' | 'error';
    summary: string;
    details: string[];
  } | null>(null);

  // Deellink & QR-code state
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [qrLargeDataUrl, setQrLargeDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [boardModalOpen, setBoardModalOpen] = useState(false);

  const currentSet: TeacherExerciseSet | null = useMemo(() => {
    if (exercises.length === 0) return null;
    return {
      title: title.trim() || 'Extra oefenset',
      teacher: teacher.trim() || undefined,
      exercises,
    };
  }, [title, teacher, exercises]);

  const shareUrl = useMemo(() => {
    if (!currentSet) return '';
    return buildShareableTeacherUrl(currentSet);
  }, [currentSet]);

  const qrReadiness = useMemo(() => (shareUrl ? getQrReadiness(shareUrl) : 'good'), [shareUrl]);

  // Genereer QR-code lokaal in de browser telkens als de deellink verandert
  useEffect(() => {
    let cancelled = false;
    if (!shareUrl || qrReadiness === 'too-long') {
      setQrDataUrl(null);
      setQrLargeDataUrl(null);
      return;
    }

    const opts = {
      errorCorrectionLevel: 'M' as const,
      margin: 2,
      color: { dark: '#142221', light: '#FFFFFF' },
    };

    Promise.all([
      QRCode.toDataURL(shareUrl, { ...opts, width: 280 }),
      QRCode.toDataURL(shareUrl, { ...opts, width: 560 }),
    ])
      .then(([small, large]) => {
        if (!cancelled) {
          setQrDataUrl(small);
          setQrLargeDataUrl(large);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setQrDataUrl(null);
          setQrLargeDataUrl(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [shareUrl, qrReadiness]);

  // Sluit digibord-modal met Escape
  useEffect(() => {
    if (!boardModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBoardModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [boardModalOpen]);

  const resetExerciseForm = () => {
    setEditingId(null);
    setQuestion('');
    setRawAnswer('');
    setUnit('');
    setHint('');
    setSolution('');
    setFormError(null);
  };

  const handleSaveExercise = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedQ = question.trim();
    if (!trimmedQ) {
      setFormError('Vul eerst de vraag in.');
      return;
    }

    const parsed = parseTeacherAnswerInput(rawAnswer);
    if (!parsed) {
      setFormError(
        'Vul als antwoord een geldig getal (bijv. 12,5 of 54) of een breuk (bijv. 3/4) in — zonder eenheid.'
      );
      return;
    }

    if (!editingId && exercises.length >= MAX_TEACHER_EXERCISES) {
      setFormError(
        `Je kunt maximaal ${MAX_TEACHER_EXERCISES} opgaven in één deelbare set zetten.`
      );
      return;
    }

    const nextItem: TeacherExercise = {
      id: editingId ?? `man-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      cardId,
      subject,
      question: trimmedQ,
      rawAnswer: parsed.normalizedRaw,
      answerType: parsed.answerType,
      expectedNumber: parsed.expectedNumber,
      expectedFraction: parsed.expectedFraction,
      unit: unit.trim() || undefined,
      hint: hint.trim() || undefined,
      solution: solution.trim() || undefined,
    };

    if (editingId) {
      setExercises((prev) => prev.map((ex) => (ex.id === editingId ? nextItem : ex)));
    } else {
      setExercises((prev) => [...prev, nextItem]);
    }
    resetExerciseForm();
  };

  const startEdit = (ex: TeacherExercise) => {
    setEditingId(ex.id);
    setCardId(ex.cardId);
    setSubject(ex.subject);
    setQuestion(ex.question);
    setRawAnswer(ex.rawAnswer);
    setUnit(ex.unit ?? '');
    setHint(ex.hint ?? '');
    setSolution(ex.solution ?? '');
    setFormError(null);
  };

  const removeExercise = (id: string) => {
    setExercises((prev) => prev.filter((ex) => ex.id !== id));
    if (editingId === id) resetExerciseForm();
  };

  const moveExercise = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= exercises.length) return;
    setExercises((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const handleSpreadsheetUpload = async (file: File) => {
    const result = await parseTeacherSpreadsheetFile(file);
    if (result.exercises.length === 0) {
      setImportStatus({
        kind: 'error',
        summary: `Geen opgaven ingelezen uit “${file.name}”.`,
        details: result.warnings,
      });
      return;
    }

    setExercises((prev) => {
      const combined = [...prev, ...result.exercises];
      return combined.slice(0, MAX_TEACHER_EXERCISES);
    });

    const baseName = file.name.replace(/\.(xlsx|xls|csv)$/i, '').replace(/[_-]+/g, ' ').trim();
    if (title === 'Extra oefenset' && baseName) {
      setTitle(baseName.slice(0, 70));
    }

    setImportStatus({
      kind: result.warnings.length > 0 ? 'warning' : 'success',
      summary: `${result.exercises.length} ${
        result.exercises.length === 1 ? 'opgave' : 'opgaven'
      } ingelezen uit “${file.name}”.`,
      details: result.warnings,
    });
  };

  const onFileInputChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await handleSpreadsheetUpload(file);
    }
    e.target.value = '';
  };

  const onDropFile = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await handleSpreadsheetUpload(file);
    }
  };

  const handleLoadSamples = () => {
    setTitle('Voorbeeldset – Verhoudingen, breuken & snelheid');
    setTeacher('Klas 2 · Voorbeeld');
    setExercises(SAMPLE_TEACHER_EXERCISES);
    setImportStatus({
      kind: 'success',
      summary: '3 voorbeeldopgaven geladen. Pas ze gerust aan of test direct de QR-code.',
      details: [],
    });
  };

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback via tijdelijk textarea als clipboard API geblokkeerd is in iframe
      const ta = document.createElement('textarea');
      ta.value = shareUrl;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2500);
      } finally {
        document.body.removeChild(ta);
      }
    }
  };

  const handleDownloadQrPng = () => {
    if (!qrLargeDataUrl) return;
    const link = document.createElement('a');
    const safeFileName =
      (title.trim() || 'oefenset')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'oefenset';
    link.href = qrLargeDataUrl;
    link.download = `qr-rekenkaart-${safeFileName}.png`;
    link.click();
  };

  return (
    <main
      id="hoofdinhoud"
      tabIndex={-1}
      className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 outline-none"
    >
      {/* Terugknop */}
      <div className="mb-6">
        <button
          type="button"
          onClick={onGoHome}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-200 hover:text-[#5EEAD4] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Terug naar alle 8 rekenkaarten</span>
        </button>
      </div>

      {/* Introductieblok */}
      <section className="bg-white rounded-2xl border border-[#D9E2DF] p-6 sm:p-8 mb-6">
        <p className="text-xs sm:text-sm font-medium text-[#3E6F18]">
          Voor docenten · Geen account of opslag op een server nodig
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#142221] mt-1.5">
          Eigen extra opgaven delen met een link of QR-code
        </h1>
        <p className="text-sm sm:text-base text-[#4B5E5C] leading-relaxed mt-2 max-w-3xl">
          Lees een Excel- of CSV-lijst in of typ hieronder zelf een paar sommen. De app verpakt je
          opgaven direct in een unieke link en QR-code. Leerlingen scannen de code of klikken op de
          link en krijgen meteen jouw tijdelijke oefenset — gekoppeld aan de juiste rekenkaart.
        </p>
      </section>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Linkerkolom: Instellingen, Excel-import, handmatig toevoegen & lijst */}
        <div className="lg:col-span-7 space-y-6">
          {/* Stap 1: Titel & klas */}
          <section className="bg-white rounded-2xl border border-[#D9E2DF] p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#142221]">
              1. Gegevens van je oefenset
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="teacher-set-title"
                  className="block text-xs font-semibold text-[#4B5E5C] mb-1.5"
                >
                  Titel voor leerlingen
                </label>
                <input
                  id="teacher-set-title"
                  type="text"
                  maxLength={90}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Bijv. Extra oefenen H4 – Verhoudingen"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#C6D4D0] rounded-lg text-[#142221] placeholder:text-[#526664] focus:border-[#0E7C7B] outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="teacher-set-by"
                  className="block text-xs font-semibold text-[#4B5E5C] mb-1.5"
                >
                  Klas of docentnaam (optioneel)
                </label>
                <input
                  id="teacher-set-by"
                  type="text"
                  maxLength={60}
                  value={teacher}
                  onChange={(e) => setTeacher(e.target.value)}
                  placeholder="Bijv. Klas 2B · Mevr. De Vries"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#C6D4D0] rounded-lg text-[#142221] placeholder:text-[#526664] focus:border-[#0E7C7B] outline-none"
                />
              </div>
            </div>
          </section>

          {/* Stap 2: Excel of CSV inlezen */}
          <section className="bg-white rounded-2xl border border-[#D9E2DF] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#142221]">
                2. Inlezen uit Excel of CSV
              </h2>
              <button
                type="button"
                onClick={handleLoadSamples}
                className="text-xs font-semibold text-[#0E7C7B] hover:text-[#0A6362] underline underline-offset-4 cursor-pointer"
              >
                Laad 3 voorbeeldopgaven
              </button>
            </div>

            <p className="text-sm text-[#4B5E5C] leading-relaxed">
              Gebruik het Excel-sjabloon met kolommen voor{' '}
              <strong className="font-semibold text-[#142221]">
                Kaart (1–8), Vak, Vraag, Antwoord
              </strong>{' '}
              en optioneel Eenheid, Hint en Uitwerking. Het bestand blijft op je eigen computer.
            </p>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={downloadTeacherExcelTemplate}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-[#D9E2DF] bg-[#F6F8F7] text-[#142221] hover:border-[#0E7C7B] hover:bg-white transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 text-[#3E6F18]" aria-hidden="true" />
                <span>Download Excel-sjabloon (.xlsx)</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg text-white bg-[#0E7C7B] hover:bg-[#0A6362] transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>Excel of CSV kiezen</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={onFileInputChange}
                className="hidden"
                aria-label="Upload Excel- of CSV-bestand met opgaven"
              />
            </div>

            {/* Drag-and-drop vak */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={onDropFile}
              className={`rounded-xl border-2 border-dashed p-4 text-center text-xs transition-colors ${
                isDragging
                  ? 'border-[#0E7C7B] bg-[#E6F4F3] text-[#0A6362]'
                  : 'border-[#D9E2DF] bg-[#F6F8F7] text-[#4B5E5C]'
              }`}
            >
              Of sleep een <strong>.xlsx</strong>- of <strong>.csv</strong>-bestand rechtstreeks in
              dit vak.
            </div>

            {importStatus && (
              <div
                role="status"
                aria-live="polite"
                className={`rounded-xl border p-4 text-sm space-y-1.5 ${
                  importStatus.kind === 'success'
                    ? 'bg-[#EEF7E6] border-[#68A832] text-[#28490E]'
                    : importStatus.kind === 'warning'
                      ? 'bg-[#FFF8E6] border-[#D99B00] text-[#734A00]'
                      : 'bg-[#FDF2F2] border-[#D9534F] text-[#7F1D1D]'
                }`}
              >
                <div className="flex items-start gap-2">
                  {importStatus.kind === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-[#3E6F18] shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <p className="font-semibold">{importStatus.summary}</p>
                </div>
                {importStatus.details.length > 0 && (
                  <ul className="list-disc pl-6 space-y-0.5 text-xs">
                    {importStatus.details.map((msg, idx) => (
                      <li key={idx}>{msg}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </section>

          {/* Stap 3: Handmatig opgave toevoegen of bewerken */}
          <section className="bg-white rounded-2xl border border-[#D9E2DF] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#142221]">
                {editingId ? 'Opgave bewerken' : '3. Of voeg zelf een opgave toe'}
              </h2>
              {editingId && (
                <button
                  type="button"
                  onClick={resetExerciseForm}
                  className="text-xs font-medium text-[#4B5E5C] hover:text-[#142221] cursor-pointer"
                >
                  Annuleer bewerken
                </button>
              )}
            </div>

            <form onSubmit={handleSaveExercise} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="ex-card-select"
                    className="block text-xs font-semibold text-[#4B5E5C] mb-1.5"
                  >
                    Bijbehorende rekenkaart
                  </label>
                  <select
                    id="ex-card-select"
                    value={cardId}
                    onChange={(e) => setCardId(Number(e.target.value) as CardId)}
                    className="w-full px-3 py-2.5 text-sm bg-white border border-[#C6D4D0] rounded-lg text-[#142221] focus:border-[#0E7C7B] outline-none"
                  >
                    {REKENKAARTEN.map((c) => (
                      <option key={c.id} value={c.id}>
                        Kaart {c.numberLabel}: {c.shortTitle}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="ex-subject-select"
                    className="block text-xs font-semibold text-[#4B5E5C] mb-1.5"
                  >
                    Vak
                  </label>
                  <select
                    id="ex-subject-select"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value as Subject)}
                    className="w-full px-3 py-2.5 text-sm bg-white border border-[#C6D4D0] rounded-lg text-[#142221] focus:border-[#0E7C7B] outline-none"
                  >
                    {ALL_SUBJECTS.map((s) => (
                      <option key={s} value={s}>
                        {SUBJECT_META[s].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="ex-question-input"
                  className="block text-xs font-semibold text-[#4B5E5C] mb-1.5"
                >
                  Vraag
                </label>
                <textarea
                  id="ex-question-input"
                  rows={2}
                  maxLength={420}
                  value={question}
                  onChange={(e) => {
                    setQuestion(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder="Bijv. Een trein rijdt 108 km/u. Hoeveel meter per seconde is dat?"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#C6D4D0] rounded-lg text-[#142221] placeholder:text-[#526664] focus:border-[#0E7C7B] outline-none"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="ex-answer-input"
                    className="block text-xs font-semibold text-[#4B5E5C] mb-1.5"
                  >
                    Antwoord (getal of breuk zoals 3/4)
                  </label>
                  <input
                    id="ex-answer-input"
                    type="text"
                    maxLength={40}
                    value={rawAnswer}
                    onChange={(e) => {
                      setRawAnswer(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    placeholder="Bijv. 30 of 12,5 of 3/4"
                    className="w-full px-3.5 py-2.5 text-sm math-num bg-white border border-[#C6D4D0] rounded-lg text-[#142221] placeholder:text-[#526664] focus:border-[#0E7C7B] outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ex-unit-input"
                    className="block text-xs font-semibold text-[#4B5E5C] mb-1.5"
                  >
                    Eenheid (optioneel)
                  </label>
                  <input
                    id="ex-unit-input"
                    type="text"
                    maxLength={24}
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="Bijv. m/s, €, gram, %"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#C6D4D0] rounded-lg text-[#142221] placeholder:text-[#526664] focus:border-[#0E7C7B] outline-none"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="ex-hint-input"
                    className="block text-xs font-semibold text-[#4B5E5C] mb-1.5"
                  >
                    Hint (optioneel)
                  </label>
                  <input
                    id="ex-hint-input"
                    type="text"
                    maxLength={260}
                    value={hint}
                    onChange={(e) => setHint(e.target.value)}
                    placeholder="Leeg = vuistregel van de gekozen kaart"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#C6D4D0] rounded-lg text-[#142221] placeholder:text-[#526664] focus:border-[#0E7C7B] outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="ex-solution-input"
                    className="block text-xs font-semibold text-[#4B5E5C] mb-1.5"
                  >
                    Korte uitwerking (optioneel)
                  </label>
                  <input
                    id="ex-solution-input"
                    type="text"
                    maxLength={420}
                    value={solution}
                    onChange={(e) => setSolution(e.target.value)}
                    placeholder="Bijv. 108 : 3,6 = 30 m/s"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#C6D4D0] rounded-lg text-[#142221] placeholder:text-[#526664] focus:border-[#0E7C7B] outline-none"
                  />
                </div>
              </div>

              {formError && (
                <div
                  role="status"
                  aria-live="polite"
                  className="rounded-lg bg-[#FDF2F2] border border-[#D9534F] text-[#7F1D1D] px-3.5 py-2.5 text-xs font-medium flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{formError}</span>
                </div>
              )}

              <button
                type="submit"
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg text-white bg-[#0E7C7B] hover:bg-[#0A6362] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{editingId ? 'Wijziging opslaan' : 'Opgave toevoegen aan set'}</span>
              </button>
            </form>
          </section>

          {/* Overzicht van alle opgaven in deze set */}
          <section className="bg-white rounded-2xl border border-[#D9E2DF] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#142221]">
                Opgaven in jouw set ({exercises.length}/{MAX_TEACHER_EXERCISES})
              </h2>
              {exercises.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setExercises([]);
                    resetExerciseForm();
                    setImportStatus(null);
                  }}
                  className="text-xs font-medium text-[#4B5E5C] hover:text-[#B91C1C] cursor-pointer"
                >
                  Lijst leegmaken
                </button>
              )}
            </div>

            {exercises.length === 0 ? (
              <p className="text-sm text-[#4B5E5C] bg-[#F6F8F7] rounded-xl border border-[#D9E2DF] p-5">
                Nog geen opgaven toegevoegd. Lees hierboven een Excel- of CSV-bestand in, voeg
                handmatig een opgave toe, of klik op <strong>Laad 3 voorbeeldopgaven</strong> om het
                meteen te testen.
              </p>
            ) : (
              <ol className="space-y-2.5">
                {exercises.map((ex, index) => {
                  const meta = getCardMeta(ex.cardId);
                  return (
                    <li
                      key={ex.id}
                      className={`rounded-xl border p-4 transition-colors ${
                        editingId === ex.id
                          ? 'bg-[#E6F4F3] border-[#0E7C7B]'
                          : 'bg-[#F6F8F7] border-[#D9E2DF]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <p className="text-xs text-[#4B5E5C]">
                            <span className="math-num font-semibold text-[#0E7C7B]">
                              #{index + 1}
                            </span>
                            <span aria-hidden="true"> · </span>
                            <span>
                              Kaart {meta.numberLabel} ({meta.shortTitle})
                            </span>
                            <span aria-hidden="true"> · </span>
                            <span>{SUBJECT_META[ex.subject].label}</span>
                          </p>
                          <p className="text-sm font-medium text-[#142221] leading-snug">
                            {ex.question}
                          </p>
                          <p className="text-xs text-[#4B5E5C]">
                            Antwoord:{' '}
                            <span className="math-num font-semibold text-[#142221]">
                              {ex.unit === '€' ? `€ ${ex.rawAnswer}` : ex.rawAnswer}
                              {ex.unit && ex.unit !== '€' ? ` ${ex.unit}` : ''}
                            </span>
                            {ex.answerType === 'fraction' && ' (breuk)'}
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => moveExercise(index, -1)}
                            disabled={index === 0}
                            aria-label={`Verplaats opgave ${index + 1} omhoog`}
                            className="p-1.5 rounded-md text-[#4B5E5C] hover:text-[#142221] hover:bg-white disabled:opacity-30 cursor-pointer disabled:cursor-default"
                          >
                            <ArrowUp className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveExercise(index, 1)}
                            disabled={index === exercises.length - 1}
                            aria-label={`Verplaats opgave ${index + 1} omlaag`}
                            className="p-1.5 rounded-md text-[#4B5E5C] hover:text-[#142221] hover:bg-white disabled:opacity-30 cursor-pointer disabled:cursor-default"
                          >
                            <ArrowDown className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => startEdit(ex)}
                            aria-label={`Bewerk opgave ${index + 1}`}
                            className="p-1.5 rounded-md text-[#4B5E5C] hover:text-[#0E7C7B] hover:bg-white cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeExercise(ex.id)}
                            aria-label={`Verwijder opgave ${index + 1}`}
                            className="p-1.5 rounded-md text-[#4B5E5C] hover:text-[#B91C1C] hover:bg-white cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </div>

        {/* Rechterkolom (sticky): Live QR-code & Deelknoppen */}
        <aside className="lg:col-span-5 lg:sticky lg:top-22 space-y-5">
          <section className="bg-white rounded-2xl border border-[#D9E2DF] p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#142221]">
                Direct delen met leerlingen
              </h2>
              <QrCode className="w-5 h-5 text-[#0E7C7B]" aria-hidden="true" />
            </div>

            {!currentSet ? (
              <div className="rounded-xl bg-[#F6F8F7] border border-[#D9E2DF] p-6 text-center space-y-2">
                <QrCode className="w-10 h-10 text-[#526664] mx-auto" aria-hidden="true" />
                <p className="text-sm font-semibold text-[#142221]">
                  Zodra je minimaal 1 opgave hebt, verschijnt hier je QR-code
                </p>
                <p className="text-xs text-[#4B5E5C]">
                  Je kunt daarna de link kopiëren voor Magister/Teams of de QR-code groot op het
                  digibord tonen.
                </p>
              </div>
            ) : (
              <>
                {/* QR-code weergave */}
                {qrReadiness === 'too-long' ? (
                  <div
                    role="status"
                    className="rounded-xl bg-[#FFF8E6] border border-[#D99B00] text-[#734A00] p-4 text-sm space-y-1.5"
                  >
                    <p className="font-semibold">Te veel tekst voor een scanbare QR-code</p>
                    <p className="text-xs leading-relaxed">
                      De klikbare deellink hieronder werkt wel gewoon. Wil je een QR-code laten
                      scannen? Splits de opgaven dan op in twee kortere sets (bijv. 6–10 sommen per
                      set) of kort de uitwerkingen iets in.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center bg-[#F6F8F7] border border-[#D9E2DF] rounded-xl p-5">
                    {qrDataUrl ? (
                      <img
                        src={qrDataUrl}
                        alt={`QR-code voor oefenset ${currentSet.title}`}
                        className="w-56 h-56 rounded-lg bg-white p-2 border border-[#D9E2DF]"
                      />
                    ) : (
                      <div className="w-56 h-56 rounded-lg bg-white border border-[#D9E2DF] flex items-center justify-center text-xs text-[#4B5E5C]">
                        QR-code maken...
                      </div>
                    )}

                    <p
                      className={`text-xs font-medium mt-3 text-center ${
                        qrReadiness === 'good' ? 'text-[#3E6F18]' : 'text-[#734A00]'
                      }`}
                    >
                      {qrReadiness === 'good'
                        ? 'Klaar om te scannen op digibord, laptop of op papier'
                        : 'Grote set: goed te scannen op een groot scherm; voor op papier liever splitsen'}
                    </p>
                  </div>
                )}

                {/* Actieknoppen */}
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl text-white bg-[#0E7C7B] hover:bg-[#0A6362] transition-colors cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4" aria-hidden="true" />
                        <span>Deellink gekopieerd!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" aria-hidden="true" />
                        <span>Kopieer deellink (Magister / Teams)</span>
                      </>
                    )}
                  </button>

                  {qrDataUrl && (
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setBoardModalOpen(true)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs sm:text-sm font-semibold rounded-xl border border-[#0E7C7B] bg-[#E6F4F3] text-[#0A6362] hover:bg-[#D5ECEA] transition-colors cursor-pointer"
                      >
                        <Maximize2 className="w-4 h-4" aria-hidden="true" />
                        <span>Groot op digibord</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleDownloadQrPng}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs sm:text-sm font-medium rounded-xl border border-[#D9E2DF] bg-white text-[#142221] hover:border-[#0E7C7B] transition-colors cursor-pointer"
                      >
                        <Download className="w-4 h-4" aria-hidden="true" />
                        <span>Download PNG</span>
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => onPreviewAsStudent(currentSet, shareUrl)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-xl border border-[#D9E2DF] bg-[#F6F8F7] text-[#142221] hover:border-[#0E7C7B] hover:bg-white transition-colors cursor-pointer"
                  >
                    <ExternalLink className="w-4 h-4 text-[#0E7C7B]" aria-hidden="true" />
                    <span>Test eerst zelf als leerling</span>
                  </button>
                </div>

                {/* Korte uitleg over privacy & onderhoud */}
                <p className="text-xs text-[#4B5E5C] leading-relaxed pt-3 border-t border-[#EEF3F1]">
                  Tip: bewaar je Excel-bestand als je deze set volgend schooljaar opnieuw wilt
                  gebruiken of aanpassen. De app zelf slaat niets op.
                </p>
              </>
            )}
          </section>
        </aside>
      </div>

      {/* Digibord-modal: extra grote QR-code voor de klas */}
      {boardModalOpen && currentSet && qrLargeDataUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`QR-code op digibord voor ${currentSet.title}`}
          className="fixed inset-0 z-50 bg-[#142221]/80 backdrop-blur-xs flex items-center justify-center p-4 sm:p-8"
          onClick={() => setBoardModalOpen(false)}
        >
          <div
            className="bg-white rounded-3xl border border-[#D9E2DF] max-w-xl w-full p-6 sm:p-10 text-center space-y-5 relative shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setBoardModalOpen(false)}
              aria-label="Sluit digibordweergave"
              className="absolute top-4 right-4 w-10 h-10 rounded-xl border border-[#D9E2DF] text-[#4B5E5C] hover:text-[#142221] hover:bg-[#EEF3F1] inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>

            <div>
              <p className="text-xs sm:text-sm font-semibold text-[#0E7C7B]">
                Zeven Linden Rekenkaart
                {currentSet.teacher ? ` · ${currentSet.teacher}` : ''}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#142221] mt-1">
                {currentSet.title}
              </h2>
            </div>

            <img
              src={qrLargeDataUrl}
              alt={`Grote QR-code voor ${currentSet.title}`}
              className="w-72 h-72 sm:w-96 sm:h-96 mx-auto rounded-2xl border border-[#D9E2DF] p-3 bg-white"
            />

            <p className="text-sm sm:text-base text-[#4B5E5C]">
              Scan de QR-code met je camera om direct te starten met de{' '}
              <strong className="font-semibold text-[#142221]">
                {currentSet.exercises.length}{' '}
                {currentSet.exercises.length === 1 ? 'extra opgave' : 'extra opgaven'}
              </strong>
              .
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
