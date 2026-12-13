import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, QrCode, RotateCcw, Search, Type } from 'lucide-react';
import { REKENKAARTEN } from '../data/cards';
import { EXERCISES, getExercisesForCard } from '../data/exercises';
import { CardCategory, CardId } from '../types/rekenkaart';

interface OverviewPageProps {
  onSelectCard: (id: CardId) => void;
  largeText: boolean;
  onToggleLargeText: () => void;
  solvedIds: string[];
  onResetProgress: () => void;
  onOpenTeacherTool: () => void;
}

type FilterOption = 'alle' | CardCategory;

const FILTERS: { id: FilterOption; label: string }[] = [
  { id: 'alle', label: 'Alle 8 kaarten' },
  { id: 'verhoudingen', label: 'Verhoudingen & snelheid' },
  { id: 'breuken', label: 'Breuken' },
  { id: 'regels', label: 'Rekenvolgorde & metriek' },
];

export function OverviewPage({
  onSelectCard,
  largeText,
  onToggleLargeText,
  solvedIds,
  onResetProgress,
  onOpenTeacherTool,
}: OverviewPageProps) {
  const [filter, setFilter] = useState<FilterOption>('alle');
  const [search, setSearch] = useState('');
  const [confirmingReset, setConfirmingReset] = useState(false);

  const solvedSet = useMemo(() => new Set(solvedIds), [solvedIds]);
  const totalExercises = EXERCISES.length;
  const totalSolved = useMemo(
    () => EXERCISES.filter((ex) => solvedSet.has(ex.id)).length,
    [solvedSet]
  );
  const overallPercent =
    totalExercises > 0 ? Math.round((totalSolved / totalExercises) * 100) : 0;

  const cards = useMemo(() => {
    const q = search.trim().toLowerCase();
    return REKENKAARTEN.filter((card) => {
      if (filter !== 'alle' && card.category !== filter) return false;
      if (!q) return true;
      return (
        card.title.toLowerCase().includes(q) ||
        card.summary.toLowerCase().includes(q) ||
        card.coreRule.toLowerCase().includes(q) ||
        card.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [filter, search]);

  return (
    <main id="hoofdinhoud" tabIndex={-1} className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 outline-none">
      {/* Compacte, rustige intro in Zeven Linden stijl */}
      <section className="bg-white rounded-2xl border border-[#D9E2DF] p-6 sm:p-10 mb-6">
        <div className="grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8">
            <p className="text-xs sm:text-sm font-medium text-[#3E6F18] mb-3">
              Zeven Linden College · vmbo · mavo · havo · atheneum
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#142221] leading-tight">
              Eén vaste rekenaanpak voor alle vakken
            </h1>
            <p className="text-[#4B5E5C] text-base leading-relaxed mt-3 max-w-2xl">
              Kies een van de acht rekenkaarten hieronder. Je doorloopt eerst stap voor stap de
              methode, probeert zelf opgaven uit en oefent daarna met sommen uit wiskunde,
              economie, natuurkunde en scheikunde.
            </p>
          </div>

          <div className="lg:col-span-4 bg-[#F6F8F7] rounded-xl border border-[#D9E2DF] p-5">
            <p className="text-sm font-semibold text-[#142221] mb-3">Waar heb je nu hulp bij nodig?</p>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#4B5E5C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Zoek in de rekenkaart"
                placeholder="Bijv. m/s, liter, breuk delen..."
                className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-[#D9E2DF] rounded-lg text-[#142221] placeholder:text-[#526664] focus:border-[#0E7C7B] outline-none"
              />
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-1.5 mt-3 text-xs text-[#4B5E5C]">
              <button
                type="button"
                onClick={() => onSelectCard(1)}
                className="hover:text-[#0E7C7B] underline underline-offset-4 cursor-pointer"
              >
                Via 1 rekenen
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onSelectCard(7)}
                className="hover:text-[#0E7C7B] underline underline-offset-4 cursor-pointer"
              >
                dm³ naar liter
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onSelectCard(8)}
                className="hover:text-[#0E7C7B] underline underline-offset-4 cursor-pointer"
              >
                m/s naar km/u
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Lokale voortgangsbalk (zonder inloggen) */}
      <section
        aria-label="Jouw oefenvoortgang"
        className="bg-white rounded-xl border border-[#D9E2DF] px-5 py-4 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-semibold text-[#142221]">
              Jouw oefenvoortgang{' '}
              <span className="font-normal text-[#4B5E5C]">(opgeslagen op dit apparaat)</span>
            </span>
            <span className="math-num font-semibold text-[#3E6F18]">
              {totalSolved} van {totalExercises} vakopgaven opgelost
            </span>
          </div>
          <div
            className="w-full h-2 bg-[#EEF3F1] rounded-full overflow-hidden mt-2"
            role="progressbar"
            aria-valuenow={totalSolved}
            aria-valuemin={0}
            aria-valuemax={totalExercises}
            aria-label="Totale voortgang van alle vakopgaven"
          >
            <div
              className="h-full bg-[#68A832] transition-all duration-300"
              style={{ width: `${overallPercent}%` }}
            />
          </div>
        </div>

        {totalSolved > 0 && (
          <div className="shrink-0">
            {confirmingReset ? (
              <div className="inline-flex items-center gap-2 text-xs">
                <span className="text-[#4B5E5C] font-medium">Zeker weten?</span>
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmingReset(false);
                  }}
                  className="px-2.5 py-1.5 font-semibold text-white bg-[#C53030] hover:bg-[#9B2C2C] rounded-md cursor-pointer"
                >
                  Ja, wis alles
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className="px-2.5 py-1.5 font-medium text-[#4B5E5C] hover:text-[#142221] bg-[#EEF3F1] rounded-md cursor-pointer"
                >
                  Annuleer
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingReset(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#4B5E5C] hover:text-[#142221] border border-[#D9E2DF] hover:border-[#4B5E5C] rounded-lg transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Voortgang wissen</span>
              </button>
            )}
          </div>
        )}
      </section>

      {/* Filterbalk & toegankelijke leesgrootte */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div
          role="tablist"
          aria-label="Filter rekenkaarten op onderwerp"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-800 border border-slate-700/80 rounded-lg self-start"
        >
          {FILTERS.map((item) => {
            const active = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(item.id)}
                className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-[#142221] shadow-xs'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onToggleLargeText}
          aria-pressed={largeText}
          className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer ${
            largeText
              ? 'bg-[#0E7C7B] border-[#2DD4BF] text-white'
              : 'bg-slate-800 border-slate-700 text-slate-100 hover:border-[#2DD4BF]'
          }`}
        >
          <Type className="w-4 h-4" aria-hidden="true" />
          <span>{largeText ? 'Grotere tekst: aan' : 'Grotere tekst'}</span>
        </button>
      </div>

      {/* Overzicht van de 8 kaarten */}
      {cards.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#D9E2DF] p-10 text-center">
          <p className="text-base font-semibold text-[#142221]">
            Geen rekenkaart gevonden voor “{search}”.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setFilter('alle');
            }}
            className="mt-4 px-4 py-2 text-sm font-medium text-white bg-[#0E7C7B] hover:bg-[#0A6362] rounded-lg cursor-pointer"
          >
            Toon alle 8 kaarten
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-5">
          {cards.map((card) => {
            const cardExs = getExercisesForCard(card.id);
            const cardSolved = cardExs.filter((ex) => solvedSet.has(ex.id)).length;
            const allDone = cardExs.length > 0 && cardSolved === cardExs.length;

            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onSelectCard(card.id)}
                className="group text-left bg-white rounded-xl border border-[#D9E2DF] hover:border-[#0E7C7B] p-6 transition-all hover:shadow-sm flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B5E5C]">
                    <span className="math-num font-semibold text-[#0E7C7B]">
                      Kaart {card.numberLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{card.categoryLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`math-num inline-flex items-center gap-1 ${
                        allDone ? 'font-semibold text-[#3E6F18]' : ''
                      }`}
                    >
                      {allDone && <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />}
                      {cardSolved}/{cardExs.length} opgaven
                    </span>
                  </div>

                  <h2 className="font-display text-lg sm:text-xl font-bold text-[#142221] group-hover:text-[#0E7C7B] transition-colors mt-2">
                    {card.title}
                  </h2>

                  <p className="text-sm text-[#4B5E5C] leading-relaxed mt-2">{card.summary}</p>
                </div>

                <div className="pt-4 border-t border-[#EEF3F1] flex items-center justify-between gap-4">
                  <span className="text-xs text-[#4B5E5C] truncate">
                    Uitleg · Zelf proberen · {cardExs.length} vakopgaven
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E7C7B] whitespace-nowrap shrink-0">
                    Open kaart
                    <ArrowRight
                      className="w-4 h-4 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Rustig docentenblok onderaan de overzichtspagina */}
      <section
        aria-label="Voor docenten: eigen opgaven delen"
        className="mt-8 bg-white rounded-2xl border border-[#D9E2DF] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#3E6F18]">Voor docenten · Zonder account of beheer</p>
          <h2 className="font-display text-lg font-bold text-[#142221]">
            Eigen extra opgaven delen met een link of QR-code
          </h2>
          <p className="text-sm text-[#4B5E5C] max-w-2xl">
            Lees een Excel- of CSV-lijst in (of typ een paar sommen) en toon direct een QR-code op
            het digibord zodat leerlingen tijdelijk extra kunnen oefenen.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenTeacherTool}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border border-[#0E7C7B] bg-[#E6F4F3] text-[#0A6362] hover:bg-[#D5ECEA] transition-colors whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
        >
          <QrCode className="w-4 h-4" aria-hidden="true" />
          <span>Maak deellink & QR-code</span>
        </button>
      </section>
    </main>
  );
}
