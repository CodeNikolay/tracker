/* Exercises, training plans and default habits. */

const MUSCLE_GROUPS=['Chest','Back','Legs','Shoulders','Arms','Core'];

/* Exercise: muscle group */
const EXERCISES={'Bench press':'Chest','Incline bench press':'Chest','Dips':'Chest','Cable fly':'Chest','Pull-ups':'Back','Barbell row':'Back','Lat pulldown':'Back','Deadlift':'Back','Squat':'Legs','Leg press':'Legs','Romanian deadlift':'Legs','Leg curl':'Legs','Calf raise':'Legs','Shoulder press':'Shoulders','Lateral raise':'Shoulders','Face pulls':'Shoulders','Biceps curls':'Arms','Triceps pushdown':'Arms','Plank':'Core','Leg raise':'Core'};

const TRAINING_PLANS={Push:['Bench press','Incline bench press','Shoulder press','Lateral raise','Triceps pushdown'],Pull:['Pull-ups','Barbell row','Lat pulldown','Face pulls','Biceps curls'],Legs:['Squat','Romanian deadlift','Leg press','Leg curl','Calf raise'],'Full body':['Squat','Bench press','Barbell row','Shoulder press','Leg raise']};

const SPORTS=['Running','Cycling','Swimming','Football','Yoga','Hiking','Rowing'];

/** p = protein, b = fibre, w = water. Habits with `auto` are ticked off automatically once the matching daily goal is reached. */
const defaultHabits = () => [
  { id: 'p', n: 'Protein goal reached', auto: 'p' },
  { id: 'b', n: 'Fibre goal reached', auto: 'b' },
  { id: 'w', n: 'Water goal reached', auto: 'w' },
  { id: 'k', n: 'Took creatine' },
  { id: 's', n: 'At least 7 hours of sleep' },
  { id: 't', n: '10,000 steps' },
];
