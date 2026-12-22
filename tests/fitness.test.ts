import assert from 'node:assert/strict';
import { test } from 'node:test';
import { estimateFitness, poundsPerKg, inchesPerCm, type FitnessInput } from '../lib/fitness.ts';

const sample: FitnessInput = { age: 30, height: 175, weight: 75, sex: 'male', activity: 1.55, goal: 'maintain', units: 'metric' };

test('Mifflin–St Jeor, activity multiplier, BMI and macro sums', () => {
  const result = estimateFitness(sample);
  assert.equal(result.bmr, 1699);
  assert.equal(result.maintenance, 2633);
  assert.equal(result.bmi, 24.5);
  assert.equal(result.macros.reduce((sum, macro) => sum + macro.calories, 0), result.calories);
  assert.equal(estimateFitness({ ...sample, sex: 'female' }).bmr, 1533);
});

test('imperial and metric inputs produce equivalent results', () => {
  assert.deepEqual(estimateFitness({
    ...sample, height: sample.height * inchesPerCm, weight: sample.weight * poundsPerKg, units: 'imperial',
  }), estimateFitness(sample));
});

test('goal adjustment respects low energy and low BMI estimates', () => {
  assert.equal(estimateFitness({ ...sample, goal: 'lose' }).calories, 2383);
  assert.equal(estimateFitness({ ...sample, goal: 'gain' }).calories, 2883);
  assert.equal(estimateFitness({ ...sample, weight: 54, goal: 'lose', activity: 1.2 }).deficitAllowed, false);
  assert.equal(estimateFitness({ ...sample, weight: 48, goal: 'maintain' }).calories, null);
  assert.throws(() => estimateFitness({ ...sample, age: 17 }), /18 to 100/);
  assert.throws(() => estimateFitness({ ...sample, height: NaN }), /height/);
});

