import { useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, QrCode, X } from 'lucide-react';
import { CardWorkspace } from './components/CardWorkspace';
import { Header } from './components/Header';
import { OverviewPage } from './components/OverviewPage';
import { QuickFinderModal } from './components/QuickFinderModal';
import { TeacherSetPracticePage } from './components/TeacherSetPracticePage';
import { TeacherToolPage } from './components/TeacherToolPage';
import { CardId } from './types/rekenkaart';
import { TeacherExerciseSet } from './types/teacherSet';
import { clearSolvedIds, loadSolvedIds, saveSolvedIds } from './utils/progress';
import {
  clearTeacherTokenFromUrl,
  decodeTeacherSet,
  readTeacherTokenFromLocation,
} from './utils/teacherSetCodec';

const STORAGE_TEXT_SCALE_KEY = 'zlc_rekenkaart_large_text';
const SESSION_TEACHER_PREFIX = 'zlc_teacher_set_solved_';

type AppView = 'home' | 'card' | 'teacher-tool' | 'teacher-set';

function loadSessionTeacherSolved(key: string): string[] {
  try {
    const raw = window.sessionStorage.getItem(`${SESSION_TEACHER_PREFIX}${key}`);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveSessionTeacherSolved(key: string, ids: string[]): void {
  try {
    window.sessionStorage.setItem(`${SESSION_TEACHER_PREFIX}${key}`, JSON.stringify(ids));
  } catch {
    // Negeer opslagfouten in private browsing
  }
}

function detectEmbeddedIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    // Cross-origin melding op window.top betekent dat de app in een iframe draait
    return true;
  }
}

export default function App() {
  const [isEmbedded] = useState<boolean>(() => detectEmbeddedIframe());
  const [view, setView] = useState<AppView>('home');
  const [activeCard, setActiveCard] = useState<CardId | null>(null);
  const [finderOpen, setFinderOpen] = useState(false);
  const [solvedIds, setSolvedIds] = useState<string[]>(() => loadSolvedIds());

  // Gedeelde docenten-oefenset (via URL-hash #docent=... of voorbeeldweergave vanuit docententool)
  const [activeTeacherSet, setActiveTeacherSet] = useState<TeacherExerciseSet | null>(null);
  const [teacherSetKey, setTeacherSetKey] = useState<string>('');
  const [teacherSetSolvedIds, setTeacherSetSolvedIds] = useState<string[]>([]);
  const [teacherLinkError, setTeacherLinkError] = useState<string | null>(null);
  const [isTeacherPreview, setIsTeacherPreview] = useState(false);
  const [hasVisitedTeacherTool, setHasVisitedTeacherTool] = useState(false);

  const [largeText, setLargeText] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(STORAGE_TEXT_SCALE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  // Lees eventuele #docent=... of ?docent=... bij openen van de pagina en bij hash-wijzigingen
  useEffect(() => {
    const applyFromLocation = () => {
      const token = readTeacherTokenFromLocation();
      if (!token) return;

      const decoded = decodeTeacherSet(token);
      if (decoded.set) {
        const storageKey = token.slice(0, 32);
        setActiveTeacherSet(decoded.set);
        setTeacherSetKey(storageKey);
        setTeacherSetSolvedIds(loadSessionTeacherSolved(storageKey));
        setTeacherLinkError(null);
        setIsTeacherPreview(false);
        setActiveCard(null);
        setView('teacher-set');
        window.scrollTo({ top: 0, behavior: 'auto' });
      } else if (decoded.error) {
        setTeacherLinkError(decoded.error);
        setActiveTeacherSet(null);
        setView('home');
      }
    };

    applyFromLocation();
    window.addEventListener('hashchange', applyFromLocation);
    return () => window.removeEventListener('hashchange', applyFromLocation);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.textScale = largeText ? 'large' : 'normal';
    try {
      window.localStorage.setItem(STORAGE_TEXT_SCALE_KEY, String(largeText));
    } catch {
      // Negeer opslagfouten in private browsing
    }
  }, [largeText]);

  useEffect(() => {
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setFinderOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, []);

  const handleMarkSolved = (exerciseId: string) => {
    setSolvedIds((prev) => {
      if (prev.includes(exerciseId)) return prev;
      const next = [...prev, exerciseId];
      saveSolvedIds(next);
      return next;
    });
  };

  const handleMarkTeacherSolved = (exerciseId: string) => {
    setTeacherSetSolvedIds((prev) => {
      if (prev.includes(exerciseId)) return prev;
      const next = [...prev, exerciseId];
      if (teacherSetKey && !isTeacherPreview) {
        saveSessionTeacherSolved(teacherSetKey, next);
      }
      return next;
    });
  };

  const handleResetProgress = () => {
    clearSolvedIds();
    setSolvedIds([]);
  };

  const handleSelectCard = (id: CardId) => {
    setActiveCard(id);
    setView('card');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoHome = () => {
    setActiveCard(null);
    setView('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenTeacherTool = () => {
    setHasVisitedTeacherTool(true);
    setActiveCard(null);
    setView('teacher-tool');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePreviewTeacherSet = (set: TeacherExerciseSet) => {
    setActiveTeacherSet(set);
    setTeacherSetKey('preview');
    setTeacherSetSolvedIds([]);
    setIsTeacherPreview(true);
    setActiveCard(null);
    setView('teacher-set');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExitTeacherSet = () => {
    setActiveTeacherSet(null);
    setTeacherSetKey('');
    setTeacherSetSolvedIds([]);
    setIsTeacherPreview(false);
    clearTeacherTokenFromUrl();
    setActiveCard(null);
    setView('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const headerActiveCard: CardId | null = view === 'card' ? activeCard : null;
  const showTeacherReturnBar = activeTeacherSet !== null && view !== 'teacher-set';

  return (
    <div
      className={`${
        isEmbedded ? '' : 'min-h-screen '
      }flex flex-col bg-[#F6F8F7] text-[#142221]`}
    >
      <a
        href="#hoofdinhoud"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#0E7C7B] focus:text-white focus:rounded-lg focus:text-sm focus:font-semibold focus:shadow-lg"
      >
        Ga direct naar de inhoud
      </a>

      <Header
        activeCard={headerActiveCard}
        onGoHome={handleGoHome}
        onSelectCard={handleSelectCard}
        onOpenFinder={() => setFinderOpen(true)}
      />

      {/* Terugkeerbalk als een leerling vanuit een docentenset even een rekenkaart bekijkt */}
      {showTeacherReturnBar && activeTeacherSet && (
        <div className="bg-[#E6F4F3] border-b border-[#0E7C7B]/30">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-[#142221]">
              <span className="font-semibold text-[#0A6362]">Oefenset actief:</span>{' '}
              {activeTeacherSet.title}{' '}
              <span className="math-num text-[#4B5E5C]">
                ({teacherSetSolvedIds.length}/{activeTeacherSet.exercises.length} opgelost)
              </span>
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveCard(null);
                  setView('teacher-set');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0E7C7B] hover:bg-[#0A6362] rounded-lg cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Terug naar extra opgaven</span>
              </button>
              <button
                type="button"
                onClick={handleExitTeacherSet}
                aria-label="Sluit tijdelijke oefenset"
                className="p-1.5 rounded-lg text-[#4B5E5C] hover:text-[#142221] hover:bg-white/60 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Melding bij ongeldige of afgebroken deellink */}
      {teacherLinkError && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 w-full">
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl bg-[#FFF8E6] border border-[#D99B00] text-[#734A00] p-4 flex items-start justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 text-sm">
              <AlertCircle className="w-5 h-5 text-[#B47800] shrink-0 mt-0.5" aria-hidden="true" />
              <p>{teacherLinkError}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setTeacherLinkError(null);
                clearTeacherTokenFromUrl();
              }}
              aria-label="Sluit melding"
              className="p-1 rounded-md text-[#734A00] hover:bg-[#734A00]/10 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <div className={isEmbedded ? undefined : 'flex-1'}>
        {/* Bewaar docententool-concept tijdens voorbeeldweergave voor leerling */}
        {hasVisitedTeacherTool && (
          <div className={view === 'teacher-tool' ? undefined : 'hidden'}>
            <TeacherToolPage
              onGoHome={handleGoHome}
              onPreviewAsStudent={(set) => handlePreviewTeacherSet(set)}
            />
          </div>
        )}

        {view === 'home' && (
          <OverviewPage
            onSelectCard={handleSelectCard}
            largeText={largeText}
            onToggleLargeText={() => setLargeText((prev) => !prev)}
            solvedIds={solvedIds}
            onResetProgress={handleResetProgress}
            onOpenTeacherTool={handleOpenTeacherTool}
          />
        )}

        {view === 'card' && activeCard !== null && (
          <CardWorkspace
            cardId={activeCard}
            onSelectCard={handleSelectCard}
            onGoHome={handleGoHome}
            largeText={largeText}
            onToggleLargeText={() => setLargeText((prev) => !prev)}
            solvedIds={solvedIds}
            onMarkSolved={handleMarkSolved}
          />
        )}

        {view === 'teacher-set' && activeTeacherSet && (
          <TeacherSetPracticePage
            teacherSet={activeTeacherSet}
            solvedIds={teacherSetSolvedIds}
            onMarkSolved={handleMarkTeacherSolved}
            onOpenCardHelp={handleSelectCard}
            onExitSet={handleExitTeacherSet}
            isPreviewFromTeacher={isTeacherPreview}
            onBackToTeacherTool={() => {
              setView('teacher-tool');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
      </div>

      <footer
        className={`border-t border-[#D9E2DF] bg-white ${isEmbedded ? 'mt-4' : 'mt-12'}`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#4B5E5C]">
          <span>Zeven Linden College · Digitale Rekenkaart (vmbo · mavo · havo · atheneum)</span>
          <div className="flex flex-wrap items-center gap-4">
            <span>Alle 8 onderdelen · Universele aanpak</span>
            <button
              type="button"
              onClick={handleOpenTeacherTool}
              className="inline-flex items-center gap-1.5 font-semibold text-[#0E7C7B] hover:text-[#0A6362] underline underline-offset-4 cursor-pointer"
            >
              <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Voor docenten: extra opgaven & QR-code</span>
            </button>
          </div>
        </div>
      </footer>

      <QuickFinderModal
        open={finderOpen}
        onClose={() => setFinderOpen(false)}
        onSelectCard={handleSelectCard}
      />
    </div>
  );
}
