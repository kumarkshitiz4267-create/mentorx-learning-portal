import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import type { StudyDocument } from '../types/portal';

interface NotePageContent {
  heading: string;
  subtitle: string;
  sections: Array<{
    title: string;
    bullets: string[];
  }>;
  callout?: {
    label: string;
    text: string;
  };
}

const SAMPLE_CONTENT: Record<string, NotePageContent[]> = {
  'real-numbers': [
    {
      heading: 'Chapter 1: Real Numbers',
      subtitle: 'Core revision sheet — Fundamental Theorem of Arithmetic & HCF/LCM',
      sections: [
        {
          title: '1. Fundamental Theorem of Arithmetic',
          bullets: [
            'Every composite number can be expressed (factorized) as a product of primes.',
            'This prime factorization is unique, apart from the order in which the prime factors occur.',
            'Always break numbers down into prime powers: e.g., 140 = 2^2 x 5 x 7.',
          ],
        },
        {
          title: '2. Prime Factorization for HCF & LCM',
          bullets: [
            'HCF(a, b) = Product of smallest power of each COMMON prime factor.',
            'LCM(a, b) = Product of greatest power of EACH prime factor involved.',
            'Quick identity for two positive integers: HCF(a, b) x LCM(a, b) = a x b.',
            'Caution: This product identity does NOT hold directly for three numbers.',
          ],
        },
      ],
      callout: {
        label: 'Mentor X Tip (Learning by Doing)',
        text: 'Before reading the proof on Page 2, try finding HCF(96, 404) and LCM(96, 404) on scratch paper using prime factorization.',
      },
    },
    {
      heading: 'Proving Irrational Numbers',
      subtitle: 'Standard proof-by-contradiction template',
      sections: [
        {
          title: 'Key Lemma',
          bullets: [
            'If a prime p divides a^2, then p divides a (where a is a positive integer).',
            'This is the single foundation behind proving sqrt(2), sqrt(3), and sqrt(5) irrational.',
          ],
        },
        {
          title: '4-Step Proof Structure for sqrt(2)',
          bullets: [
            'Step 1: Assume sqrt(2) is rational, so sqrt(2) = a / b with co-prime integers a, b (b != 0).',
            'Step 2: Square both sides -> 2b^2 = a^2. Hence 2 divides a^2, so 2 divides a.',
            'Step 3: Write a = 2c. Substituting gives 2b^2 = 4c^2 -> b^2 = 2c^2. So 2 divides b.',
            'Step 4: Contradiction! Both a and b share factor 2, violating co-primality. Therefore sqrt(2) is irrational.',
          ],
        },
      ],
      callout: {
        label: 'Worked Example',
        text: 'To prove 5 - sqrt(3) is irrational: assume 5 - sqrt(3) = a/b. Rearrange to sqrt(3) = 5 - a/b. Right side is rational, contradicting that sqrt(3) is irrational.',
      },
    },
    {
      heading: 'Self-Check Practice Prompts',
      subtitle: 'Attempt independently before discussing in your 1:1 session',
      sections: [
        {
          title: 'Quick Drills',
          bullets: [
            'Q1. Check whether 6^n can end with the digit 0 for any natural number n.',
            'Q2. Explain why 7 x 11 x 13 + 13 is a composite number without full multiplication.',
            'Q3. Two bells chime at intervals of 12 min and 18 min. If they chime at 8:00 AM, when next?',
            'Q4. Prove that 3 + 2sqrt(5) is irrational using the assumption template.',
          ],
        },
        {
          title: 'Revision Checklist',
          bullets: [
            '[ ] Can factorize 3-digit numbers swiftly into prime powers.',
            '[ ] Know when to apply HCF (splitting equally) vs. LCM (aligning intervals).',
            '[ ] Comfortable writing clean, complete contradiction statements.',
          ],
        },
      ],
    },
  ],

  'real-numbers-practice': [
    {
      heading: 'Worked Proof Checklist',
      subtitle: 'Guided practice worksheet — Chapter 1: Real Numbers',
      sections: [
        {
          title: 'Part A: Prime Factorization Warm-Up',
          bullets: [
            '1. Express 156 and 3825 as products of prime factors.',
            '2. Given HCF(306, 657) = 9, find LCM(306, 657) using the product identity.',
            '3. Find the largest number that divides 70 and 125 leaving remainders 5 and 8.',
          ],
        },
        {
          title: 'Part B: Step Verification',
          bullets: [
            'Write out each step with explicit reasoning ("since p is prime and divides a^2...").',
            'Circle the exact line where the contradiction occurs in your proof.',
          ],
        },
      ],
    },
    {
      heading: 'Answer Hints & Mentor Notes',
      subtitle: 'Check only after attempting Part A & B',
      sections: [
        {
          title: 'Verification Hints',
          bullets: [
            'Hint 1: 156 = 2^2 x 3 x 13; 3825 = 3^2 x 5^2 x 17.',
            'Hint 2: LCM = (306 x 657) / 9 = 22338.',
            'Hint 3: Subtract remainders first -> compute HCF(65, 117) = 13.',
          ],
        },
      ],
    },
  ],

  polynomials: [
    {
      heading: 'Chapter 2: Polynomials',
      subtitle: 'Zeroes, degree classification & graph geometry',
      sections: [
        {
          title: '1. Degree & Number of Zeroes',
          bullets: [
            'Linear polynomial: ax + b (degree 1) -> straight line, at most 1 zero.',
            'Quadratic polynomial: ax^2 + bx + c (a != 0, degree 2) -> parabola, at most 2 zeroes.',
            'Cubic polynomial: degree 3 -> curve crossing the x-axis at most 3 times.',
            'Geometric rule: number of zeroes = number of times graph y = p(x) cuts/touches the x-axis.',
          ],
        },
        {
          title: '2. Zeroes & Coefficients (Quadratic)',
          bullets: [
            'Let alpha and beta be the zeroes of p(x) = ax^2 + bx + c.',
            'Sum of zeroes: alpha + beta = -b / a.',
            'Product of zeroes: alpha x beta = c / a.',
          ],
        },
      ],
      callout: {
        label: 'Constructing a Quadratic',
        text: 'When sum S and product P are given, form p(x) = k [ x^2 - Sx + P ] where k is any non-zero real constant.',
      },
    },
    {
      heading: 'Worked Example Walkthrough',
      subtitle: 'Finding zeroes and verifying relations',
      sections: [
        {
          title: 'Example: p(x) = x^2 + 7x + 10',
          bullets: [
            'Split the middle term: x^2 + 5x + 2x + 10 = (x + 5)(x + 2).',
            'Set p(x) = 0 -> zeroes are alpha = -5 and beta = -2.',
            'Verify Sum: -5 + (-2) = -7 = -7 / 1 = -b / a.',
            'Verify Product: (-5)(-2) = 10 = 10 / 1 = c / a.',
          ],
        },
        {
          title: 'Common Mistakes to Avoid',
          bullets: [
            'Forgetting to rearrange terms into descending powers of x before identifying a, b, c.',
            'Dropping the negative sign in -b / a when b is already negative.',
            'Confusing x-intercepts with y-intercepts when counting zeroes on a graph.',
          ],
        },
      ],
    },
    {
      heading: 'Practice Checkpoints',
      subtitle: 'Solve before reviewing with your mentor',
      sections: [
        {
          title: 'Problems to Attempt',
          bullets: [
            'Q1. Find zeroes of 6x^2 - 3 - 7x and verify the relationship between zeroes and coefficients.',
            'Q2. Form a quadratic polynomial whose sum and product of zeroes are -3 and 2.',
            'Q3. If one zero of (a^2 + 9)x^2 + 13x + 6a is reciprocal of the other, find a.',
          ],
        },
      ],
    },
  ],

  'linear-equations': [
    {
      heading: 'Chapter 3: Pair of Linear Equations',
      subtitle: 'Consistency ratios & graphical interpretation',
      sections: [
        {
          title: 'General Form',
          bullets: [
            'a1x + b1y + c1 = 0  and  a2x + b2y + c2 = 0.',
            'Case 1 (Intersecting): a1/a2 != b1/b2 -> Unique solution (Consistent).',
            'Case 2 (Coincident): a1/a2 = b1/b2 = c1/c2 -> Infinitely many solutions (Dependent).',
            'Case 3 (Parallel): a1/a2 = b1/b2 != c1/c2 -> No solution (Inconsistent).',
          ],
        },
      ],
      callout: {
        label: 'Fast Check',
        text: 'Always move constants to the same side (both LHS or both RHS) before comparing c1 / c2.',
      },
    },
    {
      heading: 'Algebraic Solving Methods',
      subtitle: 'Substitution vs. Elimination',
      sections: [
        {
          title: 'Substitution Method',
          bullets: [
            'Step 1: Express one variable in terms of the other from the simpler equation.',
            'Step 2: Substitute that expression into the second equation.',
            'Step 3: Solve the resulting single-variable equation, then back-substitute.',
          ],
        },
        {
          title: 'Elimination Method',
          bullets: [
            'Step 1: Multiply one or both equations so coefficients of x (or y) match in magnitude.',
            'Step 2: Add (opposite signs) or subtract (same signs) to eliminate that variable.',
            'Step 3: Solve and substitute back. Verify both original equations!',
          ],
        },
      ],
    },
    {
      heading: 'Word Problem Framing Guide',
      subtitle: 'Translate sentences step by step',
      sections: [
        {
          title: 'Practice Prompts',
          bullets: [
            'Age problems: always define x, y as PRESENT ages before adding/subtracting years.',
            'Digit problems: a two-digit number with tens digit x and units digit y is 10x + y.',
            'Fraction problems: keep numerator x and denominator y separate when updating.',
            'Try: The sum of two numbers is 26 and one is three times the other. Find both.',
          ],
        },
      ],
    },
  ],

  'quadratic-equations': [
    {
      heading: 'Chapter 4: Quadratic Equations',
      subtitle: 'Formula sheet & discriminant summary',
      sections: [
        {
          title: 'Standard Form & Quadratic Formula',
          bullets: [
            'Standard form: ax^2 + bx + c = 0, where a != 0.',
            'Quadratic formula: x = [ -b +/- sqrt(b^2 - 4ac) ] / (2a).',
            'Discriminant: D = b^2 - 4ac.',
          ],
        },
        {
          title: 'Nature of Roots',
          bullets: [
            'If D > 0: Two distinct real roots.',
            'If D = 0: Two equal real roots (each equal to -b / 2a).',
            'If D < 0: No real roots.',
          ],
        },
      ],
    },
    {
      heading: 'Factorization vs. Formula',
      subtitle: 'Choosing the quickest valid path',
      sections: [
        {
          title: 'Strategy',
          bullets: [
            'Use middle-term splitting first when coefficients are small integers.',
            'Switch directly to the quadratic formula when roots involve square roots or large numbers.',
            'Check units and physical meaning in word problems (e.g., reject negative length or speed).',
          ],
        },
      ],
    },
    {
      heading: 'Quick Self-Check',
      subtitle: 'Verify discriminant speed',
      sections: [
        {
          title: 'Drills',
          bullets: [
            'Q1. Find k so that 2x^2 + kx + 3 = 0 has two equal real roots.',
            'Q2. Solve 3x^2 - 2sqrt(6)x + 2 = 0 by factorization.',
            'Q3. Is a rectangular mango grove of length 2x breadth and area 800 m^2 possible?',
          ],
        },
      ],
    },
  ],

  'quadratic-mentor-set': [
    {
      heading: 'Mentor Session Problem Set',
      subtitle: 'Restricted demo preview — Quadratic Equations word problems',
      sections: [
        {
          title: 'Notice',
          bullets: [
            'This file demonstrates how Mentor X can tag mentor-only worksheets as Restricted.',
            'Students see access status in the library while Admin retains full management access.',
            'In production, real enforcement requires backend signed URLs and role verification.',
          ],
        },
      ],
    },
    {
      heading: 'Discussion Problems',
      subtitle: 'Guided 1:1 practice',
      sections: [
        {
          title: 'Word Set',
          bullets: [
            '1. An express train takes 1 hour less than a passenger train for 132 km at +11 km/h.',
            '2. Two water taps together fill a tank in 9 3/8 hours. Larger tap takes 10 hours less.',
          ],
        },
      ],
    },
  ],

  'chemical-reactions': [
    {
      heading: 'Chapter 1: Chemical Reactions & Equations',
      subtitle: 'Revision digest — balancing & reaction classification',
      sections: [
        {
          title: '1. Balancing Equations',
          bullets: [
            'Law of Conservation of Mass: total atoms of each element remain equal on both sides.',
            'Change stoichiometric coefficients in front of formulas — NEVER alter subscripts.',
            'Include physical states where needed: (s), (l), (g), (aq).',
          ],
        },
        {
          title: '2. Five Core Reaction Types',
          bullets: [
            'Combination: A + B -> AB (e.g., CaO + H2O -> Ca(OH)2 + heat).',
            'Decomposition: AB -> A + B (thermal, electrolytic, or photolytic).',
            'Displacement: A + BC -> AC + B (more reactive metal displaces less reactive).',
            'Double Displacement: AB + CD -> AD + CB (often forms an insoluble precipitate).',
            'Redox: Oxidation (gain O / lose H) and Reduction (lose O / gain H) occur together.',
          ],
        },
      ],
    },
    {
      heading: 'Everyday Effects of Oxidation',
      subtitle: 'Corrosion & rancidity notes',
      sections: [
        {
          title: 'Key Comparisons',
          bullets: [
            'Corrosion: slow reaction of metals with moisture, air, or acids (e.g., rusting of iron).',
            'Prevention: painting, oiling, galvanizing, alloying.',
            'Rancidity: oxidation of fats and oils causing smell/taste changes.',
            'Prevention: antioxidants, airtight containers, flushing packets with nitrogen gas.',
          ],
        },
      ],
    },
    {
      heading: 'Quick Balancing Practice',
      subtitle: 'Balance before checking in session',
      sections: [
        {
          title: 'Equations',
          bullets: [
            '1. Fe + H2O -> Fe3O4 + H2',
            '2. BaCl2 + Al2(SO4)3 -> AlCl3 + BaSO4',
            '3. Pb(NO3)2 --heat--> PbO + NO2 + O2',
          ],
        },
      ],
    },
  ],

  'acids-bases-salts': [
    {
      heading: 'Chapter 2: Acids, Bases and Salts',
      subtitle: 'Indicators, reactions & pH scale summary',
      sections: [
        {
          title: 'Indicators Reference',
          bullets: [
            'Blue litmus: turns red in acid; no change in base.',
            'Red litmus: turns blue in base; no change in acid.',
            'Phenolphthalein: colorless in acid; pink in base.',
            'Methyl orange: red in acid; yellow in base.',
          ],
        },
        {
          title: 'Core Reaction Equations',
          bullets: [
            'Acid + Metal -> Salt + H2 gas (burns with pop sound).',
            'Acid + Metal Carbonate -> Salt + CO2 + H2O.',
            'Acid + Base -> Salt + Water (Neutralization).',
          ],
        },
      ],
    },
    {
      heading: 'The pH Scale (0 to 14)',
      subtitle: 'Real-life applications',
      sections: [
        {
          title: 'Reading pH',
          bullets: [
            'pH < 7: Acidic (higher H+ ion concentration).',
            'pH = 7: Neutral (pure water).',
            'pH > 7: Basic / Alkaline (higher OH- ion concentration).',
            'Tooth enamel starts corroding below pH 5.5; stomach uses mild antacids to neutralize excess HCl.',
          ],
        },
      ],
    },
    {
      heading: 'Important Salt Compounds',
      subtitle: 'Chemical name, formula & everyday uses',
      sections: [
        {
          title: 'Must-Remember Table',
          bullets: [
            'Bleaching Powder: CaOCl2 (disinfecting water, bleaching cotton).',
            'Baking Soda: NaHCO3 (mild non-corrosive base, antacid, baking).',
            'Washing Soda: Na2CO3 . 10H2O (softening hard water, cleaning).',
            'Plaster of Paris: CaSO4 . 1/2 H2O (casts, decorative moulds).',
          ],
        },
      ],
    },
  ],

  'life-processes': [
    {
      heading: 'Chapter 5: Life Processes',
      subtitle: 'Nutrition, respiration, transport & excretion',
      sections: [
        {
          title: '1. Nutrition',
          bullets: [
            'Autotrophic (plants): 6CO2 + 12H2O --sunlight/chlorophyll--> C6H12O6 + 6O2 + 6H2O.',
            'Heterotrophic (humans): mouth (salivary amylase) -> stomach (HCl, pepsin) -> small intestine (complete digestion + villi absorption).',
          ],
        },
        {
          title: '2. Respiration Pathways',
          bullets: [
            'Glucose (6C) -> Pyruvate (3C) occurs in cytoplasm across all organisms.',
            'Aerobic (mitochondria, O2 present): CO2 + H2O + large energy (ATP).',
            'Anaerobic in yeast: Ethanol + CO2 + low energy.',
            'Lack of O2 in muscle cells: Lactic acid + energy (causes cramps).',
          ],
        },
      ],
    },
    {
      heading: 'Human Transport & Excretion',
      subtitle: 'Double circulation & nephron role',
      sections: [
        {
          title: 'Circulatory System',
          bullets: [
            '4-chambered heart separates oxygenated and deoxygenated blood efficiently.',
            'Arteries carry blood away from heart (thick elastic walls); veins carry toward heart (with valves).',
            'In plants: Xylem transports water/minerals upward; Phloem translocates food bidirectionally.',
          ],
        },
        {
          title: 'Excretion in Humans',
          bullets: [
            'Kidneys contain millions of filtering units called nephrons.',
            'Key steps: filtration in Bowman’s capsule, selective reabsorption (glucose, amino acids, water), urine collection.',
          ],
        },
      ],
    },
    {
      heading: 'Diagram & Concept Recall',
      subtitle: 'Self-check before tutoring session',
      sections: [
        {
          title: 'Questions',
          bullets: [
            '1. Why do ventricles have thicker muscular walls than atria?',
            '2. What is the role of mucus and hydrochloric acid in the stomach?',
            '3. How do alveoli maximize gas exchange efficiency?',
          ],
        },
      ],
    },
  ],

  electricity: [
    {
      heading: 'Chapter 11: Electricity',
      subtitle: 'Current, potential difference & Ohm’s Law',
      sections: [
        {
          title: 'Fundamental Relations',
          bullets: [
            'Electric Current: I = Q / t   (SI unit: Ampere, A).',
            'Potential Difference: V = W / Q   (SI unit: Volt, V).',
            'Ohm’s Law: V = I x R   (at constant temperature; R unit: Ohm).',
            'Resistance & Resistivity: R = rho x (L / A).',
          ],
        },
      ],
      callout: {
        label: 'Meter Connections',
        text: 'Ammeter is always connected in SERIES (low resistance). Voltmeter is always connected in PARALLEL (high resistance).',
      },
    },
    {
      heading: 'Resistors in Series & Parallel',
      subtitle: 'Circuit reduction formulas',
      sections: [
        {
          title: 'Combinations',
          bullets: [
            'Series: R_eq = R1 + R2 + R3  (current same across all; voltage divides).',
            'Parallel: 1/R_eq = 1/R1 + 1/R2 + 1/R3  (voltage same across all; current divides).',
            'Domestic appliances use parallel wiring so each device operates independently.',
          ],
        },
        {
          title: 'Joule Heating & Electric Power',
          bullets: [
            'Heat produced: H = I^2 x R x t  (Joules).',
            'Power: P = V x I = I^2 x R = V^2 / R  (Watts).',
            'Commercial energy unit: 1 kWh = 3.6 x 10^6 Joules.',
          ],
        },
      ],
    },
    {
      heading: 'Numerical Checklist',
      subtitle: 'Solve step by step with SI units',
      sections: [
        {
          title: 'Warm-Up Problems',
          bullets: [
            '1. How much work is done moving 2 C across two points with potential difference 12 V?',
            '2. Calculate equivalent resistance when 4 Ohm, 8 Ohm, and 12 Ohm are connected in parallel.',
            '3. An electric iron draws 5 A on 220 V. Find heat generated in 30 seconds.',
          ],
        },
      ],
    },
  ],

  'electricity-draft': [
    {
      heading: 'Electricity Numerical Drills (Draft)',
      subtitle: 'Admin-only draft demonstration document',
      sections: [
        {
          title: 'Publishing Workflow Preview',
          bullets: [
            'This document is marked as Draft so students cannot view it in the Library.',
            'Change visibility to Published in Admin Documents to make it live instantly for students.',
          ],
        },
      ],
    },
    {
      heading: 'Sample Drill Questions',
      subtitle: 'Pending mentor review',
      sections: [
        {
          title: 'Problems',
          bullets: [
            '1. Three resistors of 6 Ohm each are combined to produce 9 Ohm. Sketch the arrangement.',
            '2. Compute monthly energy cost for a 400 W refrigerator run 8 h/day at Rs. 6 per kWh.',
          ],
        },
      ],
    },
  ],

  'number-systems-c9': [
    {
      heading: 'Class 9 Sample: Number Systems',
      subtitle: 'Placeholder structure demonstrating multi-class organization',
      sections: [
        {
          title: 'Key Concepts',
          bullets: [
            'Rational numbers can be written as p/q with integers p, q and q != 0.',
            'Irrational numbers have non-terminating, non-repeating decimal expansions.',
            'Laws of exponents for real base a > 0: a^m * a^n = a^(m+n); (a^m)^n = a^(mn).',
          ],
        },
      ],
    },
    {
      heading: 'Demo Structure Note',
      subtitle: 'Organizing Classes 5–10',
      sections: [
        {
          title: 'Portal Flexibility',
          bullets: [
            'This sample demonstrates how Mentor X can expand digital notes across Classes 5–10.',
            'Content shown here is illustrative placeholder demo material.',
          ],
        },
      ],
    },
  ],

  'matter-c9': [
    {
      heading: 'Class 9 Sample: Matter in Our Surroundings',
      subtitle: 'Placeholder structure demonstrating multi-class organization',
      sections: [
        {
          title: 'States of Matter & Transitions',
          bullets: [
            'Particles of matter have space between them, move continuously, and attract each other.',
            'Evaporation causes cooling because surface particles absorb latent heat from surroundings.',
            'Factors increasing evaporation: larger surface area, higher temperature, lower humidity, wind speed.',
          ],
        },
      ],
    },
    {
      heading: 'Quick Conversion Reference',
      subtitle: 'Temperature scales',
      sections: [
        {
          title: 'Formulas',
          bullets: [
            'Kelvin = Celsius + 273 (approx. 273.15).',
            'Example: 25 deg C = 298 K; 100 deg C = 373 K.',
          ],
        },
      ],
    },
  ],
};

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if ((current + ' ' + word).length <= maxChars) {
      current += ' ' + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

const cachedBlobUrls = new Map<string, Uint8Array>();

export async function generateSamplePdfBytes(doc: StudyDocument): Promise<Uint8Array> {
  const cacheKey = `${doc.id}:${doc.updatedAt}:${doc.sampleKey ?? ''}`;
  const cached = cachedBlobUrls.get(cacheKey);
  if (cached) return cached;

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(doc.title);
  pdfDoc.setAuthor('Mentor X Demo Prototype');
  pdfDoc.setSubject(`${doc.classLevel} ${doc.subject} — ${doc.docType}`);

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const navy = rgb(11 / 255, 27 / 255, 52 / 255);
  const orange = rgb(232 / 255, 77 / 255, 36 / 255);
  const slate = rgb(71 / 255, 85 / 255, 105 / 255);
  const lightLine = rgb(226 / 255, 232 / 255, 240 / 255);
  const calloutBg = rgb(248 / 255, 250 / 255, 252 / 255);
  const bodyInk = rgb(15 / 255, 23 / 255, 42 / 255);

  const pagesContent: NotePageContent[] =
    (doc.sampleKey && SAMPLE_CONTENT[doc.sampleKey]) || [
      {
        heading: doc.title,
        subtitle: `${doc.classLevel} · ${doc.subject} · ${doc.docType}`,
        sections: [
          {
            title: 'Document Summary',
            bullets: wrapText(doc.description || 'Sample educational document generated for the Mentor X interactive prototype.', 76),
          },
          {
            title: 'Prototype Note',
            bullets: [
              'This PDF is generated locally in the browser to demonstrate real PDF.js rendering.',
              'Admins can upload any real .pdf file in the Admin dashboard to replace or expand library items.',
            ],
          },
        ],
      },
    ];

  const pageWidth = 595.28; // A4 width
  const pageHeight = 841.89; // A4 height
  const marginX = 50;
  const contentWidth = pageWidth - marginX * 2;

  pagesContent.forEach((pageContent, idx) => {
    const page = pdfDoc.addPage([pageWidth, pageHeight]);

    // Subtle top accent bar
    page.drawRectangle({
      x: 0,
      y: pageHeight - 8,
      width: pageWidth,
      height: 8,
      color: navy,
    });
    page.drawRectangle({
      x: 0,
      y: pageHeight - 8,
      width: 110,
      height: 8,
      color: orange,
    });

    // Header band
    page.drawText('MENTOR X', {
      x: marginX,
      y: pageHeight - 44,
      size: 11,
      font: fontBold,
      color: orange,
    });
    page.drawText(`${doc.classLevel}  /  ${doc.subject}  /  ${doc.docType}`, {
      x: marginX + 78,
      y: pageHeight - 44,
      size: 9.5,
      font: fontRegular,
      color: slate,
    });

    // Thin divider below header
    page.drawLine({
      start: { x: marginX, y: pageHeight - 58 },
      end: { x: pageWidth - marginX, y: pageHeight - 58 },
      thickness: 0.75,
      color: lightLine,
    });

    // Main page heading
    let cursorY = pageHeight - 96;
    const headingLines = wrapText(pageContent.heading, 42);
    for (const line of headingLines) {
      page.drawText(line, {
        x: marginX,
        y: cursorY,
        size: 20,
        font: fontBold,
        color: navy,
      });
      cursorY -= 26;
    }

    // Subtitle
    page.drawText(pageContent.subtitle, {
      x: marginX,
      y: cursorY + 2,
      size: 10.5,
      font: fontRegular,
      color: slate,
    });
    cursorY -= 32;

    // Subtle ruled study guide notebook line effect
    for (const section of pageContent.sections) {
      page.drawText(section.title, {
        x: marginX,
        y: cursorY,
        size: 12.5,
        font: fontBold,
        color: navy,
      });
      cursorY -= 8;
      page.drawLine({
        start: { x: marginX, y: cursorY },
        end: { x: marginX + 180, y: cursorY },
        thickness: 1,
        color: orange,
      });
      cursorY -= 20;

      for (const bullet of section.bullets) {
        const lines = wrapText(bullet, 78);
        lines.forEach((line, lineIdx) => {
          if (lineIdx === 0) {
            page.drawCircle({
              x: marginX + 5,
              y: cursorY + 3.5,
              size: 1.9,
              color: orange,
            });
          }
          page.drawText(line, {
            x: marginX + 16,
            y: cursorY,
            size: 10.5,
            font: fontRegular,
            color: bodyInk,
          });
          cursorY -= 16;
        });
        cursorY -= 5;
      }

      cursorY -= 14;
    }

    // Optional callout box
    if (pageContent.callout && cursorY > 140) {
      const boxLines = wrapText(pageContent.callout.text, 74);
      const boxHeight = 38 + boxLines.length * 15;
      const boxBottomY = cursorY - boxHeight + 12;

      page.drawRectangle({
        x: marginX,
        y: boxBottomY,
        width: contentWidth,
        height: boxHeight,
        color: calloutBg,
        borderColor: lightLine,
        borderWidth: 0.9,
      });

      page.drawText(pageContent.callout.label.toUpperCase(), {
        x: marginX + 14,
        y: boxBottomY + boxHeight - 19,
        size: 8.5,
        font: fontBold,
        color: orange,
      });

      let textY = boxBottomY + boxHeight - 36;
      for (const line of boxLines) {
        page.drawText(line, {
          x: marginX + 14,
          y: textY,
          size: 10,
          font: fontRegular,
          color: navy,
        });
        textY -= 15;
      }
    }

    // Subtle footer divider & prototype watermark notice
    page.drawLine({
      start: { x: marginX, y: 58 },
      end: { x: pageWidth - marginX, y: 58 },
      thickness: 0.75,
      color: lightLine,
    });

    page.drawText('Mentor X Interactive Prototype · Original demo sample note (non-commercial)', {
      x: marginX,
      y: 40,
      size: 8.5,
      font: fontRegular,
      color: slate,
    });
    page.drawText(`Page ${idx + 1} of ${pagesContent.length}`, {
      x: pageWidth - marginX - 58,
      y: 40,
      size: 8.5,
      font: fontBold,
      color: navy,
    });
  });

  const bytes = await pdfDoc.save();
  cachedBlobUrls.set(cacheKey, bytes);
  return bytes;
}
