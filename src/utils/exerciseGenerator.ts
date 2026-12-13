import { ExerciseScaffold } from '../data/exerciseScaffolds';
import { CardId, DifficultyLevel, PracticeExercise, Subject } from '../types/rekenkaart';
import { formatNL, gcd, simplifyFraction } from './math';

export interface GeneratedExerciseBundle {
  exercise: PracticeExercise;
  scaffold: ExerciseScaffold;
  variantKey: string;
}

const ALL_SUBJECTS: Subject[] = ['wiskunde', 'economie', 'natuurkunde', 'scheikunde'];

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function pickDifferent<T>(items: T[], getKey: (item: T) => string, avoidKey?: string): T {
  const candidates = avoidKey ? items.filter((item) => getKey(item) !== avoidKey) : items;
  return pickRandom(candidates.length > 0 ? candidates : items);
}

function resolveSubject(filter: 'alle' | Subject): Subject {
  return filter === 'alle' ? pickRandom(ALL_SUBJECTS) : filter;
}

function resolveLevel(filter: 'alle' | DifficultyLevel): DifficultyLevel {
  return filter === 'alle' ? pickRandom(['basis', 'uitdaging']) : filter;
}

let genCounter = 0;
function nextId(cardId: CardId): string {
  genCounter += 1;
  return `extra-${cardId}-${Date.now()}-${genCounter}`;
}

// ============================================================
// KAART 1: VERHOUDINGSTABEL
// ============================================================
function generateCard1(
  subject: Subject,
  level: DifficultyLevel,
  avoidKey?: string
): GeneratedExerciseBundle {
  const id = nextId(1);

  interface Card1Template {
    key: string;
    subject: Subject;
    build: () => {
      title: string;
      question: string;
      rowHeaders: [string, string];
      topUnit: string;
      bottomUnit: string;
      knownRow: 'top' | 'bottom';
      startTop: number;
      startBottom: number;
      targetKnown: number;
      expected: number;
      prefix?: string;
      unit?: string;
      answerUnit: string;
    };
  }

  const templates: Card1Template[] = [
    {
      key: 'c1-wis-kaart',
      subject: 'wiskunde',
      build: () => {
        const rate = pickRandom([2.5, 3.5, 4, 5, 6]);
        const startCm = pickRandom([4, 5, 6, 8]);
        const targetCm = pickRandom(level === 'basis' ? [7, 9, 11] : [6.5, 9.5, 12.5]);
        const startKm = Number((startCm * rate).toFixed(2));
        const expected = Number((targetCm * rate).toFixed(2));
        return {
          title: 'Kaartschaal omrekenen',
          question: `Op een wandelkaart is ${formatNL(startCm)} cm in werkelijkheid ${formatNL(
            startKm
          )} km. Hoeveel kilometer is ${formatNL(targetCm)} cm op dezelfde kaart?`,
          rowHeaders: ['Kaart', 'Werkelijkheid'],
          topUnit: 'cm',
          bottomUnit: 'km',
          knownRow: 'top',
          startTop: startCm,
          startBottom: startKm,
          targetKnown: targetCm,
          expected,
          unit: 'km',
          answerUnit: 'km',
        };
      },
    },
    {
      key: 'c1-wis-model',
      subject: 'wiskunde',
      build: () => {
        const rate = pickRandom([1.5, 2.5, 3, 4]);
        const startCm = pickRandom([6, 8, 10]);
        const targetCm = pickRandom(level === 'basis' ? [9, 14, 15] : [7.5, 11.5, 13.5]);
        const startM = Number((startCm * rate).toFixed(2));
        const expected = Number((targetCm * rate).toFixed(2));
        return {
          title: 'Bouwtekening op schaal',
          question: `Op een bouwtekening is ${formatNL(startCm)} cm in het echt ${formatNL(
            startM
          )} meter. Hoeveel meter is een muur van ${formatNL(targetCm)} cm op deze tekening?`,
          rowHeaders: ['Tekening', 'Echt'],
          topUnit: 'cm',
          bottomUnit: 'm',
          knownRow: 'top',
          startTop: startCm,
          startBottom: startM,
          targetKnown: targetCm,
          expected,
          unit: 'm',
          answerUnit: 'm',
        };
      },
    },
    {
      key: 'c1-eco-korting',
      subject: 'economie',
      build: () => {
        const price = pickRandom(level === 'basis' ? [60, 80, 120, 150, 200] : [75, 90, 140, 240]);
        const pct = pickRandom(level === 'basis' ? [15, 20, 25, 30] : [12, 18, 35, 45]);
        const expected = Number(((price / 100) * pct).toFixed(2));
        const item = pickRandom(['jas', 'rugzak', 'koptelefoon', 'sneakers']);
        return {
          title: 'Korting in procenten',
          question: `Een ${item} kost normaal €${formatNL(price)} en je krijgt ${pct}% korting. Hoeveel euro korting krijg je?`,
          rowHeaders: ['Procenten', 'Bedrag'],
          topUnit: '%',
          bottomUnit: 'euro',
          knownRow: 'top',
          startTop: 100,
          startBottom: price,
          targetKnown: pct,
          expected,
          prefix: '€',
          answerUnit: 'euro',
        };
      },
    },
    {
      key: 'c1-eco-markt',
      subject: 'economie',
      build: () => {
        const per100g = pickRandom([0.8, 1.2, 1.4, 1.6, 2.2]);
        const startG = pickRandom([250, 400, 500]);
        const targetG = pickRandom(level === 'basis' ? [300, 600, 750] : [350, 650, 850]);
        const startPrice = Number(((startG / 100) * per100g).toFixed(2));
        const expected = Number(((targetG / 100) * per100g).toFixed(2));
        const prod = pickRandom(['kaas', 'notenmix', 'olijven', 'aardbeien']);
        return {
          title: 'Prijs op de markt',
          question: `Op de markt kost ${startG} gram ${prod} precies €${formatNL(
            startPrice,
            2
          )}. Hoeveel euro betaal je voor ${targetG} gram?`,
          rowHeaders: ['Gewicht', 'Prijs'],
          topUnit: 'gram',
          bottomUnit: 'euro',
          knownRow: 'top',
          startTop: startG,
          startBottom: startPrice,
          targetKnown: targetG,
          expected,
          prefix: '€',
          answerUnit: 'euro',
        };
      },
    },
    {
      key: 'c1-nat-zonnepaneel',
      subject: 'natuurkunde',
      build: () => {
        const perHour = pickRandom([120, 140, 160, 180, 220]);
        const startH = pickRandom([3, 4, 5]);
        const targetH = pickRandom(level === 'basis' ? [6, 7, 8] : [4.5, 5.5, 6.5]);
        const startWh = perHour * startH;
        const expected = Number((perHour * targetH).toFixed(2));
        return {
          title: 'Opbrengst van een zonnepaneel',
          question: `Een zonnepaneel levert ${startWh} Wh energie in ${startH} uur. Hoeveel Wh levert dit paneel in ${formatNL(
            targetH
          )} uur bij dezelfde zonsterkte?`,
          rowHeaders: ['Energie', 'Tijd'],
          topUnit: 'Wh',
          bottomUnit: 'uur',
          knownRow: 'bottom',
          startTop: startWh,
          startBottom: startH,
          targetKnown: targetH,
          expected,
          unit: 'Wh',
          answerUnit: 'Wh',
        };
      },
    },
    {
      key: 'c1-nat-veer',
      subject: 'natuurkunde',
      build: () => {
        const cmPerN = pickRandom([1.5, 2, 2.5, 3]);
        const startN = pickRandom([4, 6, 8]);
        const targetN = pickRandom(level === 'basis' ? [5, 10, 12] : [7, 9, 11]);
        const startCm = Number((startN * cmPerN).toFixed(2));
        const expected = Number((targetN * cmPerN).toFixed(2));
        return {
          title: 'Uitrekking van een veer',
          question: `Een metalen veer rekt ${formatNL(
            startCm
          )} cm uit als je er een kracht van ${startN} N aan hangt. Hoeveel cm rekt de veer uit bij ${targetN} N?`,
          rowHeaders: ['Uitrekking', 'Kracht'],
          topUnit: 'cm',
          bottomUnit: 'N',
          knownRow: 'bottom',
          startTop: startCm,
          startBottom: startN,
          targetKnown: targetN,
          expected,
          unit: 'cm',
          answerUnit: 'cm',
        };
      },
    },
    {
      key: 'c1-sch-oplossing',
      subject: 'scheikunde',
      build: () => {
        const gPer50ml = pickRandom([2, 3, 4, 4.5, 6]);
        const startMl = pickRandom([200, 250, 300]);
        const targetMl = pickRandom(level === 'basis' ? [400, 500, 600] : [350, 450, 550]);
        const startG = Number(((startMl / 50) * gPer50ml).toFixed(2));
        const expected = Number(((targetMl / 50) * gPer50ml).toFixed(2));
        const stof = pickRandom(['keukenzout', 'suiker', 'kopersulfaat']);
        return {
          title: 'Oplossing in het lab',
          question: `In ${startMl} ml oplossing zit ${formatNL(
            startG
          )} gram opgelost ${stof}. Hoeveel gram ${stof} zit er in ${targetMl} ml van dezelfde oplossing?`,
          rowHeaders: ['Stof', 'Oplossing'],
          topUnit: 'gram',
          bottomUnit: 'ml',
          knownRow: 'bottom',
          startTop: startG,
          startBottom: startMl,
          targetKnown: targetMl,
          expected,
          unit: 'gram',
          answerUnit: 'gram',
        };
      },
    },
    {
      key: 'c1-sch-reactie',
      subject: 'scheikunde',
      build: () => {
        const ratio = pickRandom([1.5, 2.5, 3.5, 4]);
        const startA = pickRandom([4, 6, 8, 10]);
        const targetA = pickRandom(level === 'basis' ? [12, 14, 16] : [7, 9, 15]);
        const startB = Number((startA * ratio).toFixed(2));
        const expected = Number((targetA * ratio).toFixed(2));
        return {
          title: 'Reactieverhouding in gram',
          question: `Bij een proef reageert ${startA} gram magnesium precies met ${formatNL(
            startB
          )} gram van een andere stof. Hoeveel gram van die stof heb je nodig voor ${targetA} gram magnesium?`,
          rowHeaders: ['Magnesium', 'Andere stof'],
          topUnit: 'gram',
          bottomUnit: 'gram',
          knownRow: 'top',
          startTop: startA,
          startBottom: startB,
          targetKnown: targetA,
          expected,
          unit: 'gram',
          answerUnit: 'gram',
        };
      },
    },
  ];

  const subjectTemplates = templates.filter((t) => t.subject === subject);
  const chosen = pickDifferent(subjectTemplates, (t) => t.key, avoidKey);
  const data = chosen.build();

  const startKnown = data.knownRow === 'top' ? data.startTop : data.startBottom;
  const startOther = data.knownRow === 'top' ? data.startBottom : data.startTop;
  const knownUnit = data.knownRow === 'top' ? data.topUnit : data.bottomUnit;

  return {
    variantKey: chosen.key,
    exercise: {
      id,
      cardId: 1,
      subject,
      level,
      title: data.title,
      question: data.question,
      answerType: 'number',
      expectedNumber: data.expected,
      tolerance: Math.max(0.02, Math.abs(data.expected) * 0.002),
      prefix: data.prefix,
      unit: data.unit,
      cardStepHint: `Zet ${formatNL(startKnown)} ${knownUnit} en ${formatNL(
        data.targetKnown
      )} ${knownUnit} in dezelfde rij met 1 ertussen: deel door ${formatNL(
        startKnown
      )} en vermenigvuldig met ${formatNL(data.targetKnown)}.`,
      workedSolution: [
        `Gegevens in de tabel: ${formatNL(data.startTop)} ${data.topUnit} hoort bij ${formatNL(
          data.startBottom
        )} ${data.bottomUnit}.`,
        `Reken via 1 ${knownUnit}: eerst : ${formatNL(startKnown)}, daarna × ${formatNL(
          data.targetKnown
        )}.`,
        `Som: ${formatNL(startOther)} : ${formatNL(startKnown)} × ${formatNL(
          data.targetKnown
        )} = ${data.prefix ?? ''}${formatNL(data.expected, 2)}${data.unit ? ` ${data.unit}` : ''}.`,
      ],
    },
    scaffold: {
      type: 'ratio',
      buttonLabel: 'Eerst verhoudingstabel invullen',
      problem: {
        id: `scaf-${id}`,
        label: data.title,
        story: data.question,
        rowHeaders: data.rowHeaders,
        topUnit: data.topUnit,
        bottomUnit: data.bottomUnit,
        knownRow: data.knownRow,
        startTop: data.startTop,
        startBottom: data.startBottom,
        targetKnown: data.targetKnown,
        expectedTableAnswer: data.expected,
        tableAnswerUnit: data.answerUnit,
        tableTolerance: Math.max(0.02, Math.abs(data.expected) * 0.002),
      },
    },
  };
}

// ============================================================
// KAART 2: SAMENGESTELDE VRAGEN (VERHOUDING + EINDSTAP)
// ============================================================
function generateCard2(
  subject: Subject,
  level: DifficultyLevel,
  avoidKey?: string
): GeneratedExerciseBundle {
  const id = nextId(2);

  interface Card2Template {
    key: string;
    subject: Subject;
    build: () => {
      title: string;
      question: string;
      rowHeaders: [string, string];
      topUnit: string;
      bottomUnit: string;
      knownRow: 'top' | 'bottom';
      startTop: number;
      startBottom: number;
      targetKnown: number;
      midAnswer: number;
      midUnit: string;
      pricePerUnit: number;
      finalAnswer: number;
      finalStepTitle: string;
      finalStepPrompt: string;
      finalStepHint: string;
      finalStepExplanation: string;
    };
  }

  const templates: Card2Template[] = [
    {
      key: 'c2-wis-verf',
      subject: 'wiskunde',
      build: () => {
        const m2PerLiter = pickRandom([8, 10, 12]);
        const startL = pickRandom([2, 3, 4]);
        const startM2 = startL * m2PerLiter;
        const targetL = pickRandom(level === 'basis' ? [5, 6, 7] : [4.5, 5.5, 6.5]);
        const targetM2 = Number((targetL * m2PerLiter).toFixed(1));
        const price = pickRandom([11.5, 12.5, 14, 15.5]);
        const finalAnswer = Number((targetL * price).toFixed(2));
        return {
          title: 'Verfkosten voor een muur',
          question: `Met ${startL} liter verf schilder je ${formatNL(
            startM2
          )} m². Een grote muur is ${formatNL(
            targetM2
          )} m² en 1 liter verf kost €${formatNL(price, 2)}. Hoeveel euro kost de verf?`,
          rowHeaders: ['Verf', 'Oppervlakte'],
          topUnit: 'liter',
          bottomUnit: 'm²',
          knownRow: 'bottom',
          startTop: startL,
          startBottom: startM2,
          targetKnown: targetM2,
          midAnswer: targetL,
          midUnit: 'liter',
          pricePerUnit: price,
          finalAnswer,
          finalStepTitle: 'Prijs van de verf berekenen',
          finalStepPrompt: `Je hebt ${formatNL(targetL)} liter verf nodig à €${formatNL(
            price,
            2
          )} per liter. Hoeveel euro kost dat?`,
          finalStepHint: `${formatNL(targetL)} × ${formatNL(price, 2)} = ?`,
          finalStepExplanation: `${formatNL(targetL)} liter × €${formatNL(
            price,
            2
          )} = €${formatNL(finalAnswer, 2)}.`,
        };
      },
    },
    {
      key: 'c2-wis-gras',
      subject: 'wiskunde',
      build: () => {
        const m2PerKg = pickRandom([20, 25, 40]);
        const startKg = pickRandom([2, 3]);
        const startM2 = startKg * m2PerKg;
        const targetKg = pickRandom(level === 'basis' ? [5, 6] : [4.5, 7.5]);
        const targetM2 = Number((targetKg * m2PerKg).toFixed(1));
        const price = pickRandom([6.5, 7.2, 8.4]);
        const finalAnswer = Number((targetKg * price).toFixed(2));
        return {
          title: 'Graszaad voor een gazon',
          question: `Met ${startKg} kg graszaad kun je ${formatNL(
            startM2
          )} m² inzaaien. Een tuin is ${formatNL(
            targetM2
          )} m² groot en 1 kg graszaad kost €${formatNL(price, 2)}. Hoeveel euro kost het graszaad?`,
          rowHeaders: ['Graszaad', 'Oppervlakte'],
          topUnit: 'kg',
          bottomUnit: 'm²',
          knownRow: 'bottom',
          startTop: startKg,
          startBottom: startM2,
          targetKnown: targetM2,
          midAnswer: targetKg,
          midUnit: 'kg',
          pricePerUnit: price,
          finalAnswer,
          finalStepTitle: 'Kosten van het graszaad',
          finalStepPrompt: `Je hebt ${formatNL(targetKg)} kg graszaad nodig à €${formatNL(
            price,
            2
          )} per kg. Hoeveel euro betaal je?`,
          finalStepHint: `${formatNL(targetKg)} × ${formatNL(price, 2)} = ?`,
          finalStepExplanation: `${formatNL(targetKg)} kg × €${formatNL(price, 2)} = €${formatNL(
            finalAnswer,
            2
          )}.`,
        };
      },
    },
    {
      key: 'c2-eco-fruit',
      subject: 'economie',
      build: () => {
        const kgPerPiece = pickRandom([0.2, 0.25, 0.3, 0.35]);
        const startPieces = pickRandom([6, 8, 10]);
        const targetPieces = pickRandom(level === 'basis' ? [20, 24, 30] : [18, 26, 34]);
        const startKg = Number((startPieces * kgPerPiece).toFixed(2));
        const targetKg = Number((targetPieces * kgPerPiece).toFixed(2));
        const price = pickRandom([1.8, 2.2, 2.4, 2.6]);
        const finalAnswer = Number((targetKg * price).toFixed(2));
        const fruit = pickRandom(['appels', 'peren', 'sinaasappels', 'bananen']);
        return {
          title: 'Fruit inkopen per kilo',
          question: `In de supermarkt wegen ${startPieces} ${fruit} samen ${formatNL(
            startKg
          )} kg. Je koopt ${targetPieces} ${fruit} en betaalt €${formatNL(
            price,
            2
          )} per kilogram. Hoeveel euro moet je betalen?`,
          rowHeaders: [fruit[0].toUpperCase() + fruit.slice(1), 'Gewicht'],
          topUnit: 'stuks',
          bottomUnit: 'kg',
          knownRow: 'top',
          startTop: startPieces,
          startBottom: startKg,
          targetKnown: targetPieces,
          midAnswer: targetKg,
          midUnit: 'kg',
          pricePerUnit: price,
          finalAnswer,
          finalStepTitle: 'Eindprijs berekenen',
          finalStepPrompt: `${targetPieces} ${fruit} wegen ${formatNL(
            targetKg
          )} kg à €${formatNL(price, 2)} per kg. Hoeveel euro betaal je?`,
          finalStepHint: `${formatNL(targetKg)} × ${formatNL(price, 2)} = ?`,
          finalStepExplanation: `${formatNL(targetKg)} kg × €${formatNL(price, 2)} = €${formatNL(
            finalAnswer,
            2
          )}.`,
        };
      },
    },
    {
      key: 'c2-eco-pakketten',
      subject: 'economie',
      build: () => {
        const kgPerBox = pickRandom([0.35, 0.4, 0.45, 0.5]);
        const startBoxes = pickRandom([8, 10, 12]);
        const targetBoxes = pickRandom(level === 'basis' ? [20, 24, 30] : [18, 26, 32]);
        const startKg = Number((startBoxes * kgPerBox).toFixed(2));
        const targetKg = Number((targetBoxes * kgPerBox).toFixed(2));
        const price = pickRandom([1.5, 1.8, 2.2]);
        const finalAnswer = Number((targetKg * price).toFixed(2));
        return {
          title: 'Verzendkosten webshop',
          question: `Een doos met ${startBoxes} boeken weegt ${formatNL(
            startKg
          )} kg. Een school bestelt ${targetBoxes} boeken en betaalt €${formatNL(
            price,
            2
          )} verzendkosten per kg. Hoeveel euro zijn de verzendkosten?`,
          rowHeaders: ['Boeken', 'Gewicht'],
          topUnit: 'boeken',
          bottomUnit: 'kg',
          knownRow: 'top',
          startTop: startBoxes,
          startBottom: startKg,
          targetKnown: targetBoxes,
          midAnswer: targetKg,
          midUnit: 'kg',
          pricePerUnit: price,
          finalAnswer,
          finalStepTitle: 'Verzendkosten berekenen',
          finalStepPrompt: `De zending weegt ${formatNL(targetKg)} kg à €${formatNL(
            price,
            2
          )} per kg. Hoeveel euro zijn de verzendkosten?`,
          finalStepHint: `${formatNL(targetKg)} × ${formatNL(price, 2)} = ?`,
          finalStepExplanation: `${formatNL(targetKg)} kg × €${formatNL(price, 2)} = €${formatNL(
            finalAnswer,
            2
          )}.`,
        };
      },
    },
    {
      key: 'c2-nat-ebike',
      subject: 'natuurkunde',
      build: () => {
        const whPerKm = pickRandom([10, 12.5, 15]);
        const startKm = pickRandom([16, 20, 24]);
        const targetKm = pickRandom(level === 'basis' ? [40, 60, 80] : [48, 64, 72]);
        const startWh = Number((startKm * whPerKm).toFixed(1));
        const targetWh = Number((targetKm * whPerKm).toFixed(1));
        const kWh = Number((targetWh / 1000).toFixed(3));
        const pricePerKwh = pickRandom([0.3, 0.4, 0.5]);
        const finalAnswer = Number((kWh * pricePerKwh).toFixed(2));
        return {
          title: 'Oplaadkosten elektrische fiets',
          question: `Een e-bike verbruikt ${formatNL(startWh)} Wh op een rit van ${startKm} km. Je fietst ${targetKm} km en stroom kost €${formatNL(
            pricePerKwh,
            2
          )} per 1000 Wh (1 kWh). Hoeveel euro kost het opladen?`,
          rowHeaders: ['Verbruik', 'Afstand'],
          topUnit: 'Wh',
          bottomUnit: 'km',
          knownRow: 'bottom',
          startTop: startWh,
          startBottom: startKm,
          targetKnown: targetKm,
          midAnswer: targetWh,
          midUnit: 'Wh',
          pricePerUnit: pricePerKwh,
          finalAnswer,
          finalStepTitle: 'Stroomkosten berekenen',
          finalStepPrompt: `${formatNL(targetWh)} Wh is ${formatNL(
            kWh,
            3
          )} kWh (: 1000). Stroom kost €${formatNL(pricePerKwh, 2)} per kWh. Hoeveel euro betaal je?`,
          finalStepHint: `${formatNL(kWh, 3)} × ${formatNL(pricePerKwh, 2)} = ?`,
          finalStepExplanation: `${formatNL(targetWh)} : 1000 = ${formatNL(
            kWh,
            3
          )} kWh, en ${formatNL(kWh, 3)} × €${formatNL(pricePerKwh, 2)} = €${formatNL(
            finalAnswer,
            2
          )}.`,
        };
      },
    },
    {
      key: 'c2-nat-kachel',
      subject: 'natuurkunde',
      build: () => {
        const kwhPerH = pickRandom([1.5, 2, 2.5]);
        const startH = pickRandom([2, 4]);
        const targetH = pickRandom(level === 'basis' ? [6, 8, 10] : [5, 7, 9]);
        const startKwh = Number((startH * kwhPerH).toFixed(2));
        const targetKwh = Number((targetH * kwhPerH).toFixed(2));
        const price = pickRandom([0.3, 0.35, 0.4]);
        const finalAnswer = Number((targetKwh * price).toFixed(2));
        return {
          title: 'Stroomkosten elektrisch kacheltje',
          question: `Een kacheltje verbruikt ${formatNL(
            startKwh
          )} kWh in ${startH} uur. Hij staat ${targetH} uur aan en 1 kWh kost €${formatNL(
            price,
            2
          )}. Hoeveel euro kost de stroom?`,
          rowHeaders: ['Energie', 'Tijd'],
          topUnit: 'kWh',
          bottomUnit: 'uur',
          knownRow: 'bottom',
          startTop: startKwh,
          startBottom: startH,
          targetKnown: targetH,
          midAnswer: targetKwh,
          midUnit: 'kWh',
          pricePerUnit: price,
          finalAnswer,
          finalStepTitle: 'Stroomkosten berekenen',
          finalStepPrompt: `Het kacheltje verbruikt ${formatNL(
            targetKwh
          )} kWh à €${formatNL(price, 2)} per kWh. Hoeveel euro kost dat?`,
          finalStepHint: `${formatNL(targetKwh)} × ${formatNL(price, 2)} = ?`,
          finalStepExplanation: `${formatNL(targetKwh)} kWh × €${formatNL(
            price,
            2
          )} = €${formatNL(finalAnswer, 2)}.`,
        };
      },
    },
    {
      key: 'c2-sch-practicum',
      subject: 'scheikunde',
      build: () => {
        const gPerGroup = pickRandom([12, 15, 18, 20]);
        const startGroups = pickRandom([4, 5, 6]);
        const targetGroups = pickRandom(level === 'basis' ? [10, 12, 15] : [13, 14, 16]);
        const startG = startGroups * gPerGroup;
        const targetG = targetGroups * gPerGroup;
        const price = pickRandom([0.05, 0.06, 0.08, 0.1]);
        const finalAnswer = Number((targetG * price).toFixed(2));
        const stof = pickRandom(['kopersulfaat', 'citroenzuur', 'natriumcarbonaat']);
        return {
          title: 'Practicumstof voor de klas',
          question: `Voor ${startGroups} practicumgroepjes is ${startG} gram ${stof} nodig. Er zijn ${targetGroups} groepjes en de stof kost €${formatNL(
            price,
            2
          )} per gram. Hoeveel euro kost dit in totaal?`,
          rowHeaders: ['Groepjes', 'Stof'],
          topUnit: 'groepjes',
          bottomUnit: 'gram',
          knownRow: 'top',
          startTop: startGroups,
          startBottom: startG,
          targetKnown: targetGroups,
          midAnswer: targetG,
          midUnit: 'gram',
          pricePerUnit: price,
          finalAnswer,
          finalStepTitle: 'Kosten van de stof',
          finalStepPrompt: `Je hebt ${targetG} gram nodig à €${formatNL(
            price,
            2
          )} per gram. Hoeveel euro kost dat?`,
          finalStepHint: `${targetG} × ${formatNL(price, 2)} = ?`,
          finalStepExplanation: `${targetG} gram × €${formatNL(price, 2)} = €${formatNL(
            finalAnswer,
            2
          )}.`,
        };
      },
    },
    {
      key: 'c2-sch-demiwater',
      subject: 'scheikunde',
      build: () => {
        const lPerClass = pickRandom([1.5, 2, 2.5]);
        const startClasses = pickRandom([2, 4]);
        const targetClasses = pickRandom(level === 'basis' ? [6, 8] : [5, 7, 9]);
        const startL = Number((startClasses * lPerClass).toFixed(2));
        const targetL = Number((targetClasses * lPerClass).toFixed(2));
        const price = pickRandom([0.8, 1.1, 1.2]);
        const finalAnswer = Number((targetL * price).toFixed(2));
        return {
          title: 'Demiwater bestellen voor het lab',
          question: `Voor ${startClasses} klassen is ${formatNL(
            startL
          )} liter demiwater nodig. De TOA bestelt genoeg voor ${targetClasses} klassen à €${formatNL(
            price,
            2
          )} per liter. Hoeveel euro kost dat?`,
          rowHeaders: ['Klassen', 'Demiwater'],
          topUnit: 'klassen',
          bottomUnit: 'liter',
          knownRow: 'top',
          startTop: startClasses,
          startBottom: startL,
          targetKnown: targetClasses,
          midAnswer: targetL,
          midUnit: 'liter',
          pricePerUnit: price,
          finalAnswer,
          finalStepTitle: 'Totaalprijs berekenen',
          finalStepPrompt: `Je bestelt ${formatNL(targetL)} liter à €${formatNL(
            price,
            2
          )} per liter. Hoeveel euro is dat?`,
          finalStepHint: `${formatNL(targetL)} × ${formatNL(price, 2)} = ?`,
          finalStepExplanation: `${formatNL(targetL)} liter × €${formatNL(
            price,
            2
          )} = €${formatNL(finalAnswer, 2)}.`,
        };
      },
    },
  ];

  const subjectTemplates = templates.filter((t) => t.subject === subject);
  const chosen = pickDifferent(subjectTemplates, (t) => t.key, avoidKey);
  const d = chosen.build();

  return {
    variantKey: chosen.key,
    exercise: {
      id,
      cardId: 2,
      subject,
      level,
      title: d.title,
      question: d.question,
      answerType: 'number',
      expectedNumber: d.finalAnswer,
      tolerance: 0.02,
      prefix: '€',
      cardStepHint: `Stap 1: reken eerst in de verhoudingstabel uit hoeveel ${d.midUnit} je nodig hebt. Stap 2: bereken daarna de totaalprijs in euro.`,
      workedSolution: [
        `Stap 1 (verhoudingstabel): je komt uit op ${formatNL(d.midAnswer, 2)} ${d.midUnit}.`,
        `Stap 2 (eindprijs): ${d.finalStepExplanation}`,
      ],
    },
    scaffold: {
      type: 'ratio',
      buttonLabel: 'Eerst verhoudingstabel invullen',
      problem: {
        id: `scaf-${id}`,
        label: d.title,
        story: d.question,
        rowHeaders: d.rowHeaders,
        topUnit: d.topUnit,
        bottomUnit: d.bottomUnit,
        knownRow: d.knownRow,
        startTop: d.startTop,
        startBottom: d.startBottom,
        targetKnown: d.targetKnown,
        expectedTableAnswer: d.midAnswer,
        tableAnswerUnit: d.midUnit,
        tableTolerance: Math.max(0.02, Math.abs(d.midAnswer) * 0.002),
        finalStep: {
          title: d.finalStepTitle,
          prompt: d.finalStepPrompt,
          hint: d.finalStepHint,
          expected: d.finalAnswer,
          prefix: '€',
          unit: '',
          tolerance: 0.02,
          explanation: d.finalStepExplanation,
        },
      },
    },
  };
}

// ============================================================
// KAART 3: REKENVOLGORDE
// ============================================================
function generateCard3(
  subject: Subject,
  level: DifficultyLevel,
  avoidKey?: string
): GeneratedExerciseBundle {
  const id = nextId(3);

  const variantChoices =
    level === 'basis' ? ['c3-haakjes-kwad', 'c3-ltr-plusmin'] : ['c3-ltr-keerdeel', 'c3-wortel-ltr'];
  const key = pickDifferent(variantChoices, (k) => k, avoidKey);

  const subjectFrame = (expr: string): { title: string; question: string; prefix?: string; unit?: string } => {
    if (subject === 'economie') {
      return {
        title: 'Dagwinst berekenen',
        question: `Een webshop berekent de winst (in euro) met de som: ${expr}. Hoeveel euro komt eruit?`,
        prefix: '€',
      };
    }
    if (subject === 'natuurkunde') {
      return {
        title: 'Natuurkundige formule uitrekenen',
        question: `Reken de waarde van deze uitdrukking uit volgens de rekenvolgorde: ${expr}`,
      };
    }
    if (subject === 'scheikunde') {
      return {
        title: 'Totale massa van een proef',
        question: `De totale massa (in gram) van een proefopstelling wordt berekend met: ${expr}. Hoeveel gram is dat?`,
        unit: 'gram',
      };
    }
    return {
      title: 'Rekenvolgorde toepassen',
      question: `Bereken met de juiste rekenvolgorde: ${expr}`,
    };
  };

  if (key === 'c3-haakjes-kwad') {
    const a = pickRandom([5, 6, 7, 8, 9]);
    const d = pickRandom([2, 3, 4, 5]);
    const q = pickRandom([3, 4, 5, 6]);
    const sum = d * q;
    const b = Math.floor(sum / 2) + 2;
    const c = sum - b;
    const sq = a * a;
    const ans = sq - q;
    const expr = `${a}² − (${b} + ${c}) : ${d}`;
    const frame = subjectFrame(expr);
    return {
      variantKey: key,
      exercise: {
        id,
        cardId: 3,
        subject,
        level,
        title: frame.title,
        question: frame.question,
        answerType: 'number',
        expectedNumber: ans,
        tolerance: 0.001,
        prefix: frame.prefix,
        unit: frame.unit,
        cardStepHint: `Volg de 4 stappen: eerst (${b} + ${c}), dan ${a}², dan delen door ${d}, en als laatste aftrekken.`,
        workedSolution: [
          `Stap 1 (haakjes): ${a}² − ${sum} : ${d}`,
          `Stap 2 (kwadraat): ${sq} − ${sum} : ${d}`,
          `Stap 3 (delen): ${sq} − ${q}`,
          `Stap 4 (aftrekken): ${sq} − ${q} = ${ans}.`,
        ],
      },
      scaffold: {
        type: 'order',
        buttonLabel: 'Eerst rekenvolgorde stap voor stap kiezen',
        expectedNumber: ans,
        prefix: frame.prefix,
        unit: frame.unit,
        example: {
          id: `scaf-${id}`,
          label: frame.title,
          expression: expr,
          answer: String(ans),
          steps: [
            {
              stage: 1,
              stageName: 'Stap 1: Haakjes',
              ruleLabel: '( )',
              before: `${a}² − `,
              highlight: `(${b} + ${c})`,
              after: ` : ${d}`,
              explanation: `Reken eerst binnen de haakjes uit: ${b} + ${c} = ${sum}.`,
              resultExpr: `${a}² − ${sum} : ${d}`,
            },
            {
              stage: 2,
              stageName: 'Stap 2: Kwadraat',
              ruleLabel: '² en √',
              before: '',
              highlight: `${a}²`,
              after: ` − ${sum} : ${d}`,
              explanation: `Reken het kwadraat uit: ${a}² = ${sq}.`,
              resultExpr: `${sq} − ${sum} : ${d}`,
            },
            {
              stage: 3,
              stageName: 'Stap 3: Delen',
              ruleLabel: '× en :',
              before: `${sq} − `,
              highlight: `${sum} : ${d}`,
              after: '',
              explanation: `Delen gaat voor aftrekken: ${sum} : ${d} = ${q}.`,
              resultExpr: `${sq} − ${q}`,
            },
            {
              stage: 4,
              stageName: 'Stap 4: Aftrekken',
              ruleLabel: '+ en −',
              before: '',
              highlight: `${sq} − ${q}`,
              after: '',
              explanation: `Als laatste: ${sq} − ${q} = ${ans}.`,
              resultExpr: String(ans),
            },
          ],
        },
      },
    };
  }

  if (key === 'c3-ltr-plusmin') {
    const m = pickRandom([2, 3, 4]);
    const diff = pickRandom([6, 8, 9, 11, 12]);
    const c = pickRandom([3, 4, 5, 6]);
    const b = diff + c;
    const prod = m * diff;
    const A = prod + pickRandom([25, 35, 45, 60]);
    const D = pickRandom([14, 18, 22, 26]);
    const leftVal = A - prod;
    const ans = leftVal + D;
    const expr = `${A} − ${m} × (${b} − ${c}) + ${D}`;
    const frame = subjectFrame(expr);
    return {
      variantKey: key,
      exercise: {
        id,
        cardId: 3,
        subject,
        level,
        title: frame.title,
        question: frame.question,
        answerType: 'number',
        expectedNumber: ans,
        tolerance: 0.001,
        prefix: frame.prefix,
        unit: frame.unit,
        cardStepHint: `Eerst haakjes, dan keer. Let bij stap 4 op: bij − en + werk je van links naar rechts!`,
        workedSolution: [
          `Stap 1 (haakjes): ${A} − ${m} × ${diff} + ${D}`,
          `Stap 3 (×): ${A} − ${prod} + ${D}`,
          `Stap 4 (links → rechts): eerst ${A} − ${prod} = ${leftVal}, daarna ${leftVal} + ${D} = ${ans}.`,
        ],
      },
      scaffold: {
        type: 'order',
        buttonLabel: 'Eerst rekenvolgorde stap voor stap kiezen',
        expectedNumber: ans,
        prefix: frame.prefix,
        unit: frame.unit,
        example: {
          id: `scaf-${id}`,
          label: frame.title,
          expression: expr,
          answer: String(ans),
          steps: [
            {
              stage: 1,
              stageName: 'Stap 1: Haakjes',
              ruleLabel: '( )',
              before: `${A} − ${m} × `,
              highlight: `(${b} − ${c})`,
              after: ` + ${D}`,
              explanation: `Werk eerst de haakjes weg: ${b} − ${c} = ${diff}.`,
              resultExpr: `${A} − ${m} × ${diff} + ${D}`,
            },
            {
              stage: 3,
              stageName: 'Stap 3: Vermenigvuldigen',
              ruleLabel: '× en :',
              before: `${A} − `,
              highlight: `${m} × ${diff}`,
              after: ` + ${D}`,
              explanation: `Vermenigvuldigen gaat voor − en +: ${m} × ${diff} = ${prod}.`,
              resultExpr: `${A} − ${prod} + ${D}`,
            },
            {
              stage: 4,
              stageName: 'Stap 4a: + en − van links naar rechts',
              ruleLabel: '+ en − →',
              before: '',
              highlight: `${A} − ${prod}`,
              after: ` + ${D}`,
              explanation: `Werk bij − en + van links naar rechts: ${A} − ${prod} = ${leftVal}.`,
              resultExpr: `${leftVal} + ${D}`,
              needsLeftToRight: true,
              ltrChoices: [`${A} − ${prod}`, `${prod} + ${D}`],
            },
            {
              stage: 4,
              stageName: 'Stap 4b: Optellen',
              ruleLabel: '+ en −',
              before: '',
              highlight: `${leftVal} + ${D}`,
              after: '',
              explanation: `Als laatste: ${leftVal} + ${D} = ${ans}.`,
              resultExpr: String(ans),
            },
          ],
        },
      },
    };
  }

  if (key === 'c3-ltr-keerdeel') {
    const k = pickRandom([3, 4, 5]);
    const a = pickRandom([3, 4, 5]);
    const sq = a * a;
    const leftTerm = k * sq;
    const p = pickRandom([2, 3, 4]);
    const q = pickRandom([4, 5, 6]);
    const r = pickRandom([2, 3]);
    const dividend = p * q;
    const rightTerm = q * r;
    const ans = leftTerm - rightTerm;
    const expr = `${k} × ${a}² − ${dividend} : ${p} × ${r}`;
    const frame = subjectFrame(expr);
    return {
      variantKey: key,
      exercise: {
        id,
        cardId: 3,
        subject,
        level,
        title: frame.title,
        question: frame.question,
        answerType: 'number',
        expectedNumber: ans,
        tolerance: 0.001,
        prefix: frame.prefix,
        unit: frame.unit,
        cardStepHint: `Begin bij ${a}². Let bij ${dividend} : ${p} × ${r} op de regel: van links naar rechts!`,
        workedSolution: [
          `Stap 2 (kwadraat): ${k} × ${sq} − ${dividend} : ${p} × ${r}`,
          `Stap 3 (links → rechts): ${k} × ${sq} = ${leftTerm}, en ${dividend} : ${p} = ${q} → ${q} × ${r} = ${rightTerm}`,
          `Stap 4 (aftrekken): ${leftTerm} − ${rightTerm} = ${ans}.`,
        ],
      },
      scaffold: {
        type: 'order',
        buttonLabel: 'Eerst rekenvolgorde stap voor stap kiezen',
        expectedNumber: ans,
        prefix: frame.prefix,
        unit: frame.unit,
        example: {
          id: `scaf-${id}`,
          label: frame.title,
          expression: expr,
          answer: String(ans),
          steps: [
            {
              stage: 2,
              stageName: 'Stap 2: Kwadraat',
              ruleLabel: '² en √',
              before: `${k} × `,
              highlight: `${a}²`,
              after: ` − ${dividend} : ${p} × ${r}`,
              explanation: `Geen haakjes, dus eerst het kwadraat: ${a}² = ${sq}.`,
              resultExpr: `${k} × ${sq} − ${dividend} : ${p} × ${r}`,
            },
            {
              stage: 3,
              stageName: 'Stap 3a: × en : van links naar rechts',
              ruleLabel: '× en : →',
              before: '',
              highlight: `${k} × ${sq}`,
              after: ` − ${dividend} : ${p} × ${r}`,
              explanation: `Meerdere × en : in de som → begin links bij ${k} × ${sq} = ${leftTerm}.`,
              resultExpr: `${leftTerm} − ${dividend} : ${p} × ${r}`,
              needsLeftToRight: true,
              ltrChoices: [`${k} × ${sq}`, `${dividend} : ${p}`],
            },
            {
              stage: 3,
              stageName: 'Stap 3b: × en : van links naar rechts',
              ruleLabel: '× en : →',
              before: `${leftTerm} − `,
              highlight: `${dividend} : ${p}`,
              after: ` × ${r}`,
              explanation: `Werk bij ${dividend} : ${p} × ${r} van links naar rechts: ${dividend} : ${p} = ${q}.`,
              resultExpr: `${leftTerm} − ${q} × ${r}`,
              needsLeftToRight: true,
              ltrChoices: [`${dividend} : ${p}`, `${p} × ${r}`],
            },
            {
              stage: 3,
              stageName: 'Stap 3c: Vermenigvuldigen',
              ruleLabel: '× en :',
              before: `${leftTerm} − `,
              highlight: `${q} × ${r}`,
              after: '',
              explanation: `Reken de laatste keersom uit: ${q} × ${r} = ${rightTerm}.`,
              resultExpr: `${leftTerm} − ${rightTerm}`,
            },
            {
              stage: 4,
              stageName: 'Stap 4: Aftrekken',
              ruleLabel: '+ en −',
              before: '',
              highlight: `${leftTerm} − ${rightTerm}`,
              after: '',
              explanation: `Als laatste: ${leftTerm} − ${rightTerm} = ${ans}.`,
              resultExpr: String(ans),
            },
          ],
        },
      },
    };
  }

  // c3-wortel-ltr: √(s²) + m × (b − c) : d
  const s = pickRandom([5, 6, 7, 8, 9, 10]);
  const rad = s * s;
  const d = pickRandom([2, 3, 4]);
  const m = pickRandom([2, 4, 6]);
  const diff = d * pickRandom([2, 3]);
  const c = pickRandom([4, 5, 6]);
  const b = diff + c;
  const prod = m * diff;
  const divRes = prod / d;
  const ans = s + divRes;
  const expr = `√${rad} + ${m} × (${b} − ${c}) : ${d}`;
  const frame = subjectFrame(expr);
  return {
    variantKey: key,
    exercise: {
      id,
      cardId: 3,
      subject,
      level,
      title: frame.title,
      question: frame.question,
      answerType: 'number',
      expectedNumber: ans,
      tolerance: 0.001,
      prefix: frame.prefix,
      unit: frame.unit,
      cardStepHint: `1. Haakjes (${b} − ${c}), 2. Wortel √${rad}, 3. ${m} × ${diff} : ${d} van links naar rechts, 4. Optellen.`,
      workedSolution: [
        `Stap 1 (haakjes): √${rad} + ${m} × ${diff} : ${d}`,
        `Stap 2 (wortel): ${s} + ${m} × ${diff} : ${d}`,
        `Stap 3 (links → rechts): ${m} × ${diff} = ${prod}, daarna ${prod} : ${d} = ${divRes}`,
        `Stap 4 (optellen): ${s} + ${divRes} = ${ans}.`,
      ],
    },
    scaffold: {
      type: 'order',
      buttonLabel: 'Eerst rekenvolgorde stap voor stap kiezen',
      expectedNumber: ans,
      prefix: frame.prefix,
      unit: frame.unit,
      example: {
        id: `scaf-${id}`,
        label: frame.title,
        expression: expr,
        answer: String(ans),
        steps: [
          {
            stage: 1,
            stageName: 'Stap 1: Haakjes',
            ruleLabel: '( )',
            before: `√${rad} + ${m} × `,
            highlight: `(${b} − ${c})`,
            after: ` : ${d}`,
            explanation: `Eerst binnen de haakjes: ${b} − ${c} = ${diff}.`,
            resultExpr: `√${rad} + ${m} × ${diff} : ${d}`,
          },
          {
            stage: 2,
            stageName: 'Stap 2: Wortel',
            ruleLabel: '² en √',
            before: '',
            highlight: `√${rad}`,
            after: ` + ${m} × ${diff} : ${d}`,
            explanation: `Reken de wortel uit: √${rad} = ${s}.`,
            resultExpr: `${s} + ${m} × ${diff} : ${d}`,
          },
          {
            stage: 3,
            stageName: 'Stap 3a: × en : van links naar rechts',
            ruleLabel: '× en : →',
            before: `${s} + `,
            highlight: `${m} × ${diff}`,
            after: ` : ${d}`,
            explanation: `Werk bij ${m} × ${diff} : ${d} van links naar rechts: ${m} × ${diff} = ${prod}.`,
            resultExpr: `${s} + ${prod} : ${d}`,
            needsLeftToRight: true,
            ltrChoices: [`${m} × ${diff}`, `${diff} : ${d}`],
          },
          {
            stage: 3,
            stageName: 'Stap 3b: Delen',
            ruleLabel: '× en :',
            before: `${s} + `,
            highlight: `${prod} : ${d}`,
            after: '',
            explanation: `Reken de deling uit: ${prod} : ${d} = ${divRes}.`,
            resultExpr: `${s} + ${divRes}`,
          },
          {
            stage: 4,
            stageName: 'Stap 4: Optellen',
            ruleLabel: '+ en −',
            before: '',
            highlight: `${s} + ${divRes}`,
            after: '',
            explanation: `Als laatste: ${s} + ${divRes} = ${ans}.`,
            resultExpr: String(ans),
          },
        ],
      },
    },
  };
}

// ============================================================
// KAART 4: BREUKEN OPTELLEN EN AFTREKKEN
// ============================================================
function generateCard4(
  subject: Subject,
  level: DifficultyLevel,
  avoidKey?: string
): GeneratedExerciseBundle {
  const id = nextId(4);
  const basisPairs: { op: '+' | '-'; n1: number; d1: number; n2: number; d2: number }[] = [
    { op: '+', n1: 1, d1: 3, n2: 1, d2: 5 },
    { op: '+', n1: 2, d1: 5, n2: 1, d2: 3 },
    { op: '+', n1: 1, d1: 4, n2: 1, d2: 3 },
    { op: '-', n1: 3, d1: 4, n2: 1, d2: 3 },
    { op: '-', n1: 4, d1: 5, n2: 1, d2: 2 },
    { op: '+', n1: 1, d1: 2, n2: 2, d2: 7 },
  ];
  const uitdagingPairs: { op: '+' | '-'; n1: number; d1: number; n2: number; d2: number }[] = [
    { op: '+', n1: 1, d1: 6, n2: 1, d2: 4 },
    { op: '-', n1: 5, d1: 6, n2: 1, d2: 4 },
    { op: '+', n1: 1, d1: 2, n2: 1, d2: 6 },
    { op: '-', n1: 3, d1: 4, n2: 1, d2: 6 },
    { op: '+', n1: 3, d1: 10, n2: 1, d2: 6 },
    { op: '-', n1: 7, d1: 8, n2: 1, d2: 4 },
  ];

  const pool = level === 'basis' ? basisPairs : uitdagingPairs;
  const p = pickDifferent(pool, (x) => `${x.n1}/${x.d1}${x.op}${x.n2}/${x.d2}`, avoidKey);
  const cd = p.d1 * p.d2;
  const s1 = p.n1 * p.d2;
  const s2 = p.n2 * p.d1;
  const rawNum = p.op === '+' ? s1 + s2 : s1 - s2;
  const simp = simplifyFraction(rawNum, cd);
  const opSym = p.op === '+' ? '+' : '−';

  const framing: Record<Subject, { title: string; question: string }> = {
    wiskunde: {
      title: p.op === '+' ? 'Breuken optellen' : 'Breuken aftrekken',
      question: `Reken uit en vereenvoudig indien mogelijk: ${p.n1}/${p.d1} ${opSym} ${p.n2}/${p.d2}`,
    },
    economie: {
      title: 'Deel van het budget',
      question:
        p.op === '+'
          ? `Van een maandbudget gaat ${p.n1}/${p.d1} deel naar sport en ${p.n2}/${p.d2} deel naar muziek. Welk deel (als vereenvoudigde breuk) geef je samen uit?`
          : `Van een spaarbudget was ${p.n1}/${p.d1} deel beschikbaar, waarvan je ${p.n2}/${p.d2} deel uitgeeft. Welk deel (vereenvoudigd) blijft over?`,
    },
    natuurkunde: {
      title: 'Acculading berekenen',
      question:
        p.op === '+'
          ? `Een accu laadt eerst voor ${p.n1}/${p.d1} deel op en daarna nog voor ${p.n2}/${p.d2} deel. Welk deel (vereenvoudigd) is de accu nu geladen?`
          : `Een accu is voor ${p.n1}/${p.d1} gevuld en tijdens een meting wordt ${p.n2}/${p.d2} deel verbruikt. Welk deel (vereenvoudigd) is nog over?`,
    },
    scheikunde: {
      title: 'Vloeistof in een maatbeker',
      question:
        p.op === '+'
          ? `In een maatbeker giet je ${p.n1}/${p.d1} liter water en ${p.n2}/${p.d2} liter oplossing. Hoeveel liter (als vereenvoudigde breuk) zit er in totaal in de beker?`
          : `In een maatbeker zit ${p.n1}/${p.d1} liter oplossing; je giet er ${p.n2}/${p.d2} liter uit. Hoeveel liter (als vereenvoudigde breuk) blijft over?`,
    },
  };

  const f = framing[subject];
  return {
    variantKey: `${p.n1}/${p.d1}${p.op}${p.n2}/${p.d2}`,
    exercise: {
      id,
      cardId: 4,
      subject,
      level,
      title: f.title,
      question: f.question,
      answerType: 'fraction',
      expectedFraction: { num: simp.num, den: simp.den },
      cardStepHint: `Maak eerst gelijknamig op noemer ${cd} (${p.d1} × ${p.d2}), pas beide tellers aan en ${
        p.op === '+' ? 'tel ze op' : 'trek ze van elkaar af'
      }.`,
      workedSolution: [
        `Gelijknamig maken: ${p.d1} × ${p.d2} = ${cd}.`,
        `Tellers aanpassen: ${p.n1}/${p.d1} = ${s1}/${cd} en ${p.n2}/${p.d2} = ${s2}/${cd}.`,
        `${p.op === '+' ? 'Optellen' : 'Aftrekken'}: ${s1}/${cd} ${opSym} ${s2}/${cd} = ${rawNum}/${cd}${
          simp.canSimplify ? ` = ${simp.num}/${simp.den} (boven en onder : ${simp.divisor})` : ''
        }.`,
      ],
    },
    scaffold: {
      type: 'fraction',
      buttonLabel: 'Eerst breuk stap voor stap opzetten',
      kind: 'add-sub',
      problem: {
        id: `scaf-${id}`,
        op: p.op,
        n1: p.n1,
        d1: p.d1,
        n2: p.n2,
        d2: p.d2,
        label: `${p.n1}/${p.d1} ${opSym} ${p.n2}/${p.d2}`,
      },
    },
  };
}

// ============================================================
// KAART 5: BREUKEN VERMENIGVULDIGEN
// ============================================================
function generateCard5(
  subject: Subject,
  level: DifficultyLevel,
  avoidKey?: string
): GeneratedExerciseBundle {
  const id = nextId(5);
  const basisPairs = [
    { n1: 2, d1: 3, n2: 3, d2: 5 },
    { n1: 3, d1: 4, n2: 2, d2: 5 },
    { n1: 2, d1: 5, n2: 5, d2: 6 },
    { n1: 3, d1: 5, n2: 1, d2: 3 },
  ];
  const uitdagingPairs = [
    { n1: 3, d1: 8, n2: 4, d2: 9 },
    { n1: 5, d1: 6, n2: 3, d2: 10 },
    { n1: 4, d1: 9, n2: 3, d2: 8 },
    { n1: 6, d1: 7, n2: 5, d2: 12 },
  ];

  const pool = level === 'basis' ? basisPairs : uitdagingPairs;
  const p = pickDifferent(pool, (x) => `${x.n1}/${x.d1}x${x.n2}/${x.d2}`, avoidKey);
  const rawNum = p.n1 * p.n2;
  const rawDen = p.d1 * p.d2;
  const simp = simplifyFraction(rawNum, rawDen);

  const framing: Record<Subject, { title: string; question: string }> = {
    wiskunde: {
      title: 'Breuken vermenigvuldigen',
      question: `Reken uit en vereenvoudig zo ver mogelijk: ${p.n1}/${p.d1} × ${p.n2}/${p.d2}`,
    },
    economie: {
      title: 'Deel van de winkelvoorraad',
      question: `Een winkel verkoopt ${p.n1}/${p.d1} van de voorraad. Daarvan ging ${p.n2}/${p.d2} deel met korting weg. Welk deel (vereenvoudigd) van de hele voorraad was dat?`,
    },
    natuurkunde: {
      title: 'Rendement in twee stappen',
      question: `Een apparaat zet ${p.n1}/${p.d1} van de energie nuttig om, en ${p.n2}/${p.d2} deel daarvan bereikt de sensor. Welk deel (vereenvoudigd) van de beginenergie bereikt de sensor?`,
    },
    scheikunde: {
      title: 'Deel van een voorraadfles',
      question: `In een fles zit ${p.n1}/${p.d1} liter oplossing. Voor een proef gebruik je ${p.n2}/${p.d2} deel van deze inhoud. Hoeveel liter (als vereenvoudigde breuk) gebruik je?`,
    },
  };

  const f = framing[subject];
  return {
    variantKey: `${p.n1}/${p.d1}x${p.n2}/${p.d2}`,
    exercise: {
      id,
      cardId: 5,
      subject,
      level,
      title: f.title,
      question: f.question,
      answerType: 'fraction',
      expectedFraction: { num: simp.num, den: simp.den },
      cardStepHint: `Teller × teller (${p.n1} × ${p.n2}) en noemer × noemer (${p.d1} × ${p.d2}). Vergeet niet te vereenvoudigen!`,
      workedSolution: [
        `Tellers × tellers: ${p.n1} × ${p.n2} = ${rawNum}.`,
        `Noemers × noemers: ${p.d1} × ${p.d2} = ${rawDen} → ${rawNum}/${rawDen}.`,
        `Vereenvoudigen (boven en onder : ${simp.divisor}): ${simp.num}/${simp.den}.`,
      ],
    },
    scaffold: {
      type: 'fraction',
      buttonLabel: 'Eerst breuk stap voor stap opzetten',
      kind: 'multiply',
      problem: {
        id: `scaf-${id}`,
        op: '×',
        n1: p.n1,
        d1: p.d1,
        n2: p.n2,
        d2: p.d2,
        label: `${p.n1}/${p.d1} × ${p.n2}/${p.d2}`,
      },
    },
  };
}

// ============================================================
// KAART 6: BREUKEN DELEN
// ============================================================
function generateCard6(
  subject: Subject,
  level: DifficultyLevel,
  avoidKey?: string
): GeneratedExerciseBundle {
  const id = nextId(6);

  if (subject === 'wiskunde') {
    const pairs =
      level === 'basis'
        ? [
            { n1: 2, d1: 5, n2: 3, d2: 4 },
            { n1: 3, d1: 7, n2: 2, d2: 5 },
            { n1: 1, d1: 4, n2: 2, d2: 3 },
          ]
        : [
            { n1: 3, d1: 4, n2: 9, d2: 10 },
            { n1: 4, d1: 5, n2: 6, d2: 7 },
            { n1: 5, d1: 6, n2: 5, d2: 8 },
          ];
    const p = pickDifferent(pairs, (x) => `${x.n1}/${x.d1}:${x.n2}/${x.d2}`, avoidKey);
    const rawNum = p.n1 * p.d2;
    const rawDen = p.d1 * p.n2;
    const simp = simplifyFraction(rawNum, rawDen);
    return {
      variantKey: `${p.n1}/${p.d1}:${p.n2}/${p.d2}`,
      exercise: {
        id,
        cardId: 6,
        subject,
        level,
        title: 'Breuken delen',
        question: `Reken uit en vereenvoudig indien mogelijk: ${p.n1}/${p.d1} : ${p.n2}/${p.d2}`,
        answerType: 'fraction',
        expectedFraction: { num: simp.num, den: simp.den },
        cardStepHint: `Draai ${p.n2}/${p.d2} om naar ${p.d2}/${p.n2}, verander : in × en vermenigvuldig.`,
        workedSolution: [
          `Achterste breuk omdraaien en : wordt × → ${p.n1}/${p.d1} × ${p.d2}/${p.n2}.`,
          `Uitwerken: (${p.n1} × ${p.d2}) / (${p.d1} × ${p.n2}) = ${rawNum}/${rawDen}${
            simp.canSimplify ? ` = ${simp.num}/${simp.den}` : ''
          }.`,
        ],
      },
      scaffold: {
        type: 'fraction',
        buttonLabel: 'Eerst breuk stap voor stap opzetten',
        kind: 'divide',
        problem: {
          id: `scaf-${id}`,
          op: ':',
          n1: p.n1,
          d1: p.d1,
          n2: p.n2,
          d2: p.d2,
          label: `${p.n1}/${p.d1} : ${p.n2}/${p.d2}`,
        },
      },
    };
  }

  // Praktijksommen met mooi geheel getal als einduitkomst
  const wholePairs = [
    { n1: 3, d1: 4, n2: 1, d2: 8 }, // 6
    { n1: 2, d1: 3, n2: 1, d2: 6 }, // 4
    { n1: 4, d1: 5, n2: 2, d2: 15 }, // 6
    { n1: 3, d1: 5, n2: 3, d2: 10 }, // 2
    { n1: 5, d1: 6, n2: 1, d2: 6 }, // 5
    { n1: 3, d1: 4, n2: 1, d2: 12 }, // 9
  ];
  const p = pickDifferent(wholePairs, (x) => `${x.n1}/${x.d1}:${x.n2}/${x.d2}`, avoidKey);
  const rawNum = p.n1 * p.d2;
  const rawDen = p.d1 * p.n2;
  const ans = rawNum / rawDen;

  const framing: Record<Exclude<Subject, 'wiskunde'>, { title: string; question: string; unit: string }> = {
    economie: {
      title: 'Porties verdelen',
      question: `Een winkelier heeft ${p.n1}/${p.d1} taart over en snijdt stukken van ${p.n2}/${p.d2} taart. Hoeveel stukken krijgt hij precies?`,
      unit: 'stukken',
    },
    natuurkunde: {
      title: 'Snelheid met breuken',
      question: `Een klein robotwagentje rijdt ${p.n1}/${p.d1} meter in ${p.n2}/${p.d2} seconde. Wat is de snelheid in m/s (afstand : tijd)?`,
      unit: 'm/s',
    },
    scheikunde: {
      title: 'Reageerbuisjes vullen',
      question: `Je hebt ${p.n1}/${p.d1} liter vloeistof en vult er buisjes van ${p.n2}/${p.d2} liter mee. Hoeveel buisjes kun je precies vullen?`,
      unit: 'buisjes',
    },
  };

  const f = framing[subject];
  return {
    variantKey: `${p.n1}/${p.d1}:${p.n2}/${p.d2}`,
    exercise: {
      id,
      cardId: 6,
      subject,
      level,
      title: f.title,
      question: f.question,
      answerType: 'number',
      expectedNumber: ans,
      tolerance: 0.001,
      unit: f.unit,
      cardStepHint: `Bereken ${p.n1}/${p.d1} : ${p.n2}/${p.d2} door ${p.n2}/${p.d2} om te draaien naar ${p.d2}/${p.n2} en keer te doen.`,
      workedSolution: [
        `Som: ${p.n1}/${p.d1} : ${p.n2}/${p.d2} = ${p.n1}/${p.d1} × ${p.d2}/${p.n2}.`,
        `Uitwerken: ${rawNum}/${rawDen} = ${ans} ${f.unit}.`,
      ],
    },
    scaffold: {
      type: 'fraction',
      buttonLabel: 'Eerst breuk stap voor stap opzetten',
      kind: 'divide',
      problem: {
        id: `scaf-${id}`,
        op: ':',
        n1: p.n1,
        d1: p.d1,
        n2: p.n2,
        d2: p.d2,
        label: `${p.n1}/${p.d1} : ${p.n2}/${p.d2}`,
        wholeUnit: f.unit,
      },
    },
  };
}

// ============================================================
// KAART 7: METRIEK STELSEL
// ============================================================
function generateCard7(
  subject: Subject,
  level: DifficultyLevel,
  avoidKey?: string
): GeneratedExerciseBundle {
  const id = nextId(7);

  interface MetricTemplate {
    key: string;
    level: DifficultyLevel;
    dimension: 'lengte' | 'oppervlakte' | 'inhoud';
    startId: string;
    targetId: string;
    startUnitDisplay: string;
    targetLabel: string;
    answerUnit: string;
    direction: 'multiply' | 'divide';
    factor: number;
    correctFactorLabel: string;
    factorChoices: { label: string; correct: boolean; reason?: string }[];
    bridgeNote?: string;
    values: number[];
    questionFor: (val: number, subject: Subject) => { title: string; question: string };
  }

  const templates: MetricTemplate[] = [
    {
      key: 'c7-ha-m2',
      level: 'basis',
      dimension: 'oppervlakte',
      startId: 'hm2',
      targetId: 'm2',
      startUnitDisplay: 'hm²',
      targetLabel: 'm²',
      answerUnit: 'm²',
      direction: 'multiply',
      factor: 10000,
      correctFactorLabel: '× 10.000',
      factorChoices: [
        { label: '× 100', correct: false, reason: 'Van hm² → dam² → m² zijn 2 stappen, niet 1.' },
        { label: '× 1.000', correct: false, reason: 'Elke oppervlaktestap is × 100 (2 nullen), dus 2 stappen = 4 nullen (× 10.000).' },
        { label: '× 10.000', correct: true },
        { label: '× 100.000', correct: false, reason: '2 stappen van × 100 is × 10.000 (4 nullen).' },
      ],
      values: [0.4, 0.65, 1.2, 2.5, 3.4],
      questionFor: (v, subj) => ({
        title: subj === 'economie' ? 'Landbouwgrond omrekenen' : 'Oppervlakte in hectare',
        question: `Een terrein heeft een oppervlakte van ${formatNL(
          v
        )} hectare (hm²). Hoeveel m² is dat?`,
      }),
    },
    {
      key: 'c7-are-m2',
      level: 'basis',
      dimension: 'oppervlakte',
      startId: 'dam2',
      targetId: 'm2',
      startUnitDisplay: 'dam²',
      targetLabel: 'm²',
      answerUnit: 'm²',
      direction: 'multiply',
      factor: 100,
      correctFactorLabel: '× 100',
      factorChoices: [
        { label: '× 10', correct: false, reason: 'Bij oppervlakte (²) is elke stap × 100, niet × 10!' },
        { label: '× 100', correct: true },
        { label: '× 1.000', correct: false, reason: 'Oppervlakte gaat met 2 nullen per stap (× 100).' },
        { label: '× 10.000', correct: false, reason: 'Van dam² naar m² is maar 1 stap naar rechts.' },
      ],
      values: [2.5, 3.8, 6.2, 8.5, 12],
      questionFor: (v) => ({
        title: 'Bouwgrond in are',
        question: `Een kavel bouwgrond is ${formatNL(v)} are (dam²) groot. Hoeveel m² is dat?`,
      }),
    },
    {
      key: 'c7-km-m',
      level: 'basis',
      dimension: 'lengte',
      startId: 'km',
      targetId: 'm',
      startUnitDisplay: 'km',
      targetLabel: 'm',
      answerUnit: 'm',
      direction: 'multiply',
      factor: 1000,
      correctFactorLabel: '× 1.000',
      factorChoices: [
        { label: '× 10', correct: false, reason: 'Van km naar m zijn 3 stappen op de lengtetrap.' },
        { label: '× 100', correct: false, reason: 'Tel de stappen: km → hm → dam → m zijn 3 stappen (× 1.000).' },
        { label: '× 1.000', correct: true },
        { label: '× 10.000', correct: false, reason: '3 stappen van × 10 is × 1.000, niet × 10.000.' },
      ],
      values: [1.4, 2.75, 4.2, 6.5],
      questionFor: (v) => ({
        title: 'Afstand van km naar meter',
        question: `Een meettraject is ${formatNL(v)} km lang. Hoeveel meter (m) is dat?`,
      }),
    },
    {
      key: 'c7-m3-l',
      level: 'uitdaging',
      dimension: 'inhoud',
      startId: 'm3',
      targetId: 'l',
      startUnitDisplay: 'm³',
      targetLabel: 'l',
      answerUnit: 'liter',
      direction: 'multiply',
      factor: 1000,
      correctFactorLabel: '× 1.000',
      factorChoices: [
        { label: '× 10', correct: false, reason: 'Van m³ naar dm³ (= liter) is een kubieke stap van × 1.000.' },
        { label: '× 100', correct: false, reason: 'Bij inhoud (³) hoort een stap van 3 nullen (× 1.000).' },
        { label: '× 1.000', correct: true },
        { label: '× 10.000', correct: false, reason: '1 stap op de kubieke trap is precies × 1.000.' },
      ],
      bridgeNote: 'Gebruik de brug: 1 dm³ is precies gelijk aan 1 liter!',
      values: [0.12, 0.24, 0.35, 0.45, 1.6],
      questionFor: (v) => ({
        title: 'Inhoud van m³ (kuub) naar liter',
        question: `Een waterbak heeft een inhoud van ${formatNL(
          v
        )} m³ (kuub). Hoeveel liter water past erin?`,
      }),
    },
    {
      key: 'c7-ml-dm3',
      level: 'uitdaging',
      dimension: 'inhoud',
      startId: 'ml',
      targetId: 'dm3',
      startUnitDisplay: 'ml',
      targetLabel: 'dm³',
      answerUnit: 'dm³',
      direction: 'divide',
      factor: 1000,
      correctFactorLabel: ': 1.000',
      factorChoices: [
        { label: ': 10', correct: false, reason: 'Van ml naar liter (= dm³) zijn 3 stappen op de liter-rij (: 1.000).' },
        { label: ': 100', correct: false, reason: 'Tel de stappen: ml → cl → dl → l zijn 3 stappen (: 1.000).' },
        { label: ': 1.000', correct: true },
        { label: ': 10.000', correct: false, reason: '3 stappen op de liter-rij is precies : 1.000.' },
      ],
      bridgeNote: 'Gebruik de brug: 1 liter = 1 dm³ én 1 ml = 1 cm³!',
      values: [40, 75, 150, 350, 620],
      questionFor: (v) => ({
        title: 'Maatcilinder: ml naar dm³',
        question: `Je meet ${formatNL(v)} ml vloeistof af in een maatcilinder. Hoeveel dm³ is dat?`,
      }),
    },
    {
      key: 'c7-l-cm3',
      level: 'uitdaging',
      dimension: 'inhoud',
      startId: 'l',
      targetId: 'cm3',
      startUnitDisplay: 'l',
      targetLabel: 'cm³',
      answerUnit: 'cm³',
      direction: 'multiply',
      factor: 1000,
      correctFactorLabel: '× 1.000',
      factorChoices: [
        { label: '× 10', correct: false, reason: 'Van liter naar ml (= cm³) zijn 3 stappen op de liter-rij (× 1.000).' },
        { label: '× 100', correct: false, reason: 'Tel de stappen: l → dl → cl → ml zijn 3 stappen (× 1.000).' },
        { label: '× 1.000', correct: true },
        { label: '× 10.000', correct: false, reason: '1 liter = 1 dm³ = 1.000 cm³.' },
      ],
      bridgeNote: 'Gebruik de brug: 1 liter = 1 dm³ én 1 ml = 1 cm³!',
      values: [0.25, 0.4, 0.85, 1.25, 2.4],
      questionFor: (v) => ({
        title: 'Liter omrekenen naar cm³',
        question: `In een fles zit ${formatNL(v)} liter vloeistof. Hoeveel cm³ is dat?`,
      }),
    },
  ];

  const pool = templates.filter((t) => t.level === level);
  const chosen = pickDifferent(pool.length > 0 ? pool : templates, (t) => t.key, avoidKey);
  const startVal = pickRandom(chosen.values);
  const expected =
    chosen.direction === 'multiply'
      ? Number((startVal * chosen.factor).toFixed(4))
      : Number((startVal / chosen.factor).toFixed(4));
  const text = chosen.questionFor(startVal, subject);

  return {
    variantKey: chosen.key,
    exercise: {
      id,
      cardId: 7,
      subject,
      level,
      title: text.title,
      question: text.question,
      answerType: 'number',
      expectedNumber: expected,
      tolerance: Math.max(0.0005, Math.abs(expected) * 0.0005),
      unit: chosen.answerUnit,
      cardStepHint: `Gebruik de juiste trap (${chosen.dimension}) en reken uit met ${chosen.correctFactorLabel}.${
        chosen.bridgeNote ? ` ${chosen.bridgeNote}` : ''
      }`,
      workedSolution: [
        `Trap: ${chosen.dimension} — van ${chosen.startUnitDisplay} naar ${chosen.targetLabel} is ${chosen.correctFactorLabel}.`,
        `${formatNL(startVal)} ${chosen.correctFactorLabel} = ${formatNL(expected, 4)} ${chosen.answerUnit}.`,
      ],
    },
    scaffold: {
      type: 'metric',
      buttonLabel: 'Eerst op de metrieke trap zetten',
      problem: {
        id: `scaf-${id}`,
        label: text.title,
        prompt: text.question,
        dimension: chosen.dimension,
        startId: chosen.startId,
        targetId: chosen.targetId,
        startValue: startVal,
        startDisplay: `${formatNL(startVal)} ${chosen.startUnitDisplay}`,
        targetLabel: chosen.targetLabel,
        direction: chosen.direction,
        factorChoices: chosen.factorChoices,
        correctFactorLabel: chosen.correctFactorLabel,
        expectedAnswer: expected,
        answerUnit: chosen.answerUnit,
        hint: `${formatNL(startVal)} ${chosen.correctFactorLabel} = ${formatNL(expected, 4)} ${chosen.answerUnit}.`,
        bridgeNote: chosen.bridgeNote,
      },
    },
  };
}

// ============================================================
// KAART 8: SNELHEID BEREKENEN
// ============================================================
function generateCard8(
  subject: Subject,
  level: DifficultyLevel,
  avoidKey?: string
): GeneratedExerciseBundle {
  const id = nextId(8);
  const variants =
    level === 'basis' ? ['c8-min-ms', 'c8-ms-kmh'] : ['c8-minsec-kmh', 'c8-cm-ms'];
  const key = pickDifferent(variants, (k) => k, avoidKey);

  if (key === 'c8-min-ms') {
    const speed = pickRandom([3, 4, 5, 6]);
    const mins = pickRandom([2, 3, 4]);
    const secs = mins * 60;
    const dist = speed * secs;
    return {
      variantKey: key,
      exercise: {
        id,
        cardId: 8,
        subject,
        level,
        title: 'Snelheid in m/s uitrekenen',
        question: `Een sporter legt ${dist} meter af in precies ${mins} minuten. Wat is de snelheid in m/s?`,
        answerType: 'number',
        expectedNumber: speed,
        tolerance: 0.01,
        unit: 'm/s',
        cardStepHint: `Reken eerst ${mins} minuten om naar seconden (${mins} × 60 = ${secs} sec) en deel daarna ${dist} meter door ${secs}.`,
        workedSolution: [
          `Stap 1 (tijd): ${mins} × 60 = ${secs} seconden.`,
          `Stap 2 (verhoudingstabel naar 1 sec): ${dist} : ${secs} = ${speed} m/s.`,
        ],
      },
      scaffold: {
        type: 'ratio',
        buttonLabel: 'Eerst verhoudingstabel invullen',
        problem: {
          id: `scaf-${id}`,
          label: 'Snelheid in m/s',
          story: `Een sporter legt ${dist} meter af in ${mins} minuten.`,
          rowHeaders: ['Afstand', 'Tijd'],
          topUnit: 'm',
          bottomUnit: 'sec',
          knownRow: 'bottom',
          startTop: dist,
          startBottom: secs,
          targetKnown: 1,
          expectedTableAnswer: speed,
          tableAnswerUnit: 'm/s',
          tableTolerance: 0.01,
          prepStep: {
            prompt: `Reken eerst ${mins} minuten om naar seconden:`,
            choices: [`${mins * 30} sec`, `${secs} sec`, `${mins * 100} sec`],
            correctChoice: `${secs} sec`,
            explanation: `${mins} minuten × 60 = ${secs} seconden.`,
          },
        },
      },
    };
  }

  if (key === 'c8-ms-kmh') {
    const ms = pickRandom([5, 10, 12, 15, 20, 25]);
    const metersHour = ms * 3600;
    const kmh = Number((metersHour / 1000).toFixed(1));
    const vehicle = pickRandom(['bezorgbusje', 'scooter', 'trein', 'wielrenner']);
    return {
      variantKey: key,
      exercise: {
        id,
        cardId: 8,
        subject,
        level,
        title: 'Van m/s naar km/uur',
        question: `Een ${vehicle} rijdt precies ${ms} m/s. Hoeveel km/uur is dat?`,
        answerType: 'number',
        expectedNumber: kmh,
        tolerance: 0.05,
        unit: 'km/uur',
        cardStepHint: `Zet ${ms} m in 1 sec in de tabel, reken naar 3600 sec (× 3600) en deel door 1000 voor km/uur.`,
        workedSolution: [
          `Afstand in 1 uur (3600 sec): ${ms} × 3600 = ${formatNL(metersHour, 0)} meter.`,
          `Omrekenen naar km: ${formatNL(metersHour, 0)} : 1000 = ${formatNL(kmh, 1)} km/uur.`,
        ],
      },
      scaffold: {
        type: 'ratio',
        buttonLabel: 'Eerst verhoudingstabel invullen',
        problem: {
          id: `scaf-${id}`,
          label: 'Van m/s naar km/uur',
          story: `Een ${vehicle} rijdt ${ms} m in 1 sec. Bereken de snelheid in km/uur.`,
          rowHeaders: ['Afstand', 'Tijd'],
          topUnit: 'm',
          bottomUnit: 'sec',
          knownRow: 'bottom',
          startTop: ms,
          startBottom: 1,
          targetKnown: 3600,
          expectedTableAnswer: metersHour,
          tableAnswerUnit: 'm',
          tableTolerance: 1,
          finalStep: {
            title: 'Omrekenen naar km/uur',
            prompt: `De afstand in 1 uur (3600 sec) is ${formatNL(
              metersHour,
              0
            )} meter. Hoeveel km/uur is dat?`,
            hint: `${formatNL(metersHour, 0)} : 1.000 = ?`,
            expected: kmh,
            unit: 'km/uur',
            tolerance: 0.05,
            explanation: `${formatNL(metersHour, 0)} m : 1.000 = ${formatNL(kmh, 1)} km/uur.`,
          },
        },
      },
    };
  }

  if (key === 'c8-minsec-kmh') {
    const combo = pickRandom([
      { mins: 1, extraSec: 30, ms: 5 },
      { mins: 2, extraSec: 20, ms: 5 },
      { mins: 2, extraSec: 24, ms: 5 },
      { mins: 1, extraSec: 40, ms: 6 },
      { mins: 2, extraSec: 30, ms: 4 },
    ]);
    const secs = combo.mins * 60 + combo.extraSec;
    const dist = combo.ms * secs;
    const metersHour = combo.ms * 3600;
    const kmh = Number((metersHour / 1000).toFixed(1));
    return {
      variantKey: key,
      exercise: {
        id,
        cardId: 8,
        subject,
        level,
        title: 'Snelheid in km/uur berekenen',
        question: `Een fietser legt ${dist} meter af in ${combo.mins} ${
          combo.mins === 1 ? 'minuut' : 'minuten'
        } en ${combo.extraSec} seconden. Hoeveel km/uur fietst zij?`,
        answerType: 'number',
        expectedNumber: kmh,
        tolerance: 0.05,
        unit: 'km/uur',
        cardStepHint: `Reken de tijd eerst om naar seconden (${secs} sec), reken via 1 sec naar 3600 sec en deel door 1000.`,
        workedSolution: [
          `Stap 1 (tijd): ${combo.mins} × 60 + ${combo.extraSec} = ${secs} seconden.`,
          `Stap 2 (tabel via 1 sec naar 3600 sec): ${dist} : ${secs} = ${combo.ms} m/s → × 3600 = ${formatNL(
            metersHour,
            0
          )} m.`,
          `Stap 3 (km/uur): ${formatNL(metersHour, 0)} : 1000 = ${formatNL(kmh, 1)} km/uur.`,
        ],
      },
      scaffold: {
        type: 'ratio',
        buttonLabel: 'Eerst verhoudingstabel invullen',
        problem: {
          id: `scaf-${id}`,
          label: 'Snelheid in km/uur',
          story: `Een fietser legt ${dist} meter af in ${combo.mins} min ${combo.extraSec} sec.`,
          rowHeaders: ['Afstand', 'Tijd'],
          topUnit: 'm',
          bottomUnit: 'sec',
          knownRow: 'bottom',
          startTop: dist,
          startBottom: secs,
          targetKnown: 3600,
          expectedTableAnswer: metersHour,
          tableAnswerUnit: 'm',
          tableTolerance: 1,
          prepStep: {
            prompt: `Reken eerst ${combo.mins} min en ${combo.extraSec} sec om naar seconden:`,
            choices: [
              `${combo.mins * 100 + combo.extraSec} sec`,
              `${secs} sec`,
              `${secs - 20} sec`,
            ],
            correctChoice: `${secs} sec`,
            explanation: `${combo.mins} × 60 = ${combo.mins * 60} sec, en + ${combo.extraSec} = ${secs} seconden.`,
          },
          finalStep: {
            title: 'Omrekenen naar km/uur',
            prompt: `De fietser legt ${formatNL(
              metersHour,
              0
            )} meter af in 1 uur (3600 sec). Hoeveel km/uur is dat?`,
            hint: `${formatNL(metersHour, 0)} : 1.000 = ?`,
            expected: kmh,
            unit: 'km/uur',
            tolerance: 0.05,
            explanation: `${formatNL(metersHour, 0)} m : 1.000 = ${formatNL(kmh, 1)} km/uur.`,
          },
        },
      },
    };
  }

  // c8-cm-ms
  const speed = pickRandom([0.15, 0.2, 0.25, 0.3]);
  const secs = pickRandom([8, 10, 12, 16]);
  const meters = Number((speed * secs).toFixed(2));
  const cm = Math.round(meters * 100);
  return {
    variantKey: key,
    exercise: {
      id,
      cardId: 8,
      subject,
      level,
      title: 'Snelheid met cm naar meter',
      question: `In een proefopstelling beweegt een balletje ${cm} cm in ${secs} seconden. Hoeveel m/s is dat?`,
      answerType: 'number',
      expectedNumber: speed,
      tolerance: 0.005,
      unit: 'm/s',
      cardStepHint: `Reken eerst ${cm} cm om naar meter (: 100 = ${formatNL(
        meters
      )} m) en deel daarna door ${secs} seconden.`,
      workedSolution: [
        `Stap 1 (eenheid): ${cm} cm : 100 = ${formatNL(meters)} meter.`,
        `Stap 2 (tabel naar 1 sec): ${formatNL(meters)} : ${secs} = ${formatNL(speed, 2)} m/s.`,
      ],
    },
    scaffold: {
      type: 'ratio',
      buttonLabel: 'Eerst verhoudingstabel invullen',
      problem: {
        id: `scaf-${id}`,
        label: 'Snelheid in m/s',
        story: `Een balletje beweegt ${cm} cm in ${secs} seconden.`,
        rowHeaders: ['Afstand', 'Tijd'],
        topUnit: 'm',
        bottomUnit: 'sec',
        knownRow: 'bottom',
        startTop: meters,
        startBottom: secs,
        targetKnown: 1,
        expectedTableAnswer: speed,
        tableAnswerUnit: 'm/s',
        tableTolerance: 0.005,
        prepStep: {
          prompt: `Reken eerst ${cm} cm om naar meter (m):`,
          choices: [
            `${formatNL(meters / 10, 3)} m`,
            `${formatNL(meters, 2)} m`,
            `${formatNL(meters * 10, 1)} m`,
          ],
          correctChoice: `${formatNL(meters, 2)} m`,
          explanation: `${cm} cm : 100 = ${formatNL(meters, 2)} meter.`,
        },
      },
    },
  };
}

// ============================================================
// HOOFDFUNCTIE
// ============================================================
export function generateExtraExercise(
  cardId: CardId,
  subjectFilter: 'alle' | Subject,
  levelFilter: 'alle' | DifficultyLevel,
  avoidKey?: string
): GeneratedExerciseBundle {
  const subject = resolveSubject(subjectFilter);
  const level = resolveLevel(levelFilter);

  // Zorg dat gcd gebruikt blijft als helper voor eventuele toekomstige uitbreidingen
  void gcd;

  switch (cardId) {
    case 1:
      return generateCard1(subject, level, avoidKey);
    case 2:
      return generateCard2(subject, level, avoidKey);
    case 3:
      return generateCard3(subject, level, avoidKey);
    case 4:
      return generateCard4(subject, level, avoidKey);
    case 5:
      return generateCard5(subject, level, avoidKey);
    case 6:
      return generateCard6(subject, level, avoidKey);
    case 7:
      return generateCard7(subject, level, avoidKey);
    case 8:
      return generateCard8(subject, level, avoidKey);
  }
}
