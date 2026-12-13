import { ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Eye, RotateCcw } from 'lucide-react';

interface FractionProps {
  numerator: ReactNode;
  denominator: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  highlightNum?: boolean;
  highlightDen?: boolean;
  accent?: 'default' | 'teal' | 'green';
}

export function Fraction({
  numerator,
  denominator,
  size = 'md',
  highlightNum = false,
  highlightDen = false,
  accent = 'default',
}: FractionProps) {
  const textSize =
    size === 'lg'
      ? 'text-xl sm:text-2xl'
      : size === 'sm'
      ? 'text-sm'
      : 'text-base sm:text-lg';

  const colorClass =
    accent === 'teal'
      ? 'text-[#0E7C7B]'
      : accent === 'green'
      ? 'text-[#3E6F18]'
      : 'text-[#142221]';

  const barClass =
    accent === 'teal'
      ? 'bg-[#0E7C7B]'
      : accent === 'green'
      ? 'bg-[#3E6F18]'
      : 'bg-[#142221]';

  return (
    <span
      className={`inline-flex flex-col items-center justify-center align-middle math-num font-semibold leading-none mx-1 ${textSize} ${colorClass}`}
    >
      <span
        className={`px-1.5 pb-1 rounded-sm transition-colors ${
          highlightNum ? 'bg-[#E6F4F3] text-[#0A6362]' : ''
        }`}
      >
        {numerator}
      </span>
      <span className={`w-full h-[2px] ${barClass}`} aria-hidden="true" />
      <span
        className={`px-1.5 pt-1 rounded-sm transition-colors ${
          highlightDen ? 'bg-[#EEF7E6] text-[#3E6F18]' : ''
        }`}
      >
        {denominator}
      </span>
    </span>
  );
}

interface RatioArrowRowProps {
  leftLabel?: string;
  rightLabel?: string;
  position: 'top' | 'bottom';
  hasRowHeader: boolean;
  active?: boolean;
}

function RatioArrowRow({
  leftLabel,
  rightLabel,
  position,
  hasRowHeader,
  active = true,
}: RatioArrowRowProps) {
  if (!leftLabel && !rightLabel) return null;

  const isTop = position === 'top';
  const stroke = active ? '#0E7C7B' : '#B7C6C2';
  const labelColor = active ? 'text-[#0E7C7B]' : 'text-[#526664]';

  const renderArc = (label?: string) => {
    if (!label) return <div />;
    return (
      <div className="flex flex-col items-center justify-center px-1">
        {isTop && (
          <span className={`math-num text-xs sm:text-sm font-semibold mb-0.5 ${labelColor}`}>
            {label}
          </span>
        )}
        <svg
          viewBox="0 0 120 26"
          className="w-full max-w-[130px] h-6 overflow-visible"
          aria-hidden="true"
        >
          {isTop ? (
            <>
              <path
                d="M 10 22 Q 60 2 108 20"
                fill="none"
                stroke={stroke}
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <path
                d="M 101 13 L 109 20.5 L 99 22.5"
                fill="none"
                stroke={stroke}
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          ) : (
            <>
              <path
                d="M 10 4 Q 60 24 108 6"
                fill="none"
                stroke={stroke}
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <path
                d="M 101 13 L 109 5.5 L 99 3.5"
                fill="none"
                stroke={stroke}
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}
        </svg>
        {!isTop && (
          <span className={`math-num text-xs sm:text-sm font-semibold mt-0.5 ${labelColor}`}>
            {label}
          </span>
        )}
      </div>
    );
  };

  return (
    <div
      className={`grid items-center ${
        hasRowHeader ? 'grid-cols-[110px_1fr_1fr_1fr]' : 'grid-cols-3'
      }`}
    >
      {hasRowHeader && <div />}
      <div className="col-span-3 grid grid-cols-2 px-[14%]">
        {renderArc(leftLabel)}
        {renderArc(rightLabel)}
      </div>
    </div>
  );
}

export interface RatioTableProps {
  rowHeaders?: [string, string];
  topCells: [ReactNode, ReactNode, ReactNode];
  bottomCells: [ReactNode, ReactNode, ReactNode];
  topArrows?: [string?, string?];
  bottomArrows?: [string?, string?];
  highlightMiddle?: 'top' | 'bottom' | 'both' | 'none';
  highlightRight?: 'top' | 'bottom' | 'both' | 'none';
  showArrows?: boolean;
  caption?: string;
}

export function RatioTable({
  rowHeaders,
  topCells,
  bottomCells,
  topArrows,
  bottomArrows,
  highlightMiddle = 'none',
  highlightRight = 'none',
  showArrows = true,
  caption,
}: RatioTableProps) {
  const hasHeader = Boolean(rowHeaders);

  const cellHighlight = (col: 'mid' | 'right', row: 'top' | 'bottom') => {
    const mode = col === 'mid' ? highlightMiddle : highlightRight;
    if (mode === 'both' || mode === row) {
      return col === 'mid'
        ? 'bg-[#E6F4F3] text-[#0A6362] font-semibold'
        : 'bg-[#EEF7E6] text-[#3E6F18] font-semibold';
    }
    return 'bg-white text-[#142221]';
  };

  return (
    <div className="w-full overflow-x-auto">
      <div className="min-w-[420px]">
        {showArrows && topArrows && (
          <div className="mb-1">
            <RatioArrowRow
              leftLabel={topArrows[0]}
              rightLabel={topArrows[1]}
              position="top"
              hasRowHeader={hasHeader}
            />
          </div>
        )}

        <table className="w-full border-collapse border border-[#142221]/25 rounded-lg overflow-hidden text-sm sm:text-base">
          {caption && <caption className="sr-only">{caption}</caption>}
          <tbody>
            <tr className="border-b border-[#142221]/20">
              {rowHeaders && (
                <th
                  scope="row"
                  className="w-[110px] px-3 py-3.5 text-left font-semibold text-[#4B5E5C] bg-[#F6F8F7] border-r border-[#142221]/20"
                >
                  {rowHeaders[0]}
                </th>
              )}
              <td className="w-1/3 px-3 py-3.5 text-center math-num border-r border-[#142221]/15 bg-white">
                {topCells[0]}
              </td>
              <td
                className={`w-1/3 px-3 py-3.5 text-center math-num border-r border-[#142221]/15 transition-colors ${cellHighlight(
                  'mid',
                  'top'
                )}`}
              >
                {topCells[1]}
              </td>
              <td
                className={`w-1/3 px-3 py-3.5 text-center math-num transition-colors ${cellHighlight(
                  'right',
                  'top'
                )}`}
              >
                {topCells[2]}
              </td>
            </tr>
            <tr>
              {rowHeaders && (
                <th
                  scope="row"
                  className="w-[110px] px-3 py-3.5 text-left font-semibold text-[#4B5E5C] bg-[#F6F8F7] border-r border-[#142221]/20"
                >
                  {rowHeaders[1]}
                </th>
              )}
              <td className="w-1/3 px-3 py-3.5 text-center math-num border-r border-[#142221]/15 bg-white">
                {bottomCells[0]}
              </td>
              <td
                className={`w-1/3 px-3 py-3.5 text-center math-num border-r border-[#142221]/15 transition-colors ${cellHighlight(
                  'mid',
                  'bottom'
                )}`}
              >
                {bottomCells[1]}
              </td>
              <td
                className={`w-1/3 px-3 py-3.5 text-center math-num transition-colors ${cellHighlight(
                  'right',
                  'bottom'
                )}`}
              >
                {bottomCells[2]}
              </td>
            </tr>
          </tbody>
        </table>

        {showArrows && bottomArrows && (
          <div className="mt-1">
            <RatioArrowRow
              leftLabel={bottomArrows[0]}
              rightLabel={bottomArrows[1]}
              position="bottom"
              hasRowHeader={hasHeader}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export interface StepItem {
  title: string;
  description: string;
}

interface StepSidebarProps {
  steps: StepItem[];
  currentStep: number; // 0-indexed
  onChangeStep: (index: number) => void;
  coreRule: string;
  pdfCorrectionNote?: string;
}

export function StepSidebar({
  steps,
  currentStep,
  onChangeStep,
  coreRule,
  pdfCorrectionNote,
}: StepSidebarProps) {
  const isFirst = currentStep === 0;
  const isLast = currentStep === steps.length - 1;

  return (
    <aside className="flex flex-col gap-5">
      <div className="bg-white rounded-xl border border-[#D9E2DF] p-5">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h3 className="font-display text-sm font-bold text-[#142221]">
            Stappenplan ({currentStep + 1} van {steps.length})
          </h3>
          <div className="flex items-center gap-1.5">
            {!isLast && (
              <button
                type="button"
                onClick={() => onChangeStep(steps.length - 1)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#0E7C7B] hover:bg-[#E6F4F3] rounded-md transition-colors cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Alles tonen</span>
              </button>
            )}
            {currentStep > 0 && (
              <button
                type="button"
                onClick={() => onChangeStep(0)}
                aria-label="Terug naar stap 1"
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#4B5E5C] hover:bg-[#EEF3F1] rounded-md transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Opnieuw</span>
              </button>
            )}
          </div>
        </div>

        <ol className="space-y-2">
          {steps.map((step, idx) => {
            const active = idx === currentStep;
            const completed = idx < currentStep;
            return (
              <li key={step.title}>
                <button
                  type="button"
                  onClick={() => onChangeStep(idx)}
                  aria-current={active ? 'step' : undefined}
                  className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#E6F4F3] border-[#0E7C7B] text-[#142221]'
                      : completed
                      ? 'bg-[#F6F8F7] border-[#D9E2DF] text-[#142221] hover:border-[#0E7C7B]/50'
                      : 'bg-white border-[#EEF3F1] text-[#4B5E5C] hover:border-[#D9E2DF]'
                  }`}
                >
                  <div className="flex items-baseline gap-2">
                    <span
                      className={`math-num text-xs font-semibold shrink-0 ${
                        active
                          ? 'text-[#0E7C7B]'
                          : completed
                          ? 'text-[#3E6F18]'
                          : 'text-[#526664]'
                      }`}
                    >
                      {idx + 1}.
                    </span>
                    <div>
                      <div className="text-sm font-semibold">{step.title}</div>
                      <p className="text-xs text-[#4B5E5C] leading-relaxed mt-1">
                        {step.description}
                      </p>
                    </div>
                  </div>
                </button>
              </li>
            );
          })}
        </ol>

        <div className="flex items-center justify-between gap-3 mt-5 pt-4 border-t border-[#EEF3F1]">
          <button
            type="button"
            disabled={isFirst}
            onClick={() => onChangeStep(Math.max(0, currentStep - 1))}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-[#D9E2DF] text-[#142221] hover:bg-[#F6F8F7] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            <span>Vorige</span>
          </button>

          <button
            type="button"
            disabled={isLast}
            onClick={() => onChangeStep(Math.min(steps.length - 1, currentStep + 1))}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-[#0E7C7B] text-white hover:bg-[#0A6362] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <span>Volgende stap</span>
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="bg-[#EEF7E6] rounded-xl border border-[#CFE4BC] p-4">
        <p className="text-xs font-semibold text-[#3E6F18] mb-1">Vuistregel van de kaart</p>
        <p className="text-sm text-[#142221] leading-relaxed">{coreRule}</p>
      </div>

      {pdfCorrectionNote && (
        <div className="bg-[#F6F8F7] rounded-xl border border-[#D9E2DF] p-4">
          <p className="text-xs font-semibold text-[#4B5E5C] mb-1">Verbetering t.o.v. drukversie</p>
          <p className="text-xs text-[#4B5E5C] leading-relaxed">{pdfCorrectionNote}</p>
        </div>
      )}
    </aside>
  );
}
