import LZString from 'lz-string';
import { CardId, Subject } from '../types/rekenkaart';
import {
  parseTeacherAnswerInput,
  TeacherExercise,
  TeacherExerciseSet,
} from '../types/teacherSet';

const HASH_PREFIX = 'docent=';
export const MAX_TEACHER_EXERCISES = 25;
export const QR_COMFORTABLE_URL_LENGTH = 1350;
export const QR_MAX_URL_LENGTH = 2300;

type SubjectCode = 'w' | 'e' | 'n' | 's';

const SUBJECT_TO_CODE: Record<Subject, SubjectCode> = {
  wiskunde: 'w',
  economie: 'e',
  natuurkunde: 'n',
  scheikunde: 's',
};

const CODE_TO_SUBJECT: Record<string, Subject> = {
  w: 'wiskunde',
  e: 'economie',
  n: 'natuurkunde',
  s: 'scheikunde',
};

// Compact tuple-formaat zodat de QR-code zo klein en scanbaar mogelijk blijft:
// [cardId, subjectCode, question, rawAnswer, unit?, hint?, solution?]
type CompactExerciseTuple = [
  number,
  SubjectCode,
  string,
  string,
  string?,
  string?,
  string?,
];

interface CompactPayloadV1 {
  v: 1;
  t: string;
  b?: string;
  e: CompactExerciseTuple[];
}

function clampText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function isValidCardId(n: unknown): n is CardId {
  return typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 8;
}

export function encodeTeacherSet(set: TeacherExerciseSet): string {
  const compactExercises: CompactExerciseTuple[] = set.exercises
    .slice(0, MAX_TEACHER_EXERCISES)
    .map((ex) => {
      const tuple: CompactExerciseTuple = [
        ex.cardId,
        SUBJECT_TO_CODE[ex.subject] ?? 'w',
        clampText(ex.question, 420),
        clampText(ex.rawAnswer, 40),
      ];
      const unit = clampText(ex.unit ?? '', 24);
      const hint = clampText(ex.hint ?? '', 260);
      const solution = clampText(ex.solution ?? '', 420);

      if (solution) {
        tuple.push(unit, hint, solution);
      } else if (hint) {
        tuple.push(unit, hint);
      } else if (unit) {
        tuple.push(unit);
      }
      return tuple;
    });

  const payload: CompactPayloadV1 = {
    v: 1,
    t: clampText(set.title, 90) || 'Extra oefenset',
    e: compactExercises,
  };

  const teacher = clampText(set.teacher ?? '', 60);
  if (teacher) {
    payload.b = teacher;
  }

  return LZString.compressToEncodedURIComponent(JSON.stringify(payload));
}

export interface DecodeTeacherSetResult {
  set: TeacherExerciseSet | null;
  error?: string;
  rawToken?: string;
}

export function decodeTeacherSet(token: string): DecodeTeacherSetResult {
  const trimmed = token.trim();
  if (!trimmed) {
    return { set: null, error: 'De link bevat geen oefenset.' };
  }

  try {
    const jsonString = LZString.decompressFromEncodedURIComponent(trimmed);
    if (!jsonString) {
      return {
        set: null,
        error:
          'Deze deellink lijkt onvolledig of beschadigd. Vraag je docent om de volledige link of QR-code opnieuw te delen.',
      };
    }

    const parsed: unknown = JSON.parse(jsonString);
    if (!parsed || typeof parsed !== 'object') {
      return { set: null, error: 'De oefenset in deze link kon niet worden gelezen.' };
    }

    const obj = parsed as Partial<CompactPayloadV1>;
    if (obj.v !== 1 || !Array.isArray(obj.e)) {
      return {
        set: null,
        error: 'Dit linkformaat wordt niet herkend. Vraag je docent om een nieuwe link te maken.',
      };
    }

    const exercises: TeacherExercise[] = [];
    for (let i = 0; i < Math.min(obj.e.length, MAX_TEACHER_EXERCISES); i += 1) {
      const row = obj.e[i];
      if (!Array.isArray(row) || row.length < 4) continue;

      const [rawCard, rawSubj, rawQ, rawAns, rawUnit, rawHint, rawSol] = row;
      const cardId: CardId = isValidCardId(rawCard) ? rawCard : 1;
      const subject: Subject =
        typeof rawSubj === 'string' && CODE_TO_SUBJECT[rawSubj]
          ? CODE_TO_SUBJECT[rawSubj]
          : 'wiskunde';
      const question = clampText(rawQ, 420);
      const answerStr = clampText(rawAns, 40);
      const parsedAns = parseTeacherAnswerInput(answerStr);

      if (!question || !parsedAns) continue;

      exercises.push({
        id: `doc-${i + 1}`,
        cardId,
        subject,
        question,
        rawAnswer: parsedAns.normalizedRaw,
        answerType: parsedAns.answerType,
        expectedNumber: parsedAns.expectedNumber,
        expectedFraction: parsedAns.expectedFraction,
        unit: clampText(rawUnit ?? '', 24) || undefined,
        hint: clampText(rawHint ?? '', 260) || undefined,
        solution: clampText(rawSol ?? '', 420) || undefined,
      });
    }

    if (exercises.length === 0) {
      return {
        set: null,
        error: 'Deze deellink bevat geen geldige opgaven.',
      };
    }

    return {
      set: {
        title: clampText(obj.t, 90) || 'Extra oefenset van je docent',
        teacher: clampText(obj.b ?? '', 60) || undefined,
        exercises,
      },
      rawToken: trimmed,
    };
  } catch {
    return {
      set: null,
      error:
        'De oefenset kon niet worden geopend. Controleer of de hele link is gekopieerd of scan de QR-code opnieuw.',
    };
  }
}

/**
 * Bouwt de volledige deelbare URL met hash `#docent=...` op basis van de huidige app-URL.
 */
export function buildShareableTeacherUrl(set: TeacherExerciseSet): string {
  const token = encodeTeacherSet(set);
  const baseUrl = `${window.location.origin}${window.location.pathname}`;
  return `${baseUrl}#${HASH_PREFIX}${token}`;
}

/**
 * Leest een eventuele docent-token uit de huidige URL (`#docent=...` of fallback `?docent=...`).
 */
export function readTeacherTokenFromLocation(): string | null {
  const hash = window.location.hash.replace(/^#/, '');
  if (hash.startsWith(HASH_PREFIX)) {
    const token = hash.slice(HASH_PREFIX.length).trim();
    return token || null;
  }

  // Fallback als een leeromgeving (zoals Magister/Teams) een query-parameter gebruikt
  try {
    const params = new URLSearchParams(window.location.search);
    const queryToken = params.get('docent');
    if (queryToken && queryToken.trim()) {
      return queryToken.trim();
    }
  } catch {
    // Negeer
  }

  return null;
}

export function clearTeacherTokenFromUrl(): void {
  const cleanUrl = `${window.location.origin}${window.location.pathname}`;
  try {
    window.history.replaceState(null, '', cleanUrl);
  } catch {
    window.location.hash = '';
  }
}

export type QrReadiness = 'good' | 'dense' | 'too-long';

export function getQrReadiness(url: string): QrReadiness {
  if (url.length <= QR_COMFORTABLE_URL_LENGTH) return 'good';
  if (url.length <= QR_MAX_URL_LENGTH) return 'dense';
  return 'too-long';
}
