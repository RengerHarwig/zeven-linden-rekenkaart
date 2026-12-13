import * as XLSX from 'xlsx';
import { REKENKAARTEN } from '../data/cards';
import { CardId, Subject } from '../types/rekenkaart';
import { parseTeacherAnswerInput, TeacherExercise } from '../types/teacherSet';
import { MAX_TEACHER_EXERCISES } from './teacherSetCodec';

export interface ExcelImportResult {
  exercises: TeacherExercise[];
  warnings: string[];
}

export const SAMPLE_TEACHER_EXERCISES: TeacherExercise[] = [
  {
    id: 'vb-1',
    cardId: 1,
    subject: 'economie',
    question:
      'In de schoolkantine kosten 4 broodjes gezond samen € 11,00. Hoeveel betaal je voor 7 van dezelfde broodjes?',
    rawAnswer: '19,25',
    answerType: 'number',
    expectedNumber: 19.25,
    unit: '€',
    hint: 'Zet 4 broodjes en € 11,00 in een verhoudingstabel en reken via 1 broodje naar 7.',
    solution: '1 broodje = € 11,00 : 4 = € 2,75. Dan zijn 7 broodjes = 7 × € 2,75 = € 19,25.',
  },
  {
    id: 'vb-2',
    cardId: 4,
    subject: 'wiskunde',
    question:
      'Bereken 1/3 + 5/12 en schrijf je antwoord als een zo eenvoudig mogelijke breuk.',
    rawAnswer: '3/4',
    answerType: 'fraction',
    expectedFraction: { num: 3, den: 4 },
    hint: 'Maak de noemers eerst gelijknamig (allebei twaalfden) voordat je de tellers optelt.',
    solution: '1/3 = 4/12. Samen: 4/12 + 5/12 = 9/12. Vereenvoudig door 3: 3/4.',
  },
  {
    id: 'vb-3',
    cardId: 8,
    subject: 'natuurkunde',
    question: 'Een wielrenner fietst met een snelheid van 15 m/s. Hoeveel km/u is dat?',
    rawAnswer: '54',
    answerType: 'number',
    expectedNumber: 54,
    unit: 'km/u',
    hint: 'Gebruik kaart 8: van m/s naar km/u reken je met × 3,6 (via 3.600 seconden en 1.000 meter).',
    solution: '15 m/s × 3,6 = 54 km/u.',
  },
];

function normalizeHeader(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function parseSubjectCell(value: unknown): Subject {
  const v = String(value ?? '')
    .trim()
    .toLowerCase();
  if (v.startsWith('eco')) return 'economie';
  if (v.startsWith('nat') || v === 'nask' || v === 'na') return 'natuurkunde';
  if (v.startsWith('sch') || v === 'sk') return 'scheikunde';
  return 'wiskunde';
}

function parseCardIdCell(value: unknown): CardId | null {
  const match = String(value ?? '').match(/[1-8]/);
  if (!match) return null;
  const n = Number.parseInt(match[0], 10);
  if (n >= 1 && n <= 8) return n as CardId;
  return null;
}

/**
 * Genereert en downloadt een kant-en-klaar Nederlands Excel-sjabloon (.xlsx)
 * met voorbeeldrijen en een tabblad met uitleg over de 8 rekenkaarten.
 */
export function downloadTeacherExcelTemplate(): void {
  const rows = [
    [
      'Kaart (1-8)',
      'Vak',
      'Vraag',
      'Antwoord',
      'Eenheid (optioneel)',
      'Hint (optioneel)',
      'Uitwerking (optioneel)',
    ],
    [
      1,
      'Economie',
      'In de schoolkantine kosten 4 broodjes gezond samen € 11,00. Hoeveel betaal je voor 7 van dezelfde broodjes?',
      '19,25',
      '€',
      'Reken in een verhoudingstabel eerst via 1 broodje.',
      '11 : 4 = 2,75 per broodje; 7 × 2,75 = € 19,25.',
    ],
    [
      4,
      'Wiskunde',
      'Bereken 1/3 + 5/12 en vereenvoudig je antwoord zo ver mogelijk.',
      '3/4',
      '',
      'Maak eerst gelijknamige noemers (twaalfden).',
      '1/3 = 4/12, dus 4/12 + 5/12 = 9/12 = 3/4.',
    ],
    [
      8,
      'Natuurkunde',
      'Een wielrenner fietst 15 m/s. Hoeveel km/u is dat?',
      '54',
      'km/u',
      'Van m/s naar km/u reken je met × 3,6.',
      '15 × 3,6 = 54 km/u.',
    ],
  ];

  const helpRows = [
    ['Uitleg invullen Excel-sjabloon – Zeven Linden Rekenkaart', ''],
    ['', ''],
    ['Kolom', 'Wat vul je in?'],
    ['Kaart (1-8)', 'Kies het kaartnummer dat bij de som hoort (zie overzicht hieronder).'],
    ['Vak', 'Wiskunde, Economie, Natuurkunde of Scheikunde (standaard: Wiskunde).'],
    ['Vraag', 'De volledige opgavetekst zoals de leerling die te zien krijgt.'],
    [
      'Antwoord',
      'Een getal (bijv. 19,25 of 54) of een breuk met schuine streep (bijv. 3/4). Geen eenheid in deze kolom zetten!',
    ],
    ['Eenheid (optioneel)', 'Bijv. €, km/u, gram, %, cm of L. Mag leeg blijven.'],
    [
      'Hint (optioneel)',
      'Korte tip voor de leerling. Laat je dit leeg, dan toont de app automatisch de vuistregel van de gekozen rekenkaart.',
    ],
    ['Uitwerking (optioneel)', 'Korte stappen die de leerling kan bekijken na of tijdens het oefenen.'],
    ['', ''],
    ['Overzicht rekenkaarten (1 t/m 8)', 'Onderwerp'],
    ...REKENKAARTEN.map((c) => [`Kaart ${c.id}`, `${c.title} – ${c.coreRule}`]),
  ];

  const wb = XLSX.utils.book_new();
  const wsOpgaven = XLSX.utils.aoa_to_sheet(rows);
  wsOpgaven['!cols'] = [
    { wch: 13 },
    { wch: 15 },
    { wch: 58 },
    { wch: 14 },
    { wch: 18 },
    { wch: 42 },
    { wch: 46 },
  ];

  const wsUitleg = XLSX.utils.aoa_to_sheet(helpRows);
  wsUitleg['!cols'] = [{ wch: 28 }, { wch: 82 }];

  XLSX.utils.book_append_sheet(wb, wsOpgaven, 'Opgaven');
  XLSX.utils.book_append_sheet(wb, wsUitleg, 'Uitleg');

  XLSX.writeFile(wb, 'ZevenLinden_Rekenkaart_Sjabloon.xlsx');
}

/**
 * Leest een geüpload .xlsx-, .xls- of .csv-bestand volledig lokaal in de browser.
 */
export async function parseTeacherSpreadsheetFile(file: File): Promise<ExcelImportResult> {
  const warnings: string[] = [];

  // Veiligheidscheck op bestandsgrootte (max 2 MB is ruim voldoende voor een docentenlijst)
  if (file.size > 2 * 1024 * 1024) {
    return {
      exercises: [],
      warnings: ['Dit bestand is groter dan 2 MB. Gebruik een compact Excel- of CSV-bestand met opgaven.'],
    };
  }

  let workbook: XLSX.WorkBook;
  try {
    const buffer = await file.arrayBuffer();
    workbook = XLSX.read(buffer, { type: 'array', raw: false });
  } catch {
    return {
      exercises: [],
      warnings: [
        'Het bestand kon niet worden gelezen. Sla het op als Excel (.xlsx) of CSV (.csv) en probeer het opnieuw.',
      ],
    };
  }

  const firstSheetName =
    workbook.SheetNames.find((name) => name.toLowerCase().includes('opgav')) ??
    workbook.SheetNames[0];

  if (!firstSheetName) {
    return { exercises: [], warnings: ['Het bestand bevat geen werkbladen.'] };
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });

  if (rawRows.length === 0) {
    return { exercises: [], warnings: ['Het werkblad is leeg.'] };
  }

  // Zoek de koprij (eerste niet-lege rij die op koppen lijkt, anders rij 0)
  const headerRowIndex = rawRows.findIndex((row) =>
    Array.isArray(row) &&
    row.some((cell) => {
      const h = normalizeHeader(cell);
      return h.includes('vraag') || h.includes('opgave') || h.includes('antwoord');
    })
  );

  let colCard = 0;
  let colSubject = 1;
  let colQuestion = 2;
  let colAnswer = 3;
  let colUnit = 4;
  let colHint = 5;
  let colSolution = 6;
  let dataStartIndex = 0;

  if (headerRowIndex >= 0) {
    dataStartIndex = headerRowIndex + 1;
    const headers = rawRows[headerRowIndex].map(normalizeHeader);
    const findCol = (patterns: string[], fallback: number): number => {
      const idx = headers.findIndex((h) => patterns.some((p) => h.includes(p)));
      return idx >= 0 ? idx : fallback;
    };

    colCard = findCol(['kaart', 'rekenkaart', 'nummer', 'nr'], -1);
    colSubject = findCol(['vak', 'onderwerp'], -1);
    colQuestion = findCol(['vraag', 'opgave', 'som', 'tekst'], 0);
    colAnswer = findCol(['antwoord', 'uitkomst', 'oplossing'], 1);
    colUnit = findCol(['eenheid', 'maat', 'unit'], -1);
    colHint = findCol(['hint', 'tip'], -1);
    colSolution = findCol(['uitwerking', 'uitleg', 'stappen'], -1);
  }

  const exercises: TeacherExercise[] = [];

  for (let r = dataStartIndex; r < rawRows.length; r += 1) {
    const row = rawRows[r];
    if (!Array.isArray(row)) continue;

    // Sla volledig lege rijen stilzwijgend over
    const hasContent = row.some((cell) => String(cell ?? '').trim() !== '');
    if (!hasContent) continue;

    if (exercises.length >= MAX_TEACHER_EXERCISES) {
      warnings.push(
        `Maximaal ${MAX_TEACHER_EXERCISES} opgaven per set zijn ingelezen zodat de deellink compact blijft.`
      );
      break;
    }

    const rowNumber = r + 1;
    const question = String(colQuestion >= 0 ? row[colQuestion] ?? '' : '').trim();
    const rawAnswerCell = String(colAnswer >= 0 ? row[colAnswer] ?? '' : '').trim();

    if (!question) {
      warnings.push(`Rij ${rowNumber} is overgeslagen: er staat geen vraag ingevuld.`);
      continue;
    }

    const parsedAnswer = parseTeacherAnswerInput(rawAnswerCell);
    if (!parsedAnswer) {
      warnings.push(
        `Rij ${rowNumber} is overgeslagen: het antwoord “${rawAnswerCell || '(leeg)'}” is geen geldig getal of breuk (zoals 12,5 of 3/4).`
      );
      continue;
    }

    const rawCardCell = colCard >= 0 ? row[colCard] : undefined;
    const parsedCard = parseCardIdCell(rawCardCell);
    const cardId: CardId = parsedCard ?? 1;
    if (colCard >= 0 && String(rawCardCell ?? '').trim() !== '' && parsedCard === null) {
      warnings.push(
        `Rij ${rowNumber}: kaartnummer “${String(rawCardCell)}” werd niet herkend; ingesteld op Kaart 1.`
      );
    }

    const subject: Subject = colSubject >= 0 ? parseSubjectCell(row[colSubject]) : 'wiskunde';
    const unit = colUnit >= 0 ? String(row[colUnit] ?? '').trim() || undefined : undefined;
    const hint = colHint >= 0 ? String(row[colHint] ?? '').trim() || undefined : undefined;
    const solution =
      colSolution >= 0 ? String(row[colSolution] ?? '').trim() || undefined : undefined;

    exercises.push({
      id: `imp-${Date.now()}-${r}`,
      cardId,
      subject,
      question,
      rawAnswer: parsedAnswer.normalizedRaw,
      answerType: parsedAnswer.answerType,
      expectedNumber: parsedAnswer.expectedNumber,
      expectedFraction: parsedAnswer.expectedFraction,
      unit,
      hint,
      solution,
    });
  }

  if (exercises.length === 0 && warnings.length === 0) {
    warnings.push(
      'Er zijn geen geldige opgaven gevonden. Gebruik bij voorkeur het Excel-sjabloon met kolommen voor Kaart, Vak, Vraag en Antwoord.'
    );
  }

  return { exercises, warnings };
}
