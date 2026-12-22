'use client';

import { useState, type FormEvent } from 'react';
import { Calculator, ChevronRight, Flame } from 'lucide-react';
import { activityLevels, estimateFitness, inchesPerCm, poundsPerKg, type FitnessInput } from '@/lib/fitness';
import { Cta } from './ui';
import { track } from './analytics';

export default function FitnessCalculator() {
  const [units, setUnits] = useState<FitnessInput['units']>('metric');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [result, setResult] = useState<ReturnType<typeof estimateFitness>>();
  const [error, setError] = useState('');
  const [started, setStarted] = useState(false);

  function changeUnits(next: typeof units) {
    if (units === next) return;
    const convert = (value: string, ratio: number) => value ? String(Math.round(Number(value) * ratio * 100) / 100) : '';
    setHeight(convert(height, next === 'metric' ? 1 / inchesPerCm : inchesPerCm));
    setWeight(convert(weight, next === 'metric' ? 1 / poundsPerKg : poundsPerKg));
    setUnits(next);
  }

  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const sex = data.get('sex') as FitnessInput['sex'];
    const goal = data.get('goal') as FitnessInput['goal'];
    try {
      setResult(estimateFitness({ age: Number(data.get('age')), height: Number(height), weight: Number(weight),
        sex, goal, activity: Number(data.get('activity')), units }));
      setError('');
      track('calculator_complete');
    } catch (cause) {
      setError((cause as Error).message);
      setResult(undefined);
    }
  }

  return <div className="calculator-grid">
    <form className="panel calculator-form" onSubmit={calculate} onFocus={() => {
      if (!started) { setStarted(true); track('calculator_start'); }
    }}>
      <div className="panel-head"><h3><Calculator size={21} /> Enter Your Metrics</h3>
        <div className="segmented" aria-label="Measurement units">
          <button type="button" aria-pressed={units === 'metric'} onClick={() => changeUnits('metric')}>Metric</button>
          <button type="button" aria-pressed={units === 'imperial'} onClick={() => changeUnits('imperial')}>Imperial</button>
        </div>
      </div>
      <div className="form-grid">
        <label>Age<input name="age" type="number" min={18} max={100} required placeholder="30" /></label>
        <label>Sex used for estimate<select name="sex" required defaultValue=""><option value="" disabled>Select</option><option value="female">Female</option><option value="male">Male</option></select></label>
        <label>Height ({units === 'metric' ? 'cm' : 'in'})<input type="number" step="any" name="height" required placeholder={units === 'metric' ? '175' : '69'} value={height} onChange={event => setHeight(event.target.value)} /></label>
        <label>Weight ({units === 'metric' ? 'kg' : 'lb'})<input type="number" step="any" name="weight" required placeholder={units === 'metric' ? '75' : '165'} value={weight} onChange={event => setWeight(event.target.value)} /></label>
        <label>Activity level<select name="activity" defaultValue="1.55">{activityLevels.map(([label, value]) => <option value={value} key={value}>{label}</option>)}</select></label>
        <label>Fitness goal<select name="goal" defaultValue="maintain"><option value="maintain">Maintain weight</option><option value="lose">Lose weight</option><option value="gain">Build mass</option></select></label>
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      <button className="button primary full">Calculate My Fitness Plan <ChevronRight size={18} /></button>
    </form>
    <div className="panel calculator-result" aria-live="polite">
      <p className="eyebrow"><Flame size={17} /> Your Daily Energy Estimate</p>
      {result ? <>
        {result.calories === null ? <p>A calorie target is unavailable for these inputs. Ask a qualified professional for personalized guidance.</p> :
          <div className="calorie-number" key={result.calories}>{result.calories.toLocaleString()}<span> kcal / day target</span></div>}
        <div className="stats-row"><span><strong>{result.bmr}</strong> Resting kcal</span><span><strong>{result.maintenance}</strong> Maintenance kcal</span><span><strong>{result.bmi}</strong> BMI</span></div>
        {result.calories !== null && <>
          <div className="macro-bar" aria-hidden>{result.macros.map(macro => <i key={macro.name} className={macro.color} style={{ width: (macro.calories / (result.calories ?? 1) * 100) + '%' }} />)}</div>
          <ul className="macros">{result.macros.map(macro => <li key={macro.name}><span>{macro.name}</span><strong>{macro.grams.toFixed(1)} g</strong><small>{macro.calories} kcal</small></li>)}</ul>
        </>}
      </> : <div className="calc-empty"><h3>Enter your metrics to see your results.</h3><p>Maintenance calories, goal target, BMI and a sample macro breakdown will appear here.</p></div>}
      <p className="microcopy">General estimates for adults. Resting energy uses the <a href="https://pubmed.ncbi.nlm.nih.gov/2305711/">Mifflin–St Jeor equation</a>. Daily maintenance applies an activity multiplier. The sample macro split allocates 25% protein, 45% carbohydrate and 30% fat. A weight-loss target is omitted when the estimated maintenance or BMI is low.</p>
      <Cta href="/free-trial" kind="text" placement="calculator">Get Your Personalized Fitness Plan</Cta>
    </div>
  </div>;
}

