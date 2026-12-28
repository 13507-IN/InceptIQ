import React, { useState } from 'react';
import { modelFields, scenarios, project, display, validNumber } from '../lib/startupFinance';

type Values = Record<string, number | string>;
export type FinancialModel = { inputs: Values; origins: Record<string, string> };

export default function FinancialScenarios({ model, currency }: { model: FinancialModel; currency: string }) {
  const [edits, setEdits] = useState<Values>({});
  const [selected, setSelected] = useState(1);
  const inputs = { ...model.inputs, ...edits };
  const results = scenarios.map(scenario => project(inputs, scenario));
  const { metrics, years } = results[selected];
  const maxSales = Math.max(0, ...years.map(y => Number.isFinite(y.sales) ? y.sales : 0));
  const missing = modelFields.filter(f => f && !validNumber(f, inputs[f.key]));

  return <>
    <h2>Financial projections · {currency}</h2>
    <p>Calculated from monthly assumptions. Year 1 starts with the first projected selling month. Adjust the assumptions to test a different plan.</p>
    <details open={missing.length > 0}>
      <summary>Edit assumptions{missing.length > 0 && ' · ' + missing.length + ' unknown'}</summary>
      <p>Changes stay on this page. The saved report and PDF keep the original inputs.</p>
      <div className="sr-inputs">
        {modelFields.map(f => f && <label key={f.key}>
          {f.label}
          <input type="number" value={inputs[f.key] ?? ''} min={0} max={f.kind === 'percent' ? 100 : 1e12}
            step={f.kind === 'count' ? 1 : 'any'} placeholder="Unknown"
            onChange={event => setEdits({ ...edits, [f.key]: event.target.value })} />
          <small>{!validNumber(f, inputs[f.key]) ? (inputs[f.key] ? 'Invalid value' : 'Unknown') :
            f.key in edits ? 'Adjusted' : model.origins[f.key]}</small>
        </label>)}
      </div>
      <button type="button" className="sr-reset" onClick={() => setEdits({})}>Reset assumptions</button>
    </details>
    <div className="sr-table">
      <table>
        <caption>Projected revenue by scenario · {currency}</caption>
        <thead><tr><th>Scenario</th>{years.map(y => <th key={y.year}>Year {y.year}</th>)}</tr></thead>
        <tbody>{results.map((r, i) => <tr key={i}><th>{scenarios[i].name}</th>
          {r.years.map(y => <td key={y.year}>{display(y.sales)}</td>)}</tr>)}</tbody>
      </table>
    </div>
    <p>Conservative assumes 25% fewer new customers and 15% higher costs. Optimistic assumes 25% more new customers and 10% lower costs. Price and churn stay fixed.</p>
    <nav aria-label="Financial scenario">{scenarios.map((scenario, i) => <button type="button" key={scenario.name}
      aria-pressed={selected === i} onClick={() => setSelected(i)}>{scenario.name}</button>)}</nav>
    <div aria-live="polite">
      <div className="sr-table">
        <table>
          <caption>{scenarios[selected].name} case · {currency}</caption>
          <thead><tr><th>Period</th><th>Customers at year end</th><th>Revenue</th><th>Operating result</th></tr></thead>
          <tbody>{years.map(y => <tr key={y.year}>
            <th>Year {y.year}</th><td>{display(Math.round(y.customers))}</td>
            <td>{display(y.sales)}{maxSales > 0 && <span className="sr-bar" style={{width: (y.sales / maxSales * 100) + '%'}} />}</td>
            <td>{display(y.profit)}</td>
          </tr>)}</tbody>
        </table>
      </div>
      <dl>{Object.entries(metrics).map(([label, value]) => <div key={label}>
        <dt>{label}</dt><dd>{display(value)}</dd>
      </div>)}</dl>
      {metrics['Monthly contribution per customer'] <= 0 && <p>At this price each customer contributes zero or less toward fixed costs. Review pricing and direct costs.</p>}
      {metrics['Monthly net burn'] === 0 && <p>Current revenue covers modeled spending. There is no positive monthly burn to use for runway.</p>}
    </div>
    <details><summary>How these figures are calculated</summary>
      <p>Each month, retained customers plus new customers pay the monthly price. Operating result subtracts direct costs, fixed costs and acquisition spend. It excludes taxes, financing and one-time setup costs. Acquisition spend equals new customers times cost per acquisition.</p>
      <p>Break-even customers cover monthly fixed costs and acquisition spend at the contribution per customer. Burn uses current revenue if given, otherwise starting customers times price. Runway divides cash by positive burn. Lifetime gross profit uses monthly contribution times lifetime. Dashes indicate missing inputs or an undefined ratio.</p>
    </details>
  </>;
}
