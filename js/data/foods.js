/* Nutrients, reference values and the built-in foods. */

/* ---------- Nutrients ---------- */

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

/* ---------- Foods ---------- */

/*
 * Built-in foods, one per line:
 * name | usual serving in g | values per 100 g in the order of NUTRIENTS
 */

const FOOD_TABLE = `
Rolled oats|60|370,13.5,59,7,10,0,0,0,.4,2,.12,50,0,50,4.3,135,3.6,360,5,0
Low-fat quark|250|67,12,4,.2,0,2,1,0,0,0,.05,16,.9,110,.1,11,.5,130,40,0
Skyr, plain|200|63,11,4,.2,0,2,0,0,0,0,.05,12,.6,130,.1,11,.5,150,45,0
Yoghurt 3.5%|200|61,3.5,4.7,3.3,0,27,.5,.1,.1,.2,.03,7,.4,121,.05,12,.6,155,46,0
Milk 1.5%|250|47,3.4,4.8,1.5,0,14,1,0,0,.1,.04,5,.4,120,.05,11,.4,150,45,0
Gouda|30|356,25,1,27,0,165,0,.5,.2,2.3,.08,21,1.5,700,.2,29,3.9,121,820,0
Cottage cheese|200|98,11,3.4,4.3,0,37,0,.1,.1,0,.05,12,.4,83,.1,8,.4,104,364,0
Whey protein|30|390,78,7,6,0,0,0,0,0,0,.2,20,1.5,500,1,70,1.5,500,250,0
Egg|58|143,12.6,.7,9.5,0,160,0,2,1,.3,.17,47,.9,56,1.75,12,1.3,138,142,58
Chicken breast, cooked|150|165,31,0,3.6,0,6,0,.1,.3,.3,.6,4,.3,15,1,29,1,256,74,20
Lean ground beef|150|137,21,0,5,0,4,0,.1,.2,1,.38,5,2.2,10,2.4,22,5,346,66,0
Salmon, cooked|150|206,22,0,12,0,60,3.7,13,1.1,.1,.65,34,2.8,15,.3,30,.4,384,61,2100
Tuna in water|130|116,25.5,0,.8,0,17,0,1.7,.3,.2,.35,4,3,11,1.5,27,.8,237,250,270
Sardines in oil|100|208,24.6,0,11.5,0,32,0,4.8,2,2.6,.17,10,8.9,382,2.9,39,1.3,397,307,980
Tofu|150|144,15.5,3,9,2,0,0,0,0,2.4,.09,29,0,350,2.5,58,1.6,237,14,0
Lentils, cooked|200|116,9,20,.4,7.9,0,1.5,0,.1,1.7,.18,181,0,19,3.3,36,1.3,369,2,0
Chickpeas, cooked|150|164,8.9,27.4,2.6,7.6,1,1.3,0,.35,4,.14,172,0,49,2.9,48,1.5,291,7,0
Rice, cooked|200|130,2.7,28,.3,.4,0,0,0,0,0,.09,3,0,10,.2,12,.5,35,1,0
Wholegrain pasta, cooked|250|149,6,30,1.7,3.9,0,0,0,.2,.7,.09,21,0,13,1.7,54,1.3,96,4,0
Potatoes, boiled|250|87,1.9,20,.1,1.8,0,13,0,0,2,.3,10,0,5,.3,22,.3,379,4,0
Sweet potato, baked|200|90,2,20.7,.15,3.3,961,19.6,0,.7,2.3,.29,6,0,38,.7,27,.3,475,36,0
Wholegrain bread|50|215,7.5,39,1.5,8,0,0,0,.5,3,.2,30,0,40,2.3,60,1.6,260,450,0
Broccoli, cooked|200|35,2.4,7.2,.4,3.3,77,65,0,1.5,141,.2,108,0,40,.7,21,.45,293,41,0
Spinach, cooked|150|23,3,3.8,.3,2.4,524,9.8,0,2.1,494,.24,146,0,136,3.6,87,.76,466,70,0
Red bell pepper|150|31,1,6,.3,2.1,157,128,0,1.6,4.9,.29,46,0,7,.4,12,.25,211,4,0
Carrot|100|41,.9,9.6,.2,2.8,835,6,0,.7,13,.14,19,0,33,.3,12,.24,320,69,0
Tomato|150|18,.9,3.9,.2,1.2,42,14,0,.5,8,.08,15,0,10,.3,11,.17,237,5,0
Mushrooms|100|22,3.1,3.3,.3,1,0,2,.2,0,0,.1,17,0,3,.5,9,.5,318,5,0
Avocado|100|160,2,8.5,14.7,6.7,7,10,0,2.1,21,.26,81,0,12,.55,29,.64,485,7,0
Banana|120|89,1.1,22.8,.3,2.6,3,8.7,0,.1,.5,.37,20,0,5,.26,27,.15,358,1,0
Apple|150|52,.3,13.8,.2,2.4,3,4.6,0,.2,2.2,.04,3,0,6,.1,5,.04,107,1,0
Orange|150|47,.9,11.8,.1,2.4,11,53,0,.2,0,.06,30,0,40,.1,10,.07,181,0,0
Blueberries|125|57,.7,14.5,.3,2.4,3,9.7,0,.6,19,.05,6,0,6,.3,6,.16,77,1,0
Almonds|30|579,21,21.6,50,12.5,0,0,0,25.6,0,.14,44,0,269,3.7,270,3.1,733,1,0
Walnuts|30|654,15,13.7,65,6.7,1,1.3,0,.7,2.7,.54,98,0,98,2.9,158,3.1,441,2,0
Pumpkin seeds|20|559,30,10.7,49,6,1,1.9,0,2.2,7.3,.14,58,0,46,8.8,592,7.8,809,7,0
Peanut butter|20|598,22,22,51,5,0,0,0,9,.3,.44,87,0,49,1.7,168,2.5,558,17,0
Olive oil|10|884,0,0,100,0,0,0,0,14.4,60,0,0,0,1,.6,0,0,1,2,0
Dark chocolate|25|598,7.8,46,43,10.9,2,0,0,.6,7.3,.04,0,.3,73,11.9,228,3.3,715,20,0
`;

/** A food has a name `n`, a serving `p` in grams and nutrient values `v` per 100 g. */
const FOODS = FOOD_TABLE.trim()
  .split('\n')
  .map((line) => {
    const [name, serving, values] = line.split('|');
    return { n: name, p: Number(serving), v: values.split(',').map(Number) };
  });

const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];
