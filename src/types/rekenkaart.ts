export type CardId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type CardCategory = 'verhoudingen' | 'breuken' | 'regels';

export type WorkspaceTab = 'uitleg' | 'proberen' | 'oefenen';

export type Subject = 'wiskunde' | 'economie' | 'natuurkunde' | 'scheikunde';

export type DifficultyLevel = 'basis' | 'uitdaging';

export interface RekenkaartMeta {
  id: CardId;
  numberLabel: string;
  title: string;
  shortTitle: string;
  category: CardCategory;
  categoryLabel: string;
  summary: string;
  coreRule: string;
  stepCount: number;
  keywords: string[];
  pdfCorrectionNote?: string;
}

export interface PracticeExercise {
  id: string;
  cardId: CardId;
  subject: Subject;
  level: DifficultyLevel;
  title: string;
  question: string;
  answerType: 'number' | 'fraction';
  expectedNumber?: number;
  tolerance?: number;
  expectedFraction?: { num: number; den: number };
  prefix?: string;
  unit?: string;
  cardStepHint: string;
  workedSolution: string[];
}

export interface MetricUnit {
  id: string;
  label: string;
  alias?: string;
  exponent: number;
  row: 'main' | 'liter';
}
