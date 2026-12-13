/**
 * Hulpfuncties voor Nederlandse getalnotatie, breuken, rekenvolgorde en metriek stelsel.
 */

export function parseNL(input: string): number | null {
  const cleaned = input.trim().replace(/\s+/g, '').replace(',', '.');
  if (cleaned === '' || cleaned === '-' || cleaned === '.') return null;
  const val = Number(cleaned);
  return Number.isFinite(val) ? val : null;
}

/**
 * Tolerante antwoordparser voor Nederlandse leerlingen:
 * accepteert komma's, punten, optionele eenheden/euroteken en duizendtallen-punten (zoals 18.000).
 */
export function parseAnswerNL(input: string, expectedValue: number): number | null {
  const stripped = input
    .trim()
    .replace(/€|eur|euro/gi, '')
    .replace(/\s+/g, '');
  if (!stripped) return null;

  // Als er zowel een punt als een komma in staat (bijv. 18.000,5), is de punt een duizendtallen-scheider
  if (stripped.includes('.') && stripped.includes(',')) {
    const val = Number(stripped.replace(/\./g, '').replace(',', '.'));
    return Number.isFinite(val) ? val : null;
  }

  // Als het verwachte antwoord >= 1000 is en de leerling bijv. 18.000 typt
  if (expectedValue >= 1000 && /^-?\d{1,3}(\.\d{3})+$/.test(stripped)) {
    const asThousands = Number(stripped.replace(/\./g, ''));
    if (Number.isFinite(asThousands)) return asThousands;
  }

  return parseNL(stripped);
}

export function formatNL(value: number, maxDecimals = 3): string {
  if (!Number.isFinite(value)) return '—';
  // Vermijd -0 en floating-point ruis zoals 0.30000000000000004
  const rounded = Number(value.toFixed(maxDecimals));
  const safe = Object.is(rounded, -0) ? 0 : rounded;
  return new Intl.NumberFormat('nl-NL', {
    maximumFractionDigits: maxDecimals,
    minimumFractionDigits: 0,
  }).format(safe);
}

export function formatEuro(value: number): string {
  if (!Number.isFinite(value)) return '€ 0,00';
  return new Intl.NumberFormat('nl-NL', {
    style: 'currency',
    currency: 'EUR',
  }).format(value);
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function simplifyFraction(numerator: number, denominator: number): {
  num: number;
  den: number;
  divisor: number;
  canSimplify: boolean;
} {
  if (denominator === 0) {
    return { num: numerator, den: denominator, divisor: 1, canSimplify: false };
  }
  let n = numerator;
  let d = denominator;
  if (d < 0) {
    n = -n;
    d = -d;
  }
  if (n === 0) {
    return { num: 0, den: 1, divisor: Math.abs(d), canSimplify: Math.abs(d) > 1 };
  }
  const divisor = gcd(n, d);
  return {
    num: n / divisor,
    den: d / divisor,
    divisor,
    canSimplify: divisor > 1,
  };
}

export interface OrderStep {
  stage: 1 | 2 | 3 | 4;
  stageName: string;
  ruleLabel: string;
  before: string;
  highlight: string;
  after: string;
  explanation: string;
  resultExpr: string;
  needsLeftToRight?: boolean;
  ltrChoices?: [string, string];
}

export interface OrderExample {
  id: string;
  label: string;
  expression: string;
  answer: string;
  note?: string;
  steps: OrderStep[];
}

export const ORDER_OF_OPS_EXAMPLES: OrderExample[] = [
  {
    id: 'kaart-voorbeeld',
    label: 'Voorbeeld van de rekenkaart',
    expression: '8² + (24 − 4) : 2',
    answer: '74',
    note: 'Op de gedrukte kaart stond per ongeluk 23 in de opgave en 24 in stap 1; hier klopt de hele som netjes op 74.',
    steps: [
      {
        stage: 1,
        stageName: 'Stap 1: Haakjes',
        ruleLabel: '( )',
        before: '8² + ',
        highlight: '(24 − 4)',
        after: ' : 2',
        explanation: 'Reken eerst alles binnen de haakjes uit: 24 − 4 = 20.',
        resultExpr: '8² + 20 : 2',
      },
      {
        stage: 2,
        stageName: 'Stap 2: Kwadraat en wortel',
        ruleLabel: '² en √',
        before: '',
        highlight: '8²',
        after: ' + 20 : 2',
        explanation: 'Reken nu het kwadraat uit: 8² = 8 × 8 = 64.',
        resultExpr: '64 + 20 : 2',
      },
      {
        stage: 3,
        stageName: 'Stap 3: Vermenigvuldigen en delen',
        ruleLabel: '× en :',
        before: '64 + ',
        highlight: '20 : 2',
        after: '',
        explanation: 'Delen gaat vóór optellen: 20 : 2 = 10.',
        resultExpr: '64 + 10',
      },
      {
        stage: 4,
        stageName: 'Stap 4: Optellen en aftrekken',
        ruleLabel: '+ en −',
        before: '',
        highlight: '64 + 10',
        after: '',
        explanation: 'Tel als laatste de overgebleven getallen bij elkaar op: 64 + 10 = 74.',
        resultExpr: '74',
      },
    ],
  },
  {
    id: 'links-naar-rechts',
    label: 'Van links naar rechts (× en :)',
    expression: '36 : 4 × 3 + √25',
    answer: '32',
    note: 'Delen en vermenigvuldigen zijn even belangrijk: werk altijd van links naar rechts!',
    steps: [
      {
        stage: 2,
        stageName: 'Stap 2: Kwadraat en wortel',
        ruleLabel: '² en √',
        before: '36 : 4 × 3 + ',
        highlight: '√25',
        after: '',
        explanation: 'Er staan geen haakjes, dus we beginnen bij de wortel: √25 = 5.',
        resultExpr: '36 : 4 × 3 + 5',
      },
      {
        stage: 3,
        stageName: 'Stap 3a: × en : van links naar rechts',
        ruleLabel: '× en : →',
        before: '',
        highlight: '36 : 4',
        after: ' × 3 + 5',
        explanation: 'De : staat links van de ×, dus eerst 36 : 4 = 9 (niet eerst 4 × 3!).',
        resultExpr: '9 × 3 + 5',
        needsLeftToRight: true,
        ltrChoices: ['36 : 4', '4 × 3'],
      },
      {
        stage: 3,
        stageName: 'Stap 3b: Vermenigvuldigen (×)',
        ruleLabel: '× en :',
        before: '',
        highlight: '9 × 3',
        after: ' + 5',
        explanation: 'Nu staat er nog één keersom: 9 × 3 = 27.',
        resultExpr: '27 + 5',
      },
      {
        stage: 4,
        stageName: 'Stap 4: Optellen en aftrekken',
        ruleLabel: '+ en −',
        before: '',
        highlight: '27 + 5',
        after: '',
        explanation: 'Als laatste optellen: 27 + 5 = 32.',
        resultExpr: '32',
      },
    ],
  },
  {
    id: 'aftrekken-links-rechts',
    label: 'Van links naar rechts (+ en −)',
    expression: '50 − 18 + 6 × 2²',
    answer: '56',
    note: 'Let op bij stap 4: eerst 50 − 18 = 32 en daarna + 24 (niet eerst 18 + 24!).',
    steps: [
      {
        stage: 2,
        stageName: 'Stap 2: Kwadraat en wortel',
        ruleLabel: '² en √',
        before: '50 − 18 + 6 × ',
        highlight: '2²',
        after: '',
        explanation: 'Geen haakjes aanwezig, dus start met het kwadraat: 2² = 4.',
        resultExpr: '50 − 18 + 6 × 4',
      },
      {
        stage: 3,
        stageName: 'Stap 3: Vermenigvuldigen en delen',
        ruleLabel: '× en :',
        before: '50 − 18 + ',
        highlight: '6 × 4',
        after: '',
        explanation: 'Vermenigvuldigen gaat voor optellen en aftrekken: 6 × 4 = 24.',
        resultExpr: '50 − 18 + 24',
      },
      {
        stage: 4,
        stageName: 'Stap 4a: + en − van links naar rechts',
        ruleLabel: '+ en − →',
        before: '',
        highlight: '50 − 18',
        after: ' + 24',
        explanation: 'Er staan zowel − als + in de som. Werk van links naar rechts: 50 − 18 = 32.',
        resultExpr: '32 + 24',
        needsLeftToRight: true,
        ltrChoices: ['50 − 18', '18 + 24'],
      },
      {
        stage: 4,
        stageName: 'Stap 4b: Afronden (+)',
        ruleLabel: '+ en −',
        before: '',
        highlight: '32 + 24',
        after: '',
        explanation: 'Tel nu 24 erbij op: 32 + 24 = 56.',
        resultExpr: '56',
      },
    ],
  },
  {
    id: 'haakjes-kwadraat',
    label: 'Haakjes met wortel en aftrekken',
    expression: '5 × (12 − 4) − √36',
    answer: '34',
    steps: [
      {
        stage: 1,
        stageName: 'Stap 1: Haakjes',
        ruleLabel: '( )',
        before: '5 × ',
        highlight: '(12 − 4)',
        after: ' − √36',
        explanation: 'Werk eerst de haakjes weg: 12 − 4 = 8.',
        resultExpr: '5 × 8 − √36',
      },
      {
        stage: 2,
        stageName: 'Stap 2: Kwadraat en wortel',
        ruleLabel: '² en √',
        before: '5 × 8 − ',
        highlight: '√36',
        after: '',
        explanation: 'Reken de wortel uit: √36 = 6.',
        resultExpr: '5 × 8 − 6',
      },
      {
        stage: 3,
        stageName: 'Stap 3: Vermenigvuldigen en delen',
        ruleLabel: '× en :',
        before: '',
        highlight: '5 × 8',
        after: ' − 6',
        explanation: 'Vermenigvuldigen gaat vóór aftrekken: 5 × 8 = 40.',
        resultExpr: '40 − 6',
      },
      {
        stage: 4,
        stageName: 'Stap 4: Optellen en aftrekken',
        ruleLabel: '+ en −',
        before: '',
        highlight: '40 − 6',
        after: '',
        explanation: 'Trek als laatste af: 40 − 6 = 34.',
        resultExpr: '34',
      },
    ],
  },
  {
    id: 'beide-links-rechts',
    label: 'Beide regels: ×/: én +/−',
    expression: '40 − 24 : 6 × 2 + 5',
    answer: '37',
    note: 'In deze som kom je zowel bij ×/: als bij +/− de regel van links naar rechts tegen!',
    steps: [
      {
        stage: 3,
        stageName: 'Stap 3a: × en : van links naar rechts',
        ruleLabel: '× en : →',
        before: '40 − ',
        highlight: '24 : 6',
        after: ' × 2 + 5',
        explanation: 'Er staan : en × achter elkaar. Werk van links naar rechts: 24 : 6 = 4.',
        resultExpr: '40 − 4 × 2 + 5',
        needsLeftToRight: true,
        ltrChoices: ['24 : 6', '6 × 2'],
      },
      {
        stage: 3,
        stageName: 'Stap 3b: Vermenigvuldigen (×)',
        ruleLabel: '× en :',
        before: '40 − ',
        highlight: '4 × 2',
        after: ' + 5',
        explanation: 'Reken nu de overgebleven keersom uit: 4 × 2 = 8.',
        resultExpr: '40 − 8 + 5',
      },
      {
        stage: 4,
        stageName: 'Stap 4a: + en − van links naar rechts',
        ruleLabel: '+ en − →',
        before: '',
        highlight: '40 − 8',
        after: ' + 5',
        explanation: 'Er staan − en + achter elkaar. Werk van links naar rechts: 40 − 8 = 32.',
        resultExpr: '32 + 5',
        needsLeftToRight: true,
        ltrChoices: ['40 − 8', '8 + 5'],
      },
      {
        stage: 4,
        stageName: 'Stap 4b: Optellen (+)',
        ruleLabel: '+ en −',
        before: '',
        highlight: '32 + 5',
        after: '',
        explanation: 'Reken als laatste uit: 32 + 5 = 37.',
        resultExpr: '37',
      },
    ],
  },
];

/**
 * Metriek stelsel conversie-logica
 */
export type MetricDimension = 'lengte' | 'oppervlakte' | 'inhoud';

export interface MetricUnitDef {
  id: string;
  label: string;
  alias?: string;
  toBase: number; // vermenigvuldigingsfactor naar basiseenheid (m, m², of liter)
  system: 'kubiek' | 'liter' | 'standaard';
  orderIndex: number; // positie op de rij
}

export const METRIC_UNITS: Record<MetricDimension, MetricUnitDef[]> = {
  lengte: [
    { id: 'km', label: 'km', toBase: 1000, system: 'standaard', orderIndex: 0 },
    { id: 'hm', label: 'hm', toBase: 100, system: 'standaard', orderIndex: 1 },
    { id: 'dam', label: 'dam', toBase: 10, system: 'standaard', orderIndex: 2 },
    { id: 'm', label: 'm', toBase: 1, system: 'standaard', orderIndex: 3 },
    { id: 'dm', label: 'dm', toBase: 0.1, system: 'standaard', orderIndex: 4 },
    { id: 'cm', label: 'cm', toBase: 0.01, system: 'standaard', orderIndex: 5 },
    { id: 'mm', label: 'mm', toBase: 0.001, system: 'standaard', orderIndex: 6 },
  ],
  oppervlakte: [
    { id: 'km2', label: 'km²', toBase: 1_000_000, system: 'standaard', orderIndex: 0 },
    { id: 'hm2', label: 'hm²', alias: '= hectare', toBase: 10_000, system: 'standaard', orderIndex: 1 },
    { id: 'dam2', label: 'dam²', alias: '= are', toBase: 100, system: 'standaard', orderIndex: 2 },
    { id: 'm2', label: 'm²', toBase: 1, system: 'standaard', orderIndex: 3 },
    { id: 'dm2', label: 'dm²', toBase: 0.01, system: 'standaard', orderIndex: 4 },
    { id: 'cm2', label: 'cm²', toBase: 0.0001, system: 'standaard', orderIndex: 5 },
    { id: 'mm2', label: 'mm²', toBase: 0.000001, system: 'standaard', orderIndex: 6 },
  ],
  inhoud: [
    // Basiseenheid = liter (= dm³)
    { id: 'm3', label: 'm³', alias: '= kuub', toBase: 1000, system: 'kubiek', orderIndex: 0 },
    { id: 'dm3', label: 'dm³', alias: '= liter', toBase: 1, system: 'kubiek', orderIndex: 1 },
    { id: 'cm3', label: 'cm³', alias: '= ml', toBase: 0.001, system: 'kubiek', orderIndex: 2 },
    { id: 'l', label: 'l', toBase: 1, system: 'liter', orderIndex: 0 },
    { id: 'dl', label: 'dl', toBase: 0.1, system: 'liter', orderIndex: 1 },
    { id: 'cl', label: 'cl', toBase: 0.01, system: 'liter', orderIndex: 2 },
    { id: 'ml', label: 'ml', toBase: 0.001, system: 'liter', orderIndex: 3 },
  ],
};

export interface MetricStepInstruction {
  from: string;
  to: string;
  operation: string;
  note: string;
}

export function computeMetricConversion(
  dimension: MetricDimension,
  fromId: string,
  toId: string,
  value: number
): {
  result: number;
  factor: number;
  direction: 'multiply' | 'divide' | 'same';
  displayFactor: string;
  steps: MetricStepInstruction[];
} {
  const units = METRIC_UNITS[dimension];
  const from = units.find((u) => u.id === fromId) ?? units[0];
  const to = units.find((u) => u.id === toId) ?? units[0];

  const ratio = from.toBase / to.toBase;
  const result = value * ratio;

  if (Math.abs(ratio - 1) < 1e-12) {
    const isBridge = from.id !== to.id;
    return {
      result,
      factor: 1,
      direction: 'same',
      displayFactor: '× 1',
      steps: isBridge
        ? [
            {
              from: from.label,
              to: to.label,
              operation: 'zelfde waarde',
              note: `${from.label} en ${to.label} zijn precies even groot!`,
            },
          ]
        : [],
    };
  }

  const direction = ratio > 1 ? 'multiply' : 'divide';
  const absFactor = ratio > 1 ? ratio : 1 / ratio;
  const roundedFactor = Math.round(absFactor);
  const displayFactor = `${direction === 'multiply' ? '×' : ':'} ${formatNL(roundedFactor, 0)}`;

  const steps: MetricStepInstruction[] = [];

  if (dimension !== 'inhoud') {
    const stepMultiplier = dimension === 'lengte' ? 10 : 100;
    const stepDir = to.orderIndex > from.orderIndex ? 1 : -1;
    let cur = from.orderIndex;
    while (cur !== to.orderIndex) {
      const next = cur + stepDir;
      const uFrom = units[cur];
      const uTo = units[next];
      steps.push({
        from: uFrom.label,
        to: uTo.label,
        operation: stepDir > 0 ? `× ${stepMultiplier}` : `: ${stepMultiplier}`,
        note: `1 stap naar ${stepDir > 0 ? 'rechts' : 'links'}`,
      });
      cur = next;
    }
  } else {
    // Inhoud: route via kubiek en/of liter met expliciete dm³ = l of cm³ = ml brug
    const kubiekList = units.filter((u) => u.system === 'kubiek');
    const literList = units.filter((u) => u.system === 'liter');

    const walkRow = (list: MetricUnitDef[], startId: string, endId: string, mult: number) => {
      const i1 = list.findIndex((u) => u.id === startId);
      const i2 = list.findIndex((u) => u.id === endId);
      if (i1 === -1 || i2 === -1 || i1 === i2) return;
      const d = i2 > i1 ? 1 : -1;
      for (let i = i1; i !== i2; i += d) {
        steps.push({
          from: list[i].label,
          to: list[i + d].label,
          operation: d > 0 ? `× ${mult}` : `: ${mult}`,
          note: `1 stap naar ${d > 0 ? 'rechts' : 'links'}`,
        });
      }
    };

    if (from.system === 'kubiek' && to.system === 'kubiek') {
      walkRow(kubiekList, from.id, to.id, 1000);
    } else if (from.system === 'liter' && to.system === 'liter') {
      walkRow(literList, from.id, to.id, 10);
    } else if (from.system === 'kubiek' && to.system === 'liter') {
      // Kies kortste brug: cm³ <-> ml of dm³ <-> l
      if (from.id === 'cm3') {
        steps.push({
          from: 'cm³',
          to: 'ml',
          operation: '= zelfde',
          note: '1 cm³ is precies gelijk aan 1 ml',
        });
        walkRow(literList, 'ml', to.id, 10);
      } else {
        walkRow(kubiekList, from.id, 'dm3', 1000);
        steps.push({
          from: 'dm³',
          to: 'l',
          operation: '= zelfde',
          note: '1 dm³ is precies gelijk aan 1 liter',
        });
        walkRow(literList, 'l', to.id, 10);
      }
    } else {
      // Van liter naar kubiek
      if (to.id === 'cm3') {
        walkRow(literList, from.id, 'ml', 10);
        steps.push({
          from: 'ml',
          to: 'cm³',
          operation: '= zelfde',
          note: '1 ml is precies gelijk aan 1 cm³',
        });
      } else {
        walkRow(literList, from.id, 'l', 10);
        steps.push({
          from: 'l',
          to: 'dm³',
          operation: '= zelfde',
          note: '1 liter is precies gelijk aan 1 dm³',
        });
        walkRow(kubiekList, 'dm3', to.id, 1000);
      }
    }
  }

  return {
    result,
    factor: roundedFactor,
    direction,
    displayFactor,
    steps,
  };
}
