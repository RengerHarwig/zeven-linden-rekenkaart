import { CardId, Subject } from './rekenkaart';

export interface TeacherExercise {
  id: string;
  cardId: CardId;
  subject: Subject;
  question: string;
  /** Originele invoer van het antwoord (bijv. "12,5" of "3/4") */
  rawAnswer: string;
  answerType: 'number' | 'fraction';
  expectedNumber?: number;
  expectedFraction?: { num: number; den: number };
  unit?: string;
  hint?: string;
  solution?: string;
}

export interface TeacherExerciseSet {
  title: string;
  teacher?: string;
  exercises: TeacherExercise[];
}

export interface ParsedTeacherAnswer {
  answerType: 'number' | 'fraction';
  expectedNumber?: number;
  expectedFraction?: { num: number; den: number };
  normalizedRaw: string;
}

/**
 * Herkent automatisch of een docentantwoord een breuk (bijv. "3/4") of een getal (bijv. "12,5" of "250") is.
 */
export function parseTeacherAnswerInput(raw: string): ParsedTeacherAnswer | null {
  const cleaned = raw.trim().replace(/\s+/g, '');
  if (!cleaned) return null;

  // Breukvorm: optioneel minteken, gehele teller / gehele noemer (noemer != 0)
  const fracMatch = /^(-?\d+)\/(-?\d+)$/.exec(cleaned);
  if (fracMatch) {
    const num = Number.parseInt(fracMatch[1], 10);
    const den = Number.parseInt(fracMatch[2], 10);
    if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return null;
    // Normaliseer minteken naar teller
    const normNum = den < 0 ? -num : num;
    const normDen = Math.abs(den);
    return {
      answerType: 'fraction',
      expectedFraction: { num: normNum, den: normDen },
      normalizedRaw: `${normNum}/${normDen}`,
    };
  }

  // Getalvorm (Nederlandse komma of Engelse punt, eventueel € of % gestript als per ongeluk meegekopieerd)
  const numericCandidate = cleaned.replace(/^€/, '').replace(/%$/, '');
  // Ondersteun duizendtallen met punt + decimaal met komma (bijv. 1.250,5)
  let normalizedNum = numericCandidate;
  if (/^-?\d{1,3}(\.\d{3})+,\d+$/.test(numericCandidate)) {
    normalizedNum = numericCandidate.replace(/\./g, '').replace(',', '.');
  } else if (/^-?\d+,\d+$/.test(numericCandidate)) {
    normalizedNum = numericCandidate.replace(',', '.');
  } else if (/^-?\d{1,3}(\.\d{3})+$/.test(numericCandidate)) {
    // Let op: 1.500 wordt alleen als duizendtal gezien als er exact 3 cijfers achter de punt staan én gebruiker dat bedoelt,
    // maar in wetenschappelijke opgaven kan 1.250 ook 1,25 zijn. Daarom alleen komma als decimaal omzetten als er geen conflict is.
    normalizedNum = numericCandidate;
  }

  if (!/^-?\d+(\.\d+)?$/.test(normalizedNum)) return null;
  const val = Number.parseFloat(normalizedNum);
  if (!Number.isFinite(val)) return null;

  return {
    answerType: 'number',
    expectedNumber: val,
    normalizedRaw: raw.trim(),
  };
}
