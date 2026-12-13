import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { REKENKAARTEN } from '../data/cards';
import { CardId } from '../types/rekenkaart';

interface QuickFinderModalProps {
  open: boolean;
  onClose: () => void;
  onSelectCard: (id: CardId) => void;
}

const QUICK_PROMPTS = [
  { label: 'm/s naar km/uur', cardId: 8 as CardId },
  { label: 'liter naar cm³', cardId: 7 as CardId },
  { label: 'breuken delen', cardId: 6 as CardId },
  { label: 'haakjes & kwadraat', cardId: 3 as CardId },
  { label: 'rekenen via 1', cardId: 1 as CardId },
];

export function QuickFinderModal({ open, onClose, onSelectCard }: QuickFinderModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    setQuery('');
    const timer = setTimeout(() => inputRef.current?.focus(), 30);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [open, onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return REKENKAARTEN;
    return REKENKAARTEN.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q) ||
        c.coreRule.toLowerCase().includes(q) ||
        c.numberLabel.includes(q) ||
        c.keywords.some((k) => k.toLowerCase().includes(q))
    );
  }, [query]);

  if (!open) return null;

  const choose = (id: CardId) => {
    onSelectCard(id);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#142221]/45 backdrop-blur-[2px] p-4 sm:pt-20"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-finder-title"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-xl bg-white rounded-xl border border-[#D9E2DF] shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#D9E2DF]">
          <Search className="w-5 h-5 text-[#0E7C7B] shrink-0" aria-hidden="true" />
          <label htmlFor="quick-finder-input" id="quick-finder-title" className="sr-only">
            Zoek een rekenonderdeel
          </label>
          <input
            ref={inputRef}
            id="quick-finder-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && filtered.length > 0) {
                e.preventDefault();
                choose(filtered[0].id);
              }
            }}
            placeholder="Wat wil je uitrekenen? Bijv. km/u, breuk delen, liter, haakjes..."
            className="w-full text-sm sm:text-base text-[#142221] placeholder:text-[#526664] bg-transparent outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Sluiten"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#4B5E5C] hover:bg-[#EEF3F1] hover:text-[#142221] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 py-3 bg-[#F6F8F7] border-b border-[#D9E2DF]">
          <p className="text-xs font-medium text-[#4B5E5C] mb-2">Veelgezocht</p>
          <div className="flex flex-wrap gap-2">
            {QUICK_PROMPTS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => choose(item.cardId)}
                className="px-3 py-1.5 text-xs font-medium text-[#142221] bg-white border border-[#D9E2DF] hover:border-[#0E7C7B] hover:text-[#0E7C7B] rounded-lg transition-colors cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-[#EEF3F1]">
          {filtered.length === 0 ? (
            <div className="px-5 py-8 text-center">
              <p className="text-sm font-medium text-[#142221]">Geen kaart gevonden voor “{query}”.</p>
              <p className="text-xs text-[#4B5E5C] mt-1">
                Probeer een term zoals verhoudingstabel, breuken, metriek of snelheid.
              </p>
            </div>
          ) : (
            filtered.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => choose(card.id)}
                className="w-full text-left px-5 py-3.5 hover:bg-[#F6F8F7] transition-colors flex items-center justify-between gap-4 cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-xs text-[#4B5E5C] flex items-center gap-1.5">
                    <span className="math-num font-semibold text-[#0E7C7B]">Kaart {card.numberLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{card.categoryLabel}</span>
                  </div>
                  <div className="text-sm font-semibold text-[#142221] mt-0.5 truncate">{card.title}</div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#0E7C7B] shrink-0" aria-hidden="true" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
