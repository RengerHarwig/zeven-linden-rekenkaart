import { useEffect, useState } from 'react';
import { Menu, Search, X } from 'lucide-react';
import { CardId } from '../types/rekenkaart';

interface HeaderProps {
  activeCard: CardId | null;
  onGoHome: () => void;
  onSelectCard: (id: CardId) => void;
  onOpenFinder: () => void;
}

export function Header({ activeCard, onGoHome, onSelectCard, onOpenFinder }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const isVerhoudingen = activeCard === 1 || activeCard === 2 || activeCard === 8;
  const isRekenvolgorde = activeCard === 3;
  const isBreuken = activeCard === 4 || activeCard === 5 || activeCard === 6;
  const isMetriek = activeCard === 7;

  const navItems: { label: string; active: boolean; action: () => void }[] = [
    { label: 'Overzicht', active: activeCard === null, action: onGoHome },
    { label: 'Verhoudingen', active: isVerhoudingen, action: () => onSelectCard(1) },
    { label: 'Rekenvolgorde', active: isRekenvolgorde, action: () => onSelectCard(3) },
    { label: 'Breuken', active: isBreuken, action: () => onSelectCard(4) },
    { label: 'Metriek stelsel', active: isMetriek, action: () => onSelectCard(7) },
  ];

  const handleMobileNav = (action: () => void) => {
    action();
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 bg-[#0f172a]/95 backdrop-blur-sm border-b border-slate-800">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={onGoHome}
          className="font-display text-lg font-bold tracking-tight text-white hover:text-[#5EEAD4] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Zeven Linden Rekenkaart
        </button>

        {/* Zone 2: 5 concise single-line text navigation links */}
        <nav
          aria-label="Hoofdnavigatie"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.action}
              aria-current={item.active ? 'page' : undefined}
              className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                item.active
                  ? 'text-[#5EEAD4] border-[#2DD4BF] font-semibold'
                  : 'text-slate-300 border-transparent hover:text-white hover:border-slate-600'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: 1 primary action (plus mobile menu trigger on small screens) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenFinder}
            title="Snel kiezen (Ctrl+K)"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0E7C7B] hover:bg-[#119998] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            <span>Snel kiezen</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Menu sluiten' : 'Menu openen'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-700 text-slate-100 hover:bg-slate-800 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobiele navigatie"
          className="md:hidden border-t border-slate-800 bg-[#0f172a] px-4 py-3 flex flex-col gap-1"
        >
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => handleMobileNav(item.action)}
              aria-current={item.active ? 'page' : undefined}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                item.active
                  ? 'bg-slate-800 text-[#5EEAD4] font-semibold'
                  : 'text-slate-200 hover:bg-slate-800/70 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      )}
    </header>
  );
}
