/* The order is fixed because saved entries rely on it. Only append at the end. */

const NUTRIENTS = [
  { name: 'Calories', unit: 'kcal' },
  { name: 'Protein', unit: 'g' },
  { name: 'Carbohydrates', unit: 'g' },
  { name: 'Fat', unit: 'g' },
  { name: 'Fibre', unit: 'g' },
  { name: 'Vitamin A', unit: 'µg' },
  { name: 'Vitamin C', unit: 'mg' },
  { name: 'Vitamin D', unit: 'µg' },
  { name: 'Vitamin E', unit: 'mg' },
  { name: 'Vitamin K', unit: 'µg' },
  { name: 'Vitamin B6', unit: 'mg' },
  { name: 'Folate', unit: 'µg' },
  { name: 'Vitamin B12', unit: 'µg' },
  { name: 'Calcium', unit: 'mg' },
  { name: 'Iron', unit: 'mg' },
  { name: 'Magnesium', unit: 'mg' },
  { name: 'Zinc', unit: 'mg' },
  { name: 'Potassium', unit: 'mg' },
  { name: 'Sodium', unit: 'mg' },
  { name: 'Omega-3 (EPA/DHA)', unit: 'mg' },
];

/* Positions in NUTRIENTS */
const CALORIES = 0;
const PROTEIN = 1;
const CARBOHYDRATES = 2;
const FAT = 3;
const FIBRE = 4;
const SODIUM = 18;

const MAIN_NUTRIENTS = [CALORIES, PROTEIN, CARBOHYDRATES, FAT, FIBRE];
const MACROS = [PROTEIN, CARBOHYDRATES, FAT];
const CALORIES_PER_GRAM = { [PROTEIN]: 4, [CARBOHYDRATES]: 4, [FAT]: 9 };

/* Vitamins and minerals with a daily minimum. Sodium has a maximum and is shown on its own. */
const MICRONUTRIENTS = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 19];

/** Daily reference values for adults, starting with vitamin A (position 5 in NUTRIENTS). */
const REFERENCE_VALUES = {
  m: [850,110,20,13,70,1.6,300,4,1000,11,350,14,4000,2400,250],
  w: [700,95,20,11,60,1.4,300,4,1000,16,300,8,4000,2400,250],
};
