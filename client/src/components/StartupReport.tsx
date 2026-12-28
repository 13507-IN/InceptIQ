import { project, display } from '../lib/startupFinance';
import React, { useState } from 'react';
import FinancialScenarios, { FinancialModel } from './FinancialScenarios';
import IndustryBenchmark from './IndustryBenchmark';
import './StartupReport.css';

type Facts = Record<string, string | number>;
type Item = Record<string, string>;
type Tier = { value: string; description: string };
interface Report {
  overallScore?: number;
  uniquenessScore?: number;
  competitionScore?: number;
  marketViabilityScore?: number;
  moatScore?: number;
  scores?: Record<string, { score: number | null; weight: number; reason: string }>;
  verdict?: Item;
  confidence?: string;
  currency?: string;
  financialModel?: FinancialModel;
  financials?: Item;
  rationale?: string;
  validation?: { hypothesis: string; gaps: string[]; experiments: Item[] };
  evidence?: Facts;
  sources?: { id: number; url: string; title: string; date?: string }[];
  searchRequested?: boolean;
  roadmap?: { period: string; goal: string; actions: string[]; milestone: string; decision: string }[];
  marketSizing?: { tam: Tier; sam: Tier; som: Tier; methodology: string; growthRate?: string; sources?: string[] };
  analysis?: {
    uniqueness?: { summary: string; strengths: string[]; concerns: string[] };
    marketViability?: { summary: string; targetAudience: string; marketSize: string; trends: string[] };
    competition?: { summary: string; directCompetitors: string[]; indirectCompetitors: string[]; competitiveAdvantage: string };
    risks?: Item[]; opportunities?: Item[];
  };
  keyMetrics?: Item; goToMarket?: Item; canvas?: Item; swot?: Item; mvp?: Item; investor?: Item;
  competitors?: Item[]; risks?: Item[]; opportunities?: Item[]; recommendations?: Item[];
  error?: string;
}

function FactsList({ title, values }: { title?: string; values?: Facts }) {
  const entries = Object.entries(values || {}).filter(([, v]) => v != null && v !== '');
  if (!entries.length) return null;
  return <>{title && <h3>{title}</h3>}<dl>{entries.map(([key, value]) =>
    <div key={key}><dt>{key.replace(/([a-z])([A-Z0-9])/g, '$1 $2')}</dt><dd>{String(value)}</dd></div>)}</dl></>;
}

function Points({ title, items }: { title?: string; items?: string[] }) {
  return items?.length ? <>{title && <h3>{title}</h3>}<ul>{items.map((item, i) => <li key={i}>{item}</li>)}</ul></> : null;
}

function Matrix({ title, items, columns }: { title: string; items?: Item[]; columns: Item }) {
  return items?.length ? <div className="sr-table"><table className="sr-text">
    <caption>{title}</caption><thead><tr>{Object.values(columns).map(label => <th key={label}>{label}</th>)}</tr></thead>
    <tbody>{items.map((row, i) => <tr key={i}>{Object.keys(columns).map(key => <td key={key}>{row[key] || '—'}</td>)}</tr>)}</tbody>
  </table></div> : null;
}

export default function StartupReport({ report: r, industry, title, shared = false }: {
  report: Report; industry?: string; title?: string; shared?: boolean;
}) {
  const [tab, setTab] = useState('Overview');
  const navigation = React.useRef<HTMLElement>(null);
  const select = (name: string) => {
    setTab(name);
    if ((navigation.current?.getBoundingClientRect().top ?? 0) < 72) {
      navigation.current?.scrollIntoView({ block: 'start' });
    }
  };
  const { marketViability: market, uniqueness, competition } = r.analysis || {};
  const breakEven = r.financialModel ? project(r.financialModel.inputs).metrics['Break-even customers'] : NaN;
  const riskList = r.risks ?? r.analysis?.risks;
  const opportunities = r.opportunities ?? r.analysis?.opportunities;
  const tabs = ['Overview', 'Market validation', 'Financials', ...(r.roadmap?.length ? ['90-day plan'] : []),
    'Competition', 'Business strategy', 'Risks & actions'];
  if (r.error) return <section className="startup-report"><h2>Incomplete report</h2><p>{r.error}</p></section>;
  return <section className="startup-report" aria-label="Startup report">
    <header>
      <div><small>AI assessment</small><div className="sr-score">{r.overallScore ?? '—'}<small> / 100</small></div></div>
      <div><h2>{r.verdict?.decision || 'Startup viability'}</h2>
        <p>{r.verdict?.reason || market?.summary}</p>
        {r.confidence && <small>{r.confidence} confidence in demand · Based on reported feedback and traction</small>}
      </div>
    </header>
    <nav ref={navigation} aria-label="Report sections">{tabs.map(name => <button type="button" key={name}
      aria-pressed={tab === name} onClick={() => select(name)}>{name}</button>)}</nav>
    {tab === 'Overview' && <>
      {r.verdict && <div className="sr-overview">
        <button onClick={() => select('Market validation')}><small>Demand to test</small>{r.validation?.hypothesis}</button>
        <button onClick={() => select('Financials')}><small>Original base case</small>
          {Number.isFinite(breakEven) ? display(breakEven) + ' paying customers to break even' :
            r.financialModel ? 'Check pricing and costs to estimate break-even' : 'Review funding needs'}</button>
        <button onClick={() => select('90-day plan')}><small>First action</small>{r.verdict.next}</button>
      </div>}
      <FactsList values={{ 'Strongest advantage': r.verdict?.advantage || '', 'Main threat': r.verdict?.threat || '',
        'Defensibility score': r.moatScore ?? '' }} />
      {r.scores ? <>
        <h3>How the score was calculated</h3>
        <p>AI judgments use a weighted average across scored factors. Missing factors are excluded and the remaining weights are rescaled.</p>
        <div className="sr-table"><table className="sr-text"><thead><tr><th>Factor</th><th>Weight</th><th>Score</th><th>Reason and next step</th></tr></thead>
          <tbody>{Object.entries(r.scores).map(([key, item]) => <tr key={key}><th>{key}</th>
            <td>{item.weight}%</td><td>{item.score ?? '—'}{item.score != null && <span className="sr-bar" style={{ width: item.score + '%' }} />}</td>
            <td>{item.reason}</td></tr>)}</tbody></table></div>
      </> : <FactsList title="Scores" values={{ Uniqueness: r.uniquenessScore ?? '—', 'Market viability': r.marketViabilityScore ?? '—', Competition: r.competitionScore ?? '—' }} />}
      <h3>Uniqueness</h3><p>{uniqueness?.summary}</p>
      <Points title="Strengths" items={uniqueness?.strengths} /><Points title="Concerns" items={uniqueness?.concerns} />
    </>}
    {tab === 'Market validation' && <>
      <h2>Market validation</h2>
      <p>{r.validation?.hypothesis || market?.summary}</p>
      {r.evidence && (Object.keys(r.evidence).length ? <FactsList title="Founder-provided evidence" values={r.evidence} />
        : <p>No customer evidence supplied. Treat demand as an untested assumption.</p>)}
      <Points title="What remains unproven" items={r.validation?.gaps} />
      <Matrix title="Suggested validation experiments" items={r.validation?.experiments}
        columns={{ test: 'Experiment', threshold: 'Success threshold', response: 'If it fails' }} />
      <h3>Market size · AI estimates</h3><p>{market?.summary}</p>
      <FactsList values={{ 'First customers': market?.targetAudience || '', 'Market potential': market?.marketSize || '' }} />
      {(['tam', 'sam', 'som'] as const).map((tier, i) => {
        const item = r.marketSizing?.[tier];
        const amount = item?.value || r.financials?.[tier];
        return amount ? <FactsList key={tier} values={{[['Total market (TAM)', 'Serviceable market (SAM)', 'Obtainable market (SOM)'][i]]:
          [amount, item?.description].filter(Boolean).join(' · ') }} /> : null;
      })}
      <p>{r.marketSizing?.methodology}</p>
      <Points title="Trends to investigate" items={market?.trends} />
      <h3>Research sources</h3>
      {r.sources?.length ? <><p>Retrieved search results. Check the linked evidence before relying on an estimate.</p>
        {r.sources.map(source => <p key={source.id}><a href={source.url} target="_blank" rel="noreferrer">[{source.id}] {source.title}</a> {source.date}</p>)}</>
        : <p>{r.searchRequested ? 'No search results were available.' : 'No live sources were retrieved.'} Market claims need independent validation.</p>}
      <Points items={r.marketSizing?.sources} />
      {!shared && industry && <IndustryBenchmark industry={industry} overallScore={r.overallScore} ideaTitle={title} />}
    </>}
    <div hidden={tab !== 'Financials'}>
      {r.financialModel ? <FinancialScenarios model={r.financialModel} currency={r.currency || 'INR'} />
        : <p>{r.roadmap ? 'Private financial assumptions are excluded from this copy.' : 'This earlier report has no editable financial model.'}</p>}
      <h3>AI planning estimates</h3><p>{r.rationale}</p>
      {r.financialModel && <p>These estimates describe the initial AI scenario. Your private inputs override estimates in the calculator only.</p>}
      <FactsList values={r.keyMetrics} /><FactsList values={r.financials} />
    </div>
    {tab === '90-day plan' && <>
      <h2>90-day execution plan</h2>
      {r.roadmap?.map(phase => <article key={phase.period}><small>{phase.period}</small><h3>{phase.goal}</h3>
        <Points items={phase.actions} /><FactsList values={{ Milestone: phase.milestone, 'If missed': phase.decision }} /></article>)}
      <FactsList title="Customer acquisition and launch" values={r.goToMarket} />
    </>}
    {tab === 'Competition' && <>
      <h2>Competitive landscape</h2><p>{competition?.summary}</p>
      <Matrix title="Competitor comparison · AI assessment" items={r.competitors} columns={{ name: 'Company', audience: 'Buyer', pricing: 'Pricing', features: 'Features', weakness: 'Gap', edge: 'Your edge' }} />
      <Points title="Direct competitors" items={competition?.directCompetitors} />
      <Points title="Indirect alternatives" items={competition?.indirectCompetitors} />
      <h3>Competitive advantage</h3><p>{competition?.competitiveAdvantage}</p>
    </>}
    {tab === 'Business strategy' && <>
      <h2>Business strategy</h2>
      <FactsList title="Business Model Canvas" values={r.canvas} />
      <FactsList title="SWOT analysis" values={r.swot} />
      <FactsList title="Minimum viable product" values={r.mvp} />
      <FactsList title="Go-to-market strategy" values={r.goToMarket} />
      <FactsList title="Investor readiness" values={r.investor} />
      {!r.canvas && !r.goToMarket && <p>Strategy details are unavailable in this earlier report.</p>}
    </>}
    {tab === 'Risks & actions' && <>
      <h2>Risks and opportunities</h2>
      <Matrix title="Risk matrix" items={riskList} columns={{ category: 'Risk', description: 'Description', likelihood: 'Likelihood', severity: 'Impact', mitigation: 'Mitigation' }} />
      <Matrix title="Opportunities" items={opportunities} columns={{ category: 'Area', description: 'Opportunity', impact: 'Impact' }} />
      <Matrix title="Recommended actions" items={r.recommendations} columns={{ priority: 'Priority', category: 'Area', action: 'Action', timeline: 'Timing' }} />
      {!riskList?.length && !opportunities?.length && !r.recommendations?.length && <p>Risk and action details are unavailable.</p>}
    </>}
  </section>;
}
