import React, { useState } from 'react';
import { apiService } from '../services/api';

interface Props {
  industry: string;
  overallScore?: number;
  ideaTitle?: string;
}

export default function IndustryBenchmark({ industry, overallScore, ideaTitle }: Props) {
  const [lines, setLines] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const load = async () => {
    setLoading(true);
    try {
      const { data } = await apiService.getIndustryBenchmark(industry, overallScore, ideaTitle);
      const insights = [data?.industryInsights, data?.industryTrends, data?.improvementAreas]
        .flat().filter(value => typeof value === 'string');
      setLines(insights.length ? insights : ['No industry insights available.']);
    } catch {
      setLines(['Could not load industry insights. Please try again.']);
    } finally {
      setLoading(false);
    }
  };
  return <section>
    <h3>Industry context</h3>
    <p>AI-generated comparisons for {industry}. No measured peer ranking is available.</p>
    <button className="sr-reset" disabled={loading} onClick={load}>{loading ? 'Loading...' : 'Generate industry insights'}</button>
    <ul>{lines.map((line, i) => <li key={i}>{line}</li>)}</ul>
  </section>;
}
