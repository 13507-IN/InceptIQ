import React, { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext, AuthContextValue } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { motion } from 'framer-motion';
import { apiService } from '../services/api';
import { Plus, Zap, FileText, Target, Rocket, ChevronDown, Sparkles, Copy, Check, ArrowUpRight, ArrowRight, Search } from 'lucide-react';

interface Analysis {
  id: string;
  input?: {
    ideaTitle?: string;
    ideaDescription?: string;
    industry?: string;
  };
  idea?: string;
  createdAt: string;
  score?: number;
  status?: string;
  analysis?: any;
}

const titleOf = (item: Analysis) => item.input?.ideaTitle || item.idea || 'Untitled idea';
const scoreOf = (item: Analysis): number | null => {
  const score = item.analysis?.analysis?.overallScore ?? item.analysis?.overallScore ?? item.score;
  return score == null || !Number.isFinite(Number(score)) ? null : Math.round(Number(score));
};

interface FollowUpReport {
  stage: string;
  stageTitle: string;
  milestoneSummary: string;
  priorities: string[];
  betaAcquisitionTactics: string[];
  launchChecklist: Array<{ task: string; category: string; timeframe: string }>;
  investorUpdateDraft: string;
}

const STAGES = [
  { id: 'validation', label: 'Validation', subtitle: 'Day 0', icon: Target, desc: 'Hypothesis testing & market score audit' },
  { id: 'mvp', label: 'MVP Building', subtitle: 'Month 1', icon: Zap, desc: 'Core feature scope & prototype testing' },
  { id: 'prelaunch', label: 'Pre-Launch Beta', subtitle: 'Month 2-3', icon: Sparkles, desc: 'Waitlist growth & early adopter feedback' },
  { id: 'launch', label: 'Market Launch', subtitle: 'Month 3+', icon: Rocket, desc: 'GTM channels & investor updates' },
  { id: 'growth', label: 'Growth', subtitle: 'After launch', icon: ArrowUpRight, desc: 'Customer retention and scaling' }
];

const FounderDashboard: React.FC = () => {
  const { token } = useContext<AuthContextValue>(AuthContext);
  const [allAnalyses, setAllAnalyses] = useState<Analysis[]>([]);
  const [activeIdeaId, setActiveIdeaId] = useState<string>('');
  const [search, setSearch] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [followUpError, setFollowUpError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Venture Stage Tracker State
  const [currentStage, setCurrentStage] = useState<string>('mvp');
  const checkIn = React.useRef<HTMLDialogElement>(null);
  const { addToast } = useToast();
  const [downloading, setDownloading] = useState<string | null>(null);

  async function downloadPDF(id: string) {
    setDownloading(id);
    try {
      await apiService.downloadReport(id);
    } catch {
      addToast({ variant: 'error', message: 'Couldn’t download this report. Please try again.' });
    } finally {
      setDownloading(null);
    }
  }
  const [progressNotes, setProgressNotes] = useState('');
  const [generatingFollowUp, setGeneratingFollowUp] = useState(false);
  const [followUpReport, setFollowUpReport] = useState<FollowUpReport | null>(null);
  const [copiedDraft, setCopiedDraft] = useState(false);

  // Dynamic 7-day checklist progress state
  const [checkedTasks, setCheckedTasks] = useState<{ [key: string]: boolean }>({});

  useEffect(() => {
    const fetchData = async () => {
      if (!token) return;
      try {
        setLoading(true);
        setError(null);
        
        const response = await apiService.getUserResearches();
        
        if (response && response.requests && Array.isArray(response.requests)) {
          const list = response.requests as Analysis[];
          setAllAnalyses(list);

          // Restore or select active idea
          const savedActiveId = localStorage.getItem('inceptiq_active_idea_id');
          if (savedActiveId && list.some(item => item.id === savedActiveId)) {
            setActiveIdeaId(savedActiveId);
          } else if (list.length > 0) {
            setActiveIdeaId(list[0].id);
          }
        } else {
          setAllAnalyses([]);
        }
      } catch (err: any) {
        console.error('Error fetching dashboard data:', err);
        setError(err.message || 'Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [token, attempt]);

  // Load checked tasks for active idea
  useEffect(() => {
    if (!activeIdeaId) return;
    try {
      const savedChecks = localStorage.getItem(`inceptiq_checklist_${activeIdeaId}`);
      if (savedChecks) {
        setCheckedTasks(JSON.parse(savedChecks));
      } else {
        setCheckedTasks({});
      }
      localStorage.setItem('inceptiq_active_idea_id', activeIdeaId);
    } catch (e) {
      console.warn('Failed to load task checks:', e);
    }
  }, [activeIdeaId]);

  const activeAnalysis = allAnalyses.find(a => a.id === activeIdeaId) || allAnalyses[0];

  // Derive dynamic 7-day checklist items from active idea's AI recommendations
  const getDynamicChecklist = () => {
    if (!activeAnalysis) return [];
    
    const rootAnalysis = (activeAnalysis as any).analysis?.analysis ?? (activeAnalysis as any).analysis ?? {};
    const recommendations = (activeAnalysis as any).analysis?.recommendations 
      || rootAnalysis.recommendations 
      || [];

    if (Array.isArray(recommendations) && recommendations.length > 0) {
      return recommendations.map((rec: any, idx: number) => ({
        id: `task_${idx}`,
        day: `Day ${Math.min(idx + 1, 7)}`,
        title: typeof rec === 'string' ? rec : (rec.action || rec.category || 'Action Item'),
        category: rec.category || 'Strategy',
        priority: rec.priority || 'High',
        timeframe: rec.timeline || 'Immediate'
      }));
    }

    // Fallback dynamic tasks if recommendations are minimal
    const ideaTitle = activeAnalysis.input?.ideaTitle || 'Startup Idea';
    return [
      { id: 'task_0', day: 'Day 1', title: `Conduct 5 problem-discovery interviews for ${ideaTitle}`, category: 'User Discovery', priority: 'High', timeframe: 'Day 1-2' },
      { id: 'task_1', day: 'Day 2', title: 'Audit top 3 direct competitors in Competitor Tracker', category: 'Competitive Intelligence', priority: 'High', timeframe: 'Day 2' },
      { id: 'task_2', day: 'Day 3-4', title: 'Draft value proposition headline & early waitlist landing page', category: 'MVP Setup', priority: 'Medium', timeframe: 'Day 3-4' },
      { id: 'task_3', day: 'Day 5-6', title: 'Define key acquisition channel & test initial messaging', category: 'Go-To-Market', priority: 'High', timeframe: 'Day 5-6' },
      { id: 'task_4', day: 'Day 7', title: 'Review unit economics & export executive PDF report for pitch', category: 'Investor Prep', priority: 'Medium', timeframe: 'Day 7' }
    ];
  };

  const checklistItems = getDynamicChecklist();

  const toggleTask = (taskId: string) => {
    const updated = { ...checkedTasks, [taskId]: !checkedTasks[taskId] };
    setCheckedTasks(updated);
    if (activeIdeaId) {
      localStorage.setItem(`inceptiq_checklist_${activeIdeaId}`, JSON.stringify(updated));
    }
  };

  const completedCount = checklistItems.filter(item => checkedTasks[item.id]).length;
  const progressPercentage = checklistItems.length > 0 ? Math.round((completedCount / checklistItems.length) * 100) : 0;

  const handleRunFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeIdeaId) return;
    try {
      setFollowUpError('');
      setGeneratingFollowUp(true);
      const res = await apiService.runVentureFollowUp(activeIdeaId, currentStage, progressNotes);
      setFollowUpReport(res.data);
      checkIn.current?.close();
      setProgressNotes('');
    } catch (err: any) {
      console.error(err);
      setFollowUpError(err.message || 'Couldn’t generate the playbook. Please try again.');
    } finally {
      setGeneratingFollowUp(false);
    }
  };

  const copyInvestorDraft = () => {
    if (!followUpReport?.investorUpdateDraft) return;
    navigator.clipboard.writeText(followUpReport.investorUpdateDraft);
    setCopiedDraft(true);
    setTimeout(() => setCopiedDraft(false), 2000);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const scores = allAnalyses.map(scoreOf).filter((score): score is number => score !== null);
  const average = scores.length ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) : '—';
  const visibleIdeas = allAnalyses.filter(item => titleOf(item).toLowerCase().includes(search.trim().toLowerCase()));

  function selectIdea(id: string) {
    if (activeIdeaId === id) return;
    setActiveIdeaId(id);
    setFollowUpReport(null);
    setProgressNotes('');
    setCurrentStage('mvp');
  }

  return (
    <div className="site-width py-8 sm:py-10 tabular-nums text-sand-100">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-7">
        <h1 className="workspace-title">Founder dashboard</h1>
        {activeAnalysis && <Link to="/founder/analysis" className="action-link"><Plus size={17} /> New analysis</Link>}
      </div>
      {loading ? (
        <div className="workspace-panel text-sand-400" role="status">Loading analyses…
          <div className="mt-5 h-20 rounded-lg bg-white/5" />
        </div>
      ) : error ? (
        <div role="alert" className="workspace-panel">
          {error} <button onClick={() => setAttempt(attempt + 1)} className="text-sage-300 ml-2 hover:underline">Try again</button>
        </div>
      ) : !activeAnalysis ? (
        <section className="workspace-panel grid md:grid-cols-2 items-center gap-8">
          <div className="sm:p-5">
            <h2 className="text-2xl font-medium">Start with a startup idea</h2>
            <p className="text-sand-400 my-5 max-w-sm leading-relaxed">Enter a description or upload a pitch deck to get a market assessment and your first seven-day action plan.</p>
            <Link className="action-link" to="/founder/analysis">Create first analysis <ArrowRight size={16} /></Link>
          </div>
          <img className="w-full rounded-xl" src="/@LofiMidnight24.jpg" alt="" />
        </section>
      ) : (
        <>
          <div className="workspace-panel grid grid-cols-3 lg:grid-cols-[minmax(0,2fr)_1fr_1fr_1fr] items-center gap-y-6 mb-5">
            <div className="col-span-3 lg:col-span-1 lg:pr-6">
              <label htmlFor="idea" className="text-sm text-sand-400">Active idea</label>
              <div className="relative mt-1">
                <select id="idea" value={activeIdeaId} onChange={e => selectIdea(e.target.value)}
                  className="bg-[#111b36] hover:text-sage-300 cursor-pointer font-display text-xl font-semibold w-full appearance-none truncate pr-7 py-1">
                  {allAnalyses.map(a => <option value={a.id} key={a.id}>{titleOf(a)} · {formatDate(a.createdAt)}</option>)}
                </select>
                <ChevronDown className="absolute top-2 right-0 pointer-events-none text-sand-400" size={18} />
              </div>
            </div>
            {[
              ['Idea score', scoreOf(activeAnalysis) ?? '—'],
              ['Avg. score', average],
              ['Tasks done', progressPercentage + '%']
            ].map(([label, value]) => (
              <div key={label} className="border-l border-white/10 pl-3 sm:pl-8">
                <p className="text-sand-400 text-xs sm:text-sm">{label}</p>
                <p className="text-2xl sm:text-3xl font-semibold mt-1">{value}</p>
              </div>
            ))}
          </div>
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
            <section className="workspace-panel">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <h2 className="text-xl font-medium">7-day action plan</h2>
                <Link to={`/results/${activeIdeaId}`} className="text-sage-300 text-sm hover:underline flex items-center gap-1">View report <ArrowUpRight size={16} /></Link>
              </div>
              <p className="mt-2 text-sand-400 text-sm" aria-live="polite">{completedCount} of {checklistItems.length} tasks complete</p>
              <div className="flex gap-1 mt-4 mb-3" aria-hidden="true">
                {checklistItems.map(item => <span key={item.id} className={`h-1.5 rounded-full flex-1 ${checkedTasks[item.id] ? 'bg-sage-400' : 'bg-white/10'}`} />)}
              </div>
              <div className="divide-y divide-white/10">
                {checklistItems.map(item => (
                  <label key={item.id} className="flex items-start py-3.5 gap-3 cursor-pointer hover:text-sage-200">
                    <input type="checkbox" checked={!!checkedTasks[item.id]} onChange={() => toggleTask(item.id)} className="mt-1 h-4 w-4 accent-sage-400 shrink-0 cursor-pointer [color-scheme:dark]" />
                    <span className="min-w-0">
                      <span className={`block text-[15px] break-words ${checkedTasks[item.id] ? 'line-through text-sand-400' : ''}`}>{item.title}</span>
                      <span className="block mt-1 text-xs text-sand-400">{item.day} · {item.category} · {item.priority} priority</span>
                    </span>
                  </label>
                ))}
              </div>
            </section>
            <section className="workspace-panel flex flex-col">
              <h2 className="text-xl font-medium">Venture stage</h2>
              <p className="text-sm mt-2 text-sand-400">Select a stage for your next AI check-in.</p>
              <div className="mt-3 mb-5 flex-1 flex flex-col justify-evenly">
                {STAGES.map(({ id, label, subtitle, desc, icon: Icon }) => (
                  <button key={id} onClick={() => setCurrentStage(id)} aria-pressed={id === currentStage}
                    className="flex gap-3 text-left items-start w-full py-3 border-b border-white/10 text-sand-400 hover:text-sand-100 aria-pressed:text-sage-300 aria-pressed:border-sage-400">
                    <Icon size={17} className="mt-0.5 shrink-0" />
                    <span className="flex-1 text-sm font-medium">{label}
                      {id === currentStage && <span className="block text-sand-300 font-normal mt-1">{desc}</span>}
                    </span>
                    <span className="text-xs mt-0.5">{subtitle}</span>
                  </button>
                ))}
              </div>
              <button className="w-full inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/15 py-3 font-medium rounded-full text-sm"
                onClick={() => { setFollowUpError(''); checkIn.current?.showModal(); }}>
                Start milestone check-in <ArrowRight size={16} />
              </button>
            </section>
          </div>
        {/* Render Follow-Up Report Result */}
          {followUpReport && (
            <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="workspace-panel mt-5 space-y-6">
              <div className="flex items-center justify-between border-b border-stone-800 pb-4">
                <div>
                  <span className="text-xs  font-bold px-3 py-1 bg-sage-500/20 text-sage-300 rounded-full">
                    {followUpReport.stage?.toUpperCase()} MILESTONE REPORT
                  </span>
                  <h3 className="text-2xl font-bold text-sand-100 mt-2">{followUpReport.stageTitle}</h3>
                </div>
                <button onClick={() => setFollowUpReport(null)} className="text-xs text-stone-400 hover:text-sand-200">Close</button>
              </div>

              <p className="text-sand-200 text-sm leading-relaxed">{followUpReport.milestoneSummary}</p>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="bg-[#111b36] p-5 rounded-xl border border-stone-800">
                  <h4 className="text-sm font-bold text-sage-300 mb-3 ">Top Priorities</h4>
                  <ul className="space-y-2">
                    {(followUpReport.priorities || []).map((p, i) => (
                      <li key={i} className="text-sm text-sand-200 flex items-start gap-2">
                        <span className="text-sage-400 font-bold">•</span> {p}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-[#111b36] p-5 rounded-xl border border-stone-800">
                  <h4 className="text-sm font-bold text-emerald-400 mb-3 ">Beta & Customer Acquisition Tactics</h4>
                  <ul className="space-y-2">
                    {(followUpReport.betaAcquisitionTactics || []).map((t, i) => (
                      <li key={i} className="text-sm text-sand-200 flex items-start gap-2">
                        <span className="text-emerald-400 font-bold">•</span> {t}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Investor Update Email Draft */}
              {followUpReport.investorUpdateDraft && (
                <div className="bg-[#111b36] p-5 rounded-xl border border-stone-800">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-sm font-bold text-amber-400 ">Investor Update Email Draft</h4>
                    <button
                      onClick={copyInvestorDraft}
                      className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 rounded-lg transition-colors font-medium"
                    >
                      {copiedDraft ? <><Check className="h-3.5 w-3.5" /> Copied!</> : <><Copy className="h-3.5 w-3.5" /> Copy Draft</>}
                    </button>
                  </div>
                  <pre className="text-xs text-sand-300 font-sans break-words whitespace-pre-wrap bg-[#0a122a] p-4 rounded-lg border border-stone-800">
                    {followUpReport.investorUpdateDraft}
                  </pre>
                </div>
              )}
            </motion.div>
          )}
          <section className="mt-9">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <h2 className="text-xl font-medium">Saved analyses <span className="text-sand-400 ml-1">{visibleIdeas.length}</span></h2>
              <label className="flex items-center gap-3 border border-white/20 rounded-lg py-2 px-3 text-sand-400 text-sm max-sm:w-full">
                <Search size={16} />
                <input type="search" aria-label="Search saved analyses" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search ideas" className="bg-transparent text-sand-100 min-w-0 flex-1" />
              </label>
            </div>
            {!visibleIdeas.length && <p className="text-sand-400 py-4">No saved ideas match this search. <button className="text-sage-300" onClick={() => setSearch('')}>Clear search</button></p>}
            <div className="divide-y divide-white/10">
              {visibleIdeas.map(item => (
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6 py-4" key={item.id}>
                  <div className="flex-1 min-w-0">
                    <Link className="block truncate font-medium hover:text-sage-300" to={`/results/${item.id}`}>{titleOf(item)}</Link>
                    <p className="text-xs mt-1 text-sand-400">{formatDate(item.createdAt)} · Score {scoreOf(item) ?? '—'}/100</p>
                  </div>
                  <div className="flex items-center justify-between gap-4 sm:gap-6 text-sm">
                    {item.id === activeIdeaId ? <span className="text-sage-300">Active idea</span> : <button onClick={() => selectIdea(item.id)} className="hover:underline">Set active</button>}
                    <button disabled={downloading !== null} onClick={() => downloadPDF(item.id)}
                      className="flex items-center gap-1 text-sand-300 hover:text-white py-3 disabled:opacity-60">
                      <FileText size={15} /> {downloading === item.id ? 'Saving…' : 'PDF'}
                    </button>
                    <Link className="inline-flex items-center gap-2 text-sage-300 py-3 hover:underline" to={`/results/${item.id}`}>Open <ArrowUpRight size={15} /></Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      <dialog ref={checkIn} aria-label="Milestone check-in"
        onCancel={e => { if (generatingFollowUp) e.preventDefault(); }}
        className="bg-[#111b36] text-sand-100 border border-white/10 rounded-2xl p-5 sm:p-8 max-w-lg w-[92%] shadow-2xl max-h-[90dvh] overflow-auto backdrop:bg-ink-900/80">
        <h2 className="text-2xl font-bold text-sand-100 mb-2">Milestone check-in</h2>
        <p className="text-xs text-sand-400 mb-6">
          Select your current venture stage and enter progress notes to generate launch tactics and an investor update.
        </p>

        <form onSubmit={handleRunFollowUp} className="space-y-4">
          <div>
            <label htmlFor="stage" className="block text-xs font-semibold text-stone-300 mb-1">Target Stage</label>
            <select id="stage"
              value={currentStage}
              onChange={e => setCurrentStage(e.target.value)}
              className="w-full bg-[#0a122a] border border-stone-700 text-sand-100 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-sage-500"
            >
              {STAGES.map(stage => <option key={stage.id} value={stage.id}>{stage.label}</option>)}
            </select>
          </div>

          <div>
            <label htmlFor="notes" className="block text-xs font-semibold text-stone-300 mb-1">What progress have you made?</label>
            <textarea id="notes"
              value={progressNotes}
              onChange={e => setProgressNotes(e.target.value)}
              placeholder="e.g. Built frontend MVP, gathered 40 email waitlist signups, preparing launch on Product Hunt..."
              className="w-full bg-[#0a122a] border border-stone-700 text-sand-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-sage-500 h-28 resize-none"
            />
          </div>

          {followUpError && <p role="alert" className="text-sm text-rose-300">{followUpError}</p>}
          <div className="flex gap-4 pt-4 border-t border-stone-800">
            <button type="button" disabled={generatingFollowUp} onClick={() => checkIn.current?.close()} className="flex-1 py-3 text-stone-400 hover:text-sand-200 font-medium text-sm">Cancel</button>
            <button
              type="submit"
              disabled={generatingFollowUp}
              className="flex-1 py-3 bg-sage-400 hover:bg-sage-300 text-ink-900 font-bold rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 text-sm disabled:opacity-50"
            >
              {generatingFollowUp ? <><Sparkles className="h-4 w-4 animate-spin" /> Generating...</> : <><Sparkles className="h-4 w-4" /> Generate Playbook</>}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
};

export default FounderDashboard;
