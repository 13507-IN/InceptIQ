import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useLocation, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock, Zap, Target, Wrench, Mic, HelpCircle, CheckSquare,
  Copy, Check, ExternalLink, Play, Pause, RotateCcw, Sparkles,
  AlertTriangle, ShieldAlert, Lightbulb, ChevronRight, FileText,
  Share2, ArrowLeft, Terminal, Code, Users, Flame, Info
} from 'lucide-react';
import {
  HackathonAnalysisResult,
  HackathonChecklistItem,
  HackathonToolkitCategory
} from '../types';
import { apiService } from '../services/api';

// ─── Phase Configuration ──────────────────────────────────────────────────────

interface PhaseInfo {
  name: string;
  badge: string;
  badgeColor: string;
  icon: string;
  message: string;
  submessage: string;
}

const getPhaseInfo = (percentRemaining: number): PhaseInfo => {
  if (percentRemaining > 75) {
    return {
      name: 'SETUP',
      badge: '🔧 SETUP PHASE',
      badgeColor: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
      icon: '🔧',
      message: 'Set up your project and connect your tools.',
      submessage: "Don't write business logic yet. Get boilerplate running, database connected, and environment variables set."
    };
  }
  if (percentRemaining > 35) {
    return {
      name: 'BUILD',
      badge: '🏗️ BUILD PHASE',
      badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
      icon: '🏗️',
      message: 'Focus ONLY on the Golden Demo feature.',
      submessage: 'Skip everything else. If a feature isn’t in your 2-minute demo flow, do NOT build it.'
    };
  }
  if (percentRemaining > 15) {
    return {
      name: 'POLISH',
      badge: '✨ POLISH PHASE',
      badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
      icon: '✨',
      message: 'STOP adding new features! Freeze your code.',
      submessage: 'Fix the one bug that would ruin the demo. Add sample seed data. Make the UI look clean.'
    };
  }
  if (percentRemaining > 5) {
    return {
      name: 'PITCH PREP',
      badge: '🎤 PITCH PREP',
      badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
      icon: '🎤',
      message: 'Your code is frozen. Rehearse the pitch 3 times.',
      submessage: 'Use the 2-minute practice timer. Test the live demo end-to-end once on the actual presentation machine.'
    };
  }
  return {
    name: 'FINAL CHECK',
    badge: '🏁 FINAL CHECK',
    badgeColor: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    icon: '🏁',
    message: 'Submission deadline imminent. Take a deep breath.',
    submessage: "Double check your Devpost submission link and demo video/URL. You've got this!"
  };
};

// ─── Main Component ──────────────────────────────────────────────────────────

const HackathonWarRoom: React.FC = () => {
  const { analysisId } = useParams<{ analysisId: string }>();
  const location = useLocation();
  const navigate = useNavigate();

  // State
  const [data, setData] = useState<HackathonAnalysisResult | null>(null);
  const [inputData, setInputData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'reality' | 'demo' | 'toolkit' | 'pitch' | 'qa' | 'checklist'>('reality');

  // Timer State (persisted in localStorage by analysisId)
  const timerKey = `hackathon_timer_${analysisId}`;
  const checklistKey = `hackathon_checklist_${analysisId}`;

  const [totalSeconds, setTotalSeconds] = useState<number>(() => {
    const saved = localStorage.getItem(`${timerKey}_total`);
    return saved ? parseInt(saved, 10) : 24 * 3600;
  });

  const [secondsLeft, setSecondsLeft] = useState<number>(() => {
    const savedEnd = localStorage.getItem(`${timerKey}_end`);
    if (savedEnd) {
      const remaining = Math.max(0, Math.floor((parseInt(savedEnd, 10) - Date.now()) / 1000));
      return remaining;
    }
    const saved = localStorage.getItem(`${timerKey}_left`);
    return saved ? parseInt(saved, 10) : 24 * 3600;
  });

  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(() => {
    return localStorage.getItem(`${timerKey}_running`) === 'true';
  });

  // Pitch practice timer (2 minutes = 120s)
  const [pitchTimerLeft, setPitchTimerLeft] = useState(120);
  const [isPitchTimerRunning, setIsPitchTimerRunning] = useState(false);

  // Checklist state (persisted)
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>(() => {
    const saved = localStorage.getItem(checklistKey);
    return saved ? JSON.parse(saved) : {};
  });

  // UI helpers
  const [copiedSection, setCopiedSection] = useState<string | null>(null);
  const [showDevpostModal, setShowDevpostModal] = useState(false);

  // ─── Data Loading ──────────────────────────────────────────────────────────

  useEffect(() => {
    // 1. Try React Router state
    if (location.state?.analysisData) {
      const raw = location.state.analysisData;
      const resolved = raw?.data?.realityCheck
        ? raw.data
        : (raw?.realityCheck ? raw : raw?.analysis || raw);
      setData(resolved);

      const input = location.state.inputData || raw?.input || null;
      if (input) {
        setInputData(input);
        if (input.duration && !localStorage.getItem(`${timerKey}_end`)) {
          const hours = parseInt(input.duration, 10) || 24;
          const secs = hours * 3600;
          setTotalSeconds(secs);
          setSecondsLeft(secs);
          localStorage.setItem(`${timerKey}_total`, secs.toString());
        }
      }
      setLoading(false);
      return;
    }

    // 2. Fallback: Fetch from backend
    if (!analysisId) {
      setError('Missing analysis ID.');
      setLoading(false);
      return;
    }

    const loadData = async () => {
      try {
        setLoading(true);
        const res = await apiService.getAnalysis(analysisId);
        const full = res?.data ?? res ?? null;
        let analysis = full?.analysis ?? full?.data ?? full ?? null;

        if (!analysis || (!analysis.goldenDemo && !analysis.realityCheck)) {
          setError('Could not find hackathon analysis data.');
          return;
        }

        if (full?.toolkit && !analysis.toolkit) {
          analysis = { ...analysis, toolkit: full.toolkit };
        }
        if (full?.teamNotes && !analysis.teamNotes) {
          analysis = { ...analysis, teamNotes: full.teamNotes };
        }

        setData(analysis);
        setInputData(full?.input || null);

        // If duration is provided in input, calibrate timer if not set
        if (full?.input?.duration && !localStorage.getItem(`${timerKey}_end`)) {
          const hours = parseInt(full.input.duration, 10) || 24;
          const secs = hours * 3600;
          setTotalSeconds(secs);
          setSecondsLeft(secs);
          localStorage.setItem(`${timerKey}_total`, secs.toString());
        }
      } catch (err: any) {
        console.error('Failed to load War Room:', err);
        setError(err.message || 'Failed to load hackathon data.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [analysisId, location.state, timerKey]);

  // ─── Hackathon Countdown Timer Effect ───────────────────────────────────────

  useEffect(() => {
    if (!isTimerRunning) return;

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsTimerRunning(false);
          localStorage.setItem(`${timerKey}_running`, 'false');
          return 0;
        }
        const next = prev - 1;
        localStorage.setItem(`${timerKey}_left`, next.toString());
        return next;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isTimerRunning, timerKey]);

  const toggleTimer = () => {
    if (!isTimerRunning) {
      // Start
      const endTime = Date.now() + secondsLeft * 1000;
      localStorage.setItem(`${timerKey}_end`, endTime.toString());
      localStorage.setItem(`${timerKey}_running`, 'true');
      setIsTimerRunning(true);
    } else {
      // Pause
      localStorage.removeItem(`${timerKey}_end`);
      localStorage.setItem(`${timerKey}_left`, secondsLeft.toString());
      localStorage.setItem(`${timerKey}_running`, 'false');
      setIsTimerRunning(false);
    }
  };

  const resetTimer = (hours?: number) => {
    const h = hours || (inputData?.duration ? parseInt(inputData.duration, 10) : 24);
    const secs = h * 3600;
    setTotalSeconds(secs);
    setSecondsLeft(secs);
    setIsTimerRunning(false);
    localStorage.removeItem(`${timerKey}_end`);
    localStorage.setItem(`${timerKey}_total`, secs.toString());
    localStorage.setItem(`${timerKey}_left`, secs.toString());
    localStorage.setItem(`${timerKey}_running`, 'false');
  };

  // ─── Pitch Practice Timer Effect ───────────────────────────────────────────

  useEffect(() => {
    if (!isPitchTimerRunning) return;

    const interval = setInterval(() => {
      setPitchTimerLeft((prev) => {
        if (prev <= 1) {
          setIsPitchTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isPitchTimerRunning]);

  const togglePitchTimer = () => {
    setIsPitchTimerRunning((prev) => !prev);
  };

  const resetPitchTimer = () => {
    setIsPitchTimerRunning(false);
    setPitchTimerLeft(120);
  };

  // ─── Checklist Persistence ─────────────────────────────────────────────────

  const toggleChecklistItem = (index: number) => {
    setCheckedItems((prev) => {
      const next = { ...prev, [index]: !prev[index] };
      localStorage.setItem(checklistKey, JSON.stringify(next));
      return next;
    });
  };

  // ─── Formatters ────────────────────────────────────────────────────────────

  const formatTime = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const formatPitchTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const percentRemaining = useMemo(() => {
    if (totalSeconds <= 0) return 0;
    return Math.max(0, Math.min(100, (secondsLeft / totalSeconds) * 100));
  }, [secondsLeft, totalSeconds]);

  const currentPhase = useMemo(() => {
    return getPhaseInfo(percentRemaining);
  }, [percentRemaining]);

  const checklistStats = useMemo(() => {
    if (!data?.buildChecklist) return { done: 0, total: 0 };
    const total = data.buildChecklist.length;
    const done = Object.values(checkedItems).filter(Boolean).length;
    return { done, total };
  }, [data?.buildChecklist, checkedItems]);

  const copyToClipboard = (text: string, sectionName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(sectionName);
    setTimeout(() => setCopiedSection(null), 2000);
  };

  // ─── Loading / Error states ────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070b14] text-white flex flex-col items-center justify-center p-6">
        <div className="relative mb-6">
          <div className="w-16 h-16 rounded-full border-4 border-blue-500/20 border-t-blue-500 animate-spin" />
          <Flame className="w-6 h-6 text-amber-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse" />
        </div>
        <h2 className="text-xl font-semibold mb-2">Preparing your Hackathon War Room...</h2>
        <p className="text-gray-400 text-sm max-w-md text-center">
          Loading battle plan, demo script, and curated toolkit for your idea.
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#070b14] text-white flex flex-col items-center justify-center p-6">
        <AlertTriangle className="w-12 h-12 text-rose-400 mb-4" />
        <h2 className="text-xl font-semibold mb-2">Could Not Load War Room</h2>
        <p className="text-gray-400 text-sm mb-6 max-w-md text-center">{error || 'Data missing'}</p>
        <button
          onClick={() => navigate('/hackathon')}
          className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium text-sm transition-all"
        >
          Back to Hackathon Form
        </button>
      </div>
    );
  }

  // ─── Render View ───────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-[#070b14] text-gray-100 flex flex-col selection:bg-blue-500/30">
      {/* ─── Top Navbar ─── */}
      <header className="sticky top-0 z-40 bg-[#070b14]/90 backdrop-blur-md border-b border-gray-800/80 px-4 sm:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            to="/hackathon"
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800/60 transition-colors"
            title="Back to input"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-amber-400 text-lg">⚡</span>
            <h1 className="font-bold text-base sm:text-lg text-white tracking-tight">
              {inputData?.ideaTitle || 'Hackathon War Room'}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowDevpostModal(true)}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-purple-500/40 bg-purple-500/10 text-purple-300 hover:bg-purple-500/20 text-xs font-medium transition-all"
          >
            <FileText className="w-3.5 h-3.5" />
            Devpost Draft
          </button>
          <button
            onClick={() => copyToClipboard(window.location.href, 'share')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-700 bg-gray-900/60 hover:border-gray-600 text-gray-300 text-xs font-medium transition-all"
          >
            {copiedSection === 'share' ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">Copied!</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" />
                <span>Share</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* ─── Persistent War Room Mission Control Bar ─── */}
      <section className="bg-gradient-to-r from-gray-950 via-gray-900 to-gray-950 border-b border-gray-800 px-4 sm:px-8 py-5">
        <div className="max-w-6xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          {/* Left: Timer & Phase indicator */}
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <div className="flex items-center gap-3 bg-gray-900/90 border border-gray-800 rounded-2xl px-4 py-2.5 shadow-inner">
              <Clock className="w-5 h-5 text-blue-400 animate-pulse" />
              <div>
                <div className="text-[10px] tracking-wider uppercase font-semibold text-gray-400">
                  Time Remaining
                </div>
                <div className="text-2xl font-mono font-bold tracking-tight text-white">
                  {formatTime(secondsLeft)}
                </div>
              </div>

              {/* Timer Controls */}
              <div className="flex items-center gap-1 ml-2 border-l border-gray-800 pl-2">
                <button
                  onClick={toggleTimer}
                  className="p-1.5 rounded-lg hover:bg-gray-800 text-gray-400 hover:text-white transition-colors"
                  title={isTimerRunning ? 'Pause Timer' : 'Start Timer'}
                >
                  {isTimerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 text-emerald-400" />}
                </button>
                <button
                  onClick={() => resetTimer()}
                  className="p-1.5 rounded-lg hover:bg-gray-800 text-gray-400 hover:text-white transition-colors"
                  title="Reset Timer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Current Phase Badge */}
            <div className={`px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 ${currentPhase.badgeColor}`}>
              <span>{currentPhase.icon}</span>
              <span>{currentPhase.name} PHASE</span>
            </div>

            {/* Checklist Progress */}
            <div className="text-xs text-gray-400 flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-emerald-400" />
              <span>
                <strong className="text-white">{checklistStats.done}</strong> / {checklistStats.total} tasks
              </span>
            </div>
          </div>

          {/* Right: Smart Proactive Mentor Message */}
          <div className="bg-blue-950/20 border border-blue-500/20 rounded-xl px-4 py-3 max-w-xl">
            <div className="text-xs font-semibold text-blue-300 flex items-center gap-1.5 mb-1">
              <Sparkles className="w-3.5 h-3.5 text-blue-400" />
              <span>{currentPhase.message}</span>
            </div>
            <p className="text-xs text-gray-400 leading-relaxed">
              {currentPhase.submessage}
            </p>
          </div>
        </div>

        {/* Global Progress Bar */}
        <div className="max-w-6xl mx-auto mt-4">
          <div className="w-full h-1.5 bg-gray-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 via-emerald-400 to-purple-500 transition-all duration-1000"
              style={{ width: `${percentRemaining}%` }}
            />
          </div>
        </div>
      </section>

      {/* ─── Tab Navigation ─── */}
      <nav className="sticky top-[61px] z-30 bg-[#070b14]/95 backdrop-blur-sm border-b border-gray-800/80 px-4 sm:px-8">
        <div className="max-w-6xl mx-auto flex items-center gap-2 overflow-x-auto py-2.5 no-scrollbar">
          {[
            { id: 'reality', label: 'Reality Check', icon: Zap },
            { id: 'demo', label: 'Golden Demo', icon: Target },
            { id: 'toolkit', label: 'Toolkit', icon: Wrench },
            { id: 'pitch', label: 'Pitch Script', icon: Mic },
            { id: 'qa', label: 'Judge Q&A', icon: HelpCircle },
            { id: 'checklist', label: 'Build Checklist', icon: CheckSquare }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
                    : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800/60'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-gray-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ─── Tab Content Body ─── */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8">
        <AnimatePresence mode="wait">
          {/* TAB 1: REALITY CHECK */}
          {activeTab === 'reality' && (
            <motion.div
              key="reality"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <div className="border-l-4 border-amber-400 pl-4 py-1">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Zap className="w-5 h-5 text-amber-400" />
                  The Honest Reality Check
                </h2>
                <p className="text-xs text-gray-400">
                  No sugar-coating. What makes this idea hard to win with, and the exact twist you need to stand out.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {/* What Makes This Hard */}
                <div className="bg-gray-900/60 border border-gray-800 rounded-2xl p-5 flex flex-col justify-between hover:border-gray-700 transition-colors">
                  <div>
                    <div className="w-8 h-8 rounded-lg bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 mb-3">
                      <ShieldAlert className="w-4 h-4" />
                    </div>
                    <h3 className="text-sm font-semibold text-white mb-2">What Makes This Hard</h3>
                    <p className="text-xs text-gray-300 leading-relaxed">
                      {data.realityCheck?.whatMakesThisHard}
                    </p>
                  </div>
                </div>

                {/* Why Judges Might Pass */}
                <div className="bg-gray-900/60 border border-gray-800 rounded-2xl p-5 flex flex-col justify-between hover:border-gray-700 transition-colors">
                  <div>
                    <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-3">
                      <AlertTriangle className="w-4 h-4" />
                    </div>
                    <h3 className="text-sm font-semibold text-white mb-2">Why Judges Might Pass</h3>
                    <p className="text-xs text-gray-300 leading-relaxed">
                      {data.realityCheck?.whyJudgesMightPass}
                    </p>
                  </div>
                </div>

                {/* Your Winning Twist */}
                <div className="bg-gradient-to-br from-emerald-950/40 to-gray-900/80 border border-emerald-500/30 rounded-2xl p-5 flex flex-col justify-between hover:border-emerald-500/50 transition-colors">
                  <div>
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-3">
                      <Lightbulb className="w-4 h-4" />
                    </div>
                    <h3 className="text-sm font-semibold text-emerald-300 mb-2">Your Winning Twist</h3>
                    <p className="text-xs text-gray-200 leading-relaxed font-medium">
                      {data.realityCheck?.winningTwist}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-emerald-900/50 text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
                    <span>💡 Base your entire demo on this single twist</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* TAB 2: GOLDEN DEMO */}
          {activeTab === 'demo' && (
            <motion.div
              key="demo"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <div className="border-l-4 border-emerald-400 pl-4 py-1">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Target className="w-5 h-5 text-emerald-400" />
                  The Golden Demo Strategy
                </h2>
                <p className="text-xs text-gray-400">
                  Judges give you 2-3 minutes. This is the exact screen to build, flow to click, and features to brutally cut.
                </p>
              </div>

              {/* The One Feature Hero Card */}
              <div className="bg-gradient-to-br from-blue-950/40 via-gray-900/90 to-gray-900/90 border border-blue-500/30 rounded-2xl p-6 shadow-xl">
                <div className="text-[11px] font-semibold text-blue-400 uppercase tracking-wider mb-1">
                  🎯 The Single Feature That Wins
                </div>
                <h3 className="text-base sm:text-lg font-bold text-white mb-2">
                  {data.goldenDemo?.theOneFeature}
                </h3>
                <p className="text-xs text-gray-300 leading-relaxed max-w-3xl">
                  {data.goldenDemo?.whyThisWins}
                </p>
              </div>

              {/* Demo Flow Steps */}
              <div className="bg-gray-900/60 border border-gray-800 rounded-2xl p-6">
                <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                  <Flame className="w-4 h-4 text-amber-400" />
                  Your 60-Second Demo Click Flow
                </h3>
                <div className="space-y-3">
                  {data.goldenDemo?.demoFlow?.map((step, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3 bg-gray-950/60 border border-gray-800/80 rounded-xl p-3.5 hover:border-gray-700 transition-colors"
                    >
                      <div className="w-6 h-6 rounded-full bg-blue-600/20 text-blue-400 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </div>
                      <div className="text-xs text-gray-200 leading-relaxed font-mono">
                        {step}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Scope Cutter: Skip vs Mock */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Skip These */}
                <div className="bg-gray-900/60 border border-rose-900/30 rounded-2xl p-5">
                  <h3 className="text-sm font-semibold text-rose-300 mb-3 flex items-center gap-2">
                    <span className="text-rose-400">❌</span>
                    Do NOT Build These (Scope Creep)
                  </h3>
                  <ul className="space-y-2">
                    {data.goldenDemo?.skipThese?.map((item, idx) => (
                      <li key={idx} className="text-xs text-gray-400 flex items-start gap-2">
                        <span className="text-rose-500 font-bold shrink-0">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Mock These */}
                <div className="bg-gray-900/60 border border-amber-900/30 rounded-2xl p-5">
                  <h3 className="text-sm font-semibold text-amber-300 mb-3 flex items-center gap-2">
                    <Wrench className="w-4 h-4 text-amber-400" />
                    Fake / Hardcode These
                  </h3>
                  <ul className="space-y-2">
                    {data.goldenDemo?.mockThese?.map((item, idx) => (
                      <li key={idx} className="text-xs text-gray-400 flex items-start gap-2">
                        <span className="text-amber-500 font-bold shrink-0">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </motion.div>
          )}

          {/* TAB 3: TOOLKIT */}
          {activeTab === 'toolkit' && (
            <motion.div
              key="toolkit"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <div className="border-l-4 border-blue-400 pl-4 py-1">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Wrench className="w-5 h-5 text-blue-400" />
                  Curated Hackathon Toolkit
                </h2>
                <p className="text-xs text-gray-400">
                  Human-verified tools selected for your specific project. Real documentation, setup times, and free tier limits.
                </p>
              </div>

              {/* Team Skills Advice Banners */}
              {data.teamNotes && data.teamNotes.length > 0 && (
                <div className="space-y-2">
                  {data.teamNotes.map((note, idx) => (
                    <div
                      key={idx}
                      className="bg-blue-950/30 border border-blue-500/30 rounded-xl px-4 py-3 text-xs text-blue-200 flex items-start gap-2.5"
                    >
                      <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                      <span>{note}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Categorized Tools */}
              <div className="space-y-6">
                {data.toolkit?.map((categoryGroup, idx) => (
                  <div key={idx} className="bg-gray-900/60 border border-gray-800 rounded-2xl p-5">
                    <div className="mb-4">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-white">
                          {categoryGroup.label}
                        </h3>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-800 text-gray-400 font-mono">
                          {categoryGroup.category}
                        </span>
                      </div>
                      {categoryGroup.reason && (
                        <p className="text-xs text-blue-300/80 mt-1">
                          Why: {categoryGroup.reason}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {categoryGroup.tools?.map((tool, tIdx) => (
                        <div
                          key={tIdx}
                          className="bg-gray-950/70 border border-gray-800/90 rounded-xl p-4 flex flex-col justify-between hover:border-blue-500/40 transition-colors"
                        >
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <h4 className="text-sm font-semibold text-white flex items-center gap-1.5">
                                {tool.name}
                              </h4>
                              <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 font-medium">
                                ⏱️ {tool.setupTime}
                              </span>
                            </div>

                            <p className="text-xs text-gray-300 leading-relaxed mb-3">
                              {tool.oneLiner}
                            </p>

                            <div className="text-[11px] text-gray-400 bg-gray-900/80 rounded-lg p-2.5 mb-3 border border-gray-800/60">
                              <strong className="text-gray-300">Free tier:</strong> {tool.freeTier}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 pt-2 border-t border-gray-800/60">
                            {tool.quickstartUrl && (
                              <a
                                href={tool.quickstartUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[11px] text-blue-400 hover:text-blue-300 font-medium flex items-center gap-1"
                              >
                                Quickstart <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                            {tool.docsUrl && (
                              <a
                                href={tool.docsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[11px] text-gray-400 hover:text-gray-300 font-medium flex items-center gap-1 ml-auto"
                              >
                                Docs <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* TAB 4: PITCH SCRIPT */}
          {activeTab === 'pitch' && (
            <motion.div
              key="pitch"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <div className="border-l-4 border-purple-400 pl-4 py-1 flex items-start justify-between">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <Mic className="w-5 h-5 text-purple-400" />
                    The 2-Minute Stage Pitch
                  </h2>
                  <p className="text-xs text-gray-400">
                    Word-for-word rehearsable script formatted for standard hackathon judging timing.
                  </p>
                </div>

                {/* Pitch Rehearsal Stopwatch */}
                <div className="flex items-center gap-3 bg-purple-950/30 border border-purple-500/30 rounded-xl px-3.5 py-2">
                  <div className="text-right">
                    <div className="text-[9px] uppercase tracking-wider text-purple-300 font-semibold">
                      Practice Timer
                    </div>
                    <div className="font-mono text-base font-bold text-white">
                      {formatPitchTime(pitchTimerLeft)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={togglePitchTimer}
                      className="p-1 rounded-lg bg-purple-600 hover:bg-purple-500 text-white"
                      title={isPitchTimerRunning ? 'Pause' : 'Start'}
                    >
                      {isPitchTimerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      onClick={resetPitchTimer}
                      className="p-1 rounded-lg hover:bg-purple-900/60 text-purple-300"
                      title="Reset"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Pitch Script Sections */}
              <div className="space-y-4">
                {[
                  { title: 'The Hook', badge: data.pitchScript?.hook?.duration || '0:00–0:15', text: data.pitchScript?.hook?.script, color: 'text-amber-400 border-amber-500/30 bg-amber-500/10' },
                  { title: 'The Live Demo', badge: data.pitchScript?.demo?.duration || '0:15–1:15', text: data.pitchScript?.demo?.script, color: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10' },
                  { title: 'The Tech Architecture', badge: data.pitchScript?.tech?.duration || '1:15–1:45', text: data.pitchScript?.tech?.script, color: 'text-blue-400 border-blue-500/30 bg-blue-500/10' },
                  { title: 'The Close', badge: data.pitchScript?.close?.duration || '1:45–2:00', text: data.pitchScript?.close?.script, color: 'text-purple-400 border-purple-500/30 bg-purple-500/10' }
                ].map((section, idx) => (
                  <div key={idx} className="bg-gray-900/60 border border-gray-800 rounded-2xl p-5 relative group">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white uppercase tracking-wider">
                          {section.title}
                        </span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full border font-mono font-medium ${section.color}`}>
                          ⏱️ {section.badge}
                        </span>
                      </div>
                      <button
                        onClick={() => copyToClipboard(section.text || '', `pitch_${idx}`)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-lg hover:bg-gray-800 text-gray-400 hover:text-white"
                        title="Copy section"
                      >
                        {copiedSection === `pitch_${idx}` ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    <p className="text-xs sm:text-sm text-gray-200 leading-relaxed font-sans">
                      "{section.text}"
                    </p>
                  </div>
                ))}
              </div>

              {/* Full Script Copy Button */}
              <div className="flex justify-end">
                <button
                  onClick={() => {
                    const full = `[${data.pitchScript?.hook?.duration}] ${data.pitchScript?.hook?.script}\n\n[${data.pitchScript?.demo?.duration}] ${data.pitchScript?.demo?.script}\n\n[${data.pitchScript?.tech?.duration}] ${data.pitchScript?.tech?.script}\n\n[${data.pitchScript?.close?.duration}] ${data.pitchScript?.close?.script}`;
                    copyToClipboard(full, 'full_pitch');
                  }}
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-medium text-xs flex items-center gap-2 shadow-lg shadow-purple-600/20 transition-all"
                >
                  {copiedSection === 'full_pitch' ? (
                    <>
                      <Check className="w-4 h-4 text-white" />
                      <span>Copied Full Script!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy Full Pitch Script</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          )}

          {/* TAB 5: JUDGE Q&A */}
          {activeTab === 'qa' && (
            <motion.div
              key="qa"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <div className="border-l-4 border-rose-400 pl-4 py-1">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <HelpCircle className="w-5 h-5 text-rose-400" />
                  Judge Trap Questions & Direct Answers
                </h2>
                <p className="text-xs text-gray-400">
                  Judges will ask these. Rehearse these crisp 2-sentence answers so your team looks confident and prepared.
                </p>
              </div>

              <div className="space-y-4">
                {data.judgeQuestions?.map((qa, idx) => (
                  <div
                    key={idx}
                    className="bg-gray-900/60 border border-gray-800 rounded-2xl p-5 hover:border-gray-700 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <div className="flex items-start gap-2.5">
                        <span className="w-5 h-5 rounded-md bg-rose-500/10 text-rose-400 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                          Q{idx + 1}
                        </span>
                        <h3 className="text-xs sm:text-sm font-semibold text-white leading-snug">
                          "{qa.question}"
                        </h3>
                      </div>
                      <button
                        onClick={() => copyToClipboard(`Q: ${qa.question}\nA: ${qa.answer}`, `qa_${idx}`)}
                        className="text-gray-400 hover:text-white p-1"
                        title="Copy Q&A"
                      >
                        {copiedSection === `qa_${idx}` ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>

                    <div className="ml-7 bg-gray-950/70 border border-emerald-500/20 rounded-xl p-3.5">
                      <div className="text-[10px] font-semibold text-emerald-400 uppercase tracking-wider mb-1">
                        Recommended 2-Sentence Answer
                      </div>
                      <p className="text-xs text-gray-200 leading-relaxed font-sans">
                        "{qa.answer}"
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* TAB 6: BUILD CHECKLIST */}
          {activeTab === 'checklist' && (
            <motion.div
              key="checklist"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <div className="border-l-4 border-cyan-400 pl-4 py-1 flex items-start justify-between">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <CheckSquare className="w-5 h-5 text-cyan-400" />
                    Phase-Based Build Checklist
                  </h2>
                  <p className="text-xs text-gray-400">
                    Track your progress in hackathon hours. Check items off as your team completes them.
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-xs font-mono font-bold text-cyan-300">
                    {checklistStats.done} of {checklistStats.total} Done
                  </div>
                </div>
              </div>

              {/* Tasks List */}
              <div className="space-y-2.5">
                {data.buildChecklist?.map((item, idx) => {
                  const isChecked = !!checkedItems[idx];
                  const phaseColors: Record<string, string> = {
                    setup: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
                    build: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
                    polish: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
                    pitch: 'bg-purple-500/10 text-purple-400 border-purple-500/30'
                  };

                  return (
                    <div
                      key={idx}
                      onClick={() => toggleChecklistItem(idx)}
                      className={`flex items-center justify-between p-3.5 rounded-xl border cursor-pointer select-none transition-all ${
                        isChecked
                          ? 'bg-gray-950/40 border-gray-800/40 opacity-50 line-through'
                          : 'bg-gray-900/60 border-gray-800 hover:border-gray-700'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                            isChecked
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'border-gray-700 bg-gray-950'
                          }`}
                        >
                          {isChecked && <Check className="w-3.5 h-3.5" />}
                        </div>
                        <span className={`text-xs sm:text-sm font-medium ${isChecked ? 'text-gray-500' : 'text-gray-200'}`}>
                          {item.task}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full border uppercase tracking-wider font-semibold ${phaseColors[item.phase] || 'bg-gray-800 text-gray-400'}`}>
                          {item.phase}
                        </span>
                        <span className="text-[11px] text-gray-400 font-mono">
                          ⏱️ {item.timeEstimate}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* The Pinned 30-Minute Rule */}
              <div className="bg-gradient-to-r from-amber-950/40 via-gray-900 to-amber-950/40 border border-amber-500/30 rounded-2xl p-5 mt-6">
                <div className="flex items-start gap-3">
                  <Flame className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-amber-300 mb-1">
                      🔑 The Golden 30-Minute Rule
                    </h3>
                    <p className="text-xs text-gray-300 leading-relaxed">
                      If your team has been stuck debugging the same issue for more than <strong>30 minutes</strong> — hardcode it, mock the endpoint, or skip it completely. Do not let one stubborn bug consume 4 hours of your hackathon. You can always fix it after judging if you advance.
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* ─── Devpost Draft Modal ─── */}
      <AnimatePresence>
        {showDevpostModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-gray-900 border border-gray-800 rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden"
            >
              <div className="p-5 border-b border-gray-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-purple-400" />
                  <h3 className="font-bold text-white text-base">Devpost Submission Draft</h3>
                </div>
                <button
                  onClick={() => setShowDevpostModal(false)}
                  className="text-gray-400 hover:text-white text-sm"
                >
                  ✕
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-4 text-xs text-gray-300 font-mono">
                <div>
                  <h4 className="text-purple-300 font-bold mb-1">## Inspiration</h4>
                  <p className="bg-gray-950 p-3 rounded-lg border border-gray-800 text-gray-300 leading-relaxed font-sans">
                    {data.devpostDraft?.inspiration || data.realityCheck?.winningTwist}
                  </p>
                </div>

                <div>
                  <h4 className="text-purple-300 font-bold mb-1">## What it does</h4>
                  <p className="bg-gray-950 p-3 rounded-lg border border-gray-800 text-gray-300 leading-relaxed font-sans">
                    {data.devpostDraft?.whatItDoes || data.goldenDemo?.theOneFeature}
                  </p>
                </div>

                <div>
                  <h4 className="text-purple-300 font-bold mb-1">## How we built it</h4>
                  <p className="bg-gray-950 p-3 rounded-lg border border-gray-800 text-gray-300 leading-relaxed font-sans">
                    {data.devpostDraft?.howWeBuiltIt || 'Built using ' + (data.toolkit?.map(t => t.tools?.[0]?.name).filter(Boolean).join(', ') || 'modern web technologies')}
                  </p>
                </div>

                <div>
                  <h4 className="text-purple-300 font-bold mb-1">## Challenges we ran into</h4>
                  <p className="bg-gray-950 p-3 rounded-lg border border-gray-800 text-gray-400 italic font-sans">
                    [Fill in 2 sentences about the hardest technical hurdle your team solved during the hackathon]
                  </p>
                </div>

                <div>
                  <h4 className="text-purple-300 font-bold mb-1">## Accomplishments that we're proud of</h4>
                  <p className="bg-gray-950 p-3 rounded-lg border border-gray-800 text-gray-400 italic font-sans">
                    [Fill in: Getting the live demo working end-to-end within the time limit]
                  </p>
                </div>

                <div>
                  <h4 className="text-purple-300 font-bold mb-1">## What's next for {inputData?.ideaTitle || 'the project'}</h4>
                  <p className="bg-gray-950 p-3 rounded-lg border border-gray-800 text-gray-300 leading-relaxed font-sans">
                    {data.devpostDraft?.whatsNext || data.realityCheck?.winningTwist}
                  </p>
                </div>
              </div>

              <div className="p-4 border-t border-gray-800 bg-gray-950/60 flex items-center justify-between">
                <span className="text-xs text-gray-400">
                  Pre-filled based on your idea & toolkit
                </span>
                <button
                  onClick={() => {
                    const devpostText = `## Inspiration\n${data.devpostDraft?.inspiration || data.realityCheck?.winningTwist}\n\n## What it does\n${data.devpostDraft?.whatItDoes || data.goldenDemo?.theOneFeature}\n\n## How we built it\n${data.devpostDraft?.howWeBuiltIt || 'Built with ' + (data.toolkit?.map(t => t.tools?.[0]?.name).filter(Boolean).join(', ') || 'modern web tools')}\n\n## Challenges we ran into\n[Add your team's biggest challenge]\n\n## Accomplishments that we're proud of\n[Add what you are most proud of]\n\n## What's next\n${data.devpostDraft?.whatsNext || data.realityCheck?.winningTwist}`;
                    copyToClipboard(devpostText, 'devpost_copy');
                  }}
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-medium text-xs flex items-center gap-1.5 transition-all"
                >
                  {copiedSection === 'devpost_copy' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-white" />
                      <span>Copied to Clipboard!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Full Devpost Draft</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default HackathonWarRoom;
