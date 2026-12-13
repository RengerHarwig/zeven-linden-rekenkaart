import { useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Type } from 'lucide-react';
import { getCardMeta, REKENKAARTEN } from '../data/cards';
import { getExercisesForCard } from '../data/exercises';
import { CardId, WorkspaceTab } from '../types/rekenkaart';
import { PracticePanel } from './PracticePanel';
import { BreukenDelenModule } from './modules/BreukenDelenModule';
import { BreukenOptellenModule } from './modules/BreukenOptellenModule';
import { BreukenVermenigvuldigenModule } from './modules/BreukenVermenigvuldigenModule';
import { MetriekModule } from './modules/MetriekModule';
import { RekenvolgordeModule } from './modules/RekenvolgordeModule';
import { SamengesteldModule } from './modules/SamengesteldModule';
import { SnelheidModule } from './modules/SnelheidModule';
import { VerhoudingstabelModule } from './modules/VerhoudingstabelModule';

interface CardWorkspaceProps {
  cardId: CardId;
  onSelectCard: (id: CardId) => void;
  onGoHome: () => void;
  largeText: boolean;
  onToggleLargeText: () => void;
  solvedIds: string[];
  onMarkSolved: (exerciseId: string) => void;
}

export function CardWorkspace({
  cardId,
  onSelectCard,
  onGoHome,
  largeText,
  onToggleLargeText,
  solvedIds,
  onMarkSolved,
}: CardWorkspaceProps) {
  const [tab, setTab] = useState<WorkspaceTab>('uitleg');
  const meta = getCardMeta(cardId);
  const cardExercises = getExercisesForCard(cardId);
  const cardSolvedCount = cardExercises.filter((ex) => solvedIds.includes(ex.id)).length;

  const prevId = cardId > 1 ? ((cardId - 1) as CardId) : null;
  const nextId = cardId < 8 ? ((cardId + 1) as CardId) : null;

  const switchCard = (id: CardId) => {
    setTab('uitleg');
    onSelectCard(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderModule = () => {
    if (tab === 'oefenen') {
      return (
        <PracticePanel
          key={cardId}
          cardId={cardId}
          solvedIds={solvedIds}
          onMarkSolved={onMarkSolved}
        />
      );
    }

    switch (cardId) {
      case 1:
        return <VerhoudingstabelModule key={cardId} tab={tab} />;
      case 2:
        return <SamengesteldModule key={cardId} tab={tab} />;
      case 3:
        return <RekenvolgordeModule key={cardId} tab={tab} />;
      case 4:
        return <BreukenOptellenModule key={cardId} tab={tab} />;
      case 5:
        return <BreukenVermenigvuldigenModule key={cardId} tab={tab} />;
      case 6:
        return <BreukenDelenModule key={cardId} tab={tab} />;
      case 7:
        return <MetriekModule key={cardId} tab={tab} />;
      case 8:
        return <SnelheidModule key={cardId} tab={tab} />;
    }
  };

  return (
    <main id="hoofdinhoud" tabIndex={-1} className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 outline-none">
      {/* Bovenste balk: terug + snelle kaartkiezer 1 t/m 8 */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <button
          type="button"
          onClick={onGoHome}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-200 hover:text-[#5EEAD4] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Alle 8 kaarten</span>
        </button>

        <div className="flex items-center gap-2 overflow-x-auto">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-800 border border-slate-700/80 rounded-lg">
            {REKENKAARTEN.map((c) => {
              const active = c.id === cardId;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => switchCard(c.id)}
                  title={`${c.numberLabel}. ${c.title}`}
                  aria-label={`Kaart ${c.id}: ${c.title}`}
                  aria-current={active ? 'page' : undefined}
                  className={`min-w-9 h-9 math-num text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0E7C7B] text-white'
                      : 'text-slate-200 hover:bg-slate-700 hover:text-white'
                  }`}
                >
                  {c.id}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onToggleLargeText}
            aria-pressed={largeText}
            title="Grotere tekst aan of uit"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              largeText
                ? 'bg-[#0E7C7B] border-[#2DD4BF] text-white'
                : 'bg-slate-800 border-slate-700 text-slate-100 hover:border-[#2DD4BF]'
            }`}
          >
            <Type className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{largeText ? 'Grotere tekst: aan' : 'Grotere tekst'}</span>
          </button>
        </div>
      </div>

      {/* Titelblok + Mode-schakelaar (Uitleg / Zelf proberen / Oefenen per vak) */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 mb-6 border-b border-slate-800">
        <div>
          <p className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
            <span className="math-num font-semibold text-[#5EEAD4]">Kaart {meta.numberLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{meta.categoryLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{meta.stepCount} stappen</span>
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white mt-1">
            {meta.title}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 mt-1.5 max-w-2xl">{meta.summary}</p>
        </div>

        <div
          role="tablist"
          aria-label="Kies leerlaag"
          className="inline-flex flex-wrap p-1 bg-slate-800 border border-slate-700/80 rounded-lg self-start lg:self-auto shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'uitleg'}
            onClick={() => setTab('uitleg')}
            className={`px-3.5 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'uitleg'
                ? 'bg-white text-[#142221] shadow-xs'
                : 'text-slate-200 hover:text-white'
            }`}
          >
            Stap-voor-stap uitleg
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'proberen'}
            onClick={() => setTab('proberen')}
            className={`px-3.5 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'proberen'
                ? 'bg-white text-[#142221] shadow-xs'
                : 'text-slate-200 hover:text-white'
            }`}
          >
            Zelf proberen
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'oefenen'}
            onClick={() => setTab('oefenen')}
            className={`px-3.5 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
              tab === 'oefenen'
                ? 'bg-white text-[#142221] shadow-xs'
                : 'text-slate-200 hover:text-white'
            }`}
          >
            <span>Oefenen per vak</span>
            <span
              className={`math-num text-xs font-semibold ${
                tab === 'oefenen'
                  ? cardSolvedCount === cardExercises.length
                    ? 'text-[#3E6F18]'
                    : 'text-[#0E7C7B]'
                  : cardSolvedCount === cardExercises.length
                    ? 'text-[#A3E635]'
                    : 'text-[#5EEAD4]'
              }`}
            >
              {cardSolvedCount}/{cardExercises.length}
            </span>
          </button>
        </div>
      </div>

      {/* Actieve rekenmodule of oefenomgeving */}
      {renderModule()}

      {/* Vorige / volgende kaart navigatie */}
      <nav
        aria-label="Vorige en volgende rekenkaart"
        className="mt-10 pt-6 border-t border-slate-800 flex items-center justify-between gap-4"
      >
        {prevId ? (
          <button
            type="button"
            onClick={() => switchCard(prevId)}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-200 hover:text-[#5EEAD4] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            <span>
              {getCardMeta(prevId).numberLabel}. {getCardMeta(prevId).shortTitle}
            </span>
          </button>
        ) : (
          <div />
        )}

        {nextId ? (
          <button
            type="button"
            onClick={() => switchCard(nextId)}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-200 hover:text-[#5EEAD4] transition-colors cursor-pointer"
          >
            <span>
              {getCardMeta(nextId).numberLabel}. {getCardMeta(nextId).shortTitle}
            </span>
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onGoHome}
            className="text-sm font-medium text-[#5EEAD4] hover:underline cursor-pointer"
          >
            Terug naar overzicht
          </button>
        )}
      </nav>
    </main>
  );
}
