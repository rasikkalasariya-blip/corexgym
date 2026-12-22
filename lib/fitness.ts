export const activityLevels = [
  ['Sedentary', 1.2], ['Lightly active', 1.375], ['Moderately active', 1.55],
  ['Very active', 1.725], ['Extremely active', 1.9],
] as const;

export const poundsPerKg = 1 / 0.45359237;
export const inchesPerCm = 1 / 2.54;

export type FitnessInput = {
  age: number; height: number; weight: number; sex: 'female' | 'male';
  activity: number; goal: 'lose' | 'maintain' | 'gain'; units: 'metric' | 'imperial';
};

export function estimateFitness(input: FitnessInput) {
  const kg = input.units === 'metric' ? input.weight : input.weight / poundsPerKg;
  const cm = input.units === 'metric' ? input.height : input.height / inchesPerCm;
  if (!Number.isInteger(input.age) || input.age < 18 || input.age > 100 ||
      !Number.isFinite(kg) || kg < 30 || kg > 350 ||
      !Number.isFinite(cm) || cm < 120 || cm > 240 ||
      !activityLevels.some(([, multiplier]) => multiplier === input.activity)) {
    throw new Error('Enter an age from 18 to 100, height from 120 to 240 cm and weight from 30 to 350 kg, or their imperial equivalents.');
  }
  const resting = 10 * kg + 6.25 * cm - 5 * input.age + (input.sex === 'male' ? 5 : -161);
  const bmr = Math.round(resting);
  const maintenance = Math.round(resting * input.activity);
  const bmi = Math.round(kg / (cm / 100) ** 2 * 10) / 10;
  const deficitAllowed = input.goal === 'lose' && bmi >= 18.5 && maintenance >= 1800;
  const target = deficitAllowed ? Math.max(maintenance - 250, 1600, bmr) :
    input.goal === 'gain' ? maintenance + 250 : maintenance;
  const calories = maintenance >= 1500 && bmi >= 18.5 ? target : null;
  const proteinCalories = Math.round(target * .25);
  const fatCalories = Math.round(target * .30);
  const carbCalories = target - proteinCalories - fatCalories;
  return {
    bmr, maintenance, calories, bmi, deficitAllowed,
    macros: calories === null ? [] : [
      { name: 'Protein', calories: proteinCalories, grams: proteinCalories / 4, color: 'red' },
      { name: 'Carbs', calories: carbCalories, grams: carbCalories / 4, color: 'cream' },
      { name: 'Fat', calories: fatCalories, grams: fatCalories / 9, color: 'gray' },
    ],
  };
}

