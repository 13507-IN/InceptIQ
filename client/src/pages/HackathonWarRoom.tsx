import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useLocation, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock, Zap, Target, Wrench, Mic, HelpCircle, CheckSquare,
  Copy, Check, ExternalLink, Play, Pause, RotateCcw, Sparkles,
  AlertTriangle, ShieldAlert, Lightbulb, FileText,
  Share2, ArrowLeft, Flame, Info
} from 'lucide-react';
import { HackathonAnalysisResult } from '../types';
import { apiService } from '../services/api';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Card, CardContent, CardTitle } from '../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../components/ui/tabs';

// ─── Phase Configuration ──────────────────────────────────────────────────────

interface PhaseInfo {
  name: string;
  badgeVariant: 'blue' | 'sage' | 'amber' | 'purple' | 'destructive';
  icon: string;
  message: string;
  submessage: string;
}

const getPhaseInfo = (percentRemaining: number): PhaseInfo => {
  if (percentRemaining > 75) {
    return {
      name: 'SETUP',
      badgeVariant: 'blue',
      icon: '🔧',
      message: 'Set up your project and connect your tools.',
      submessage: "Don't write business logic yet. Get boilerplate running, database connected, and environment variables set."
    };
  }
  if (percentRemaining > 35) {
    return {
      name: 'BUILD',
      badgeVariant: 'sage',
      icon: '🏗️',
      message: 'Focus ONLY on the Golden Demo feature.',
      submessage: 'Skip everything else. If a feature isn’t in your 2-minute demo flow, do NOT build it.'
    };
  }
  if (percentRemaining > 15) {
    return {
      name: 'POLISH',
      badgeVariant: 'amber',
      icon: '✨',
      message: 'STOP adding new features! Freeze your code.',
      submessage: 'Fix the one bug that would ruin the demo. Add sample seed data. Make the UI look clean.'
    };
  }
  if (percentRemaining > 5) {
    return {
      name: 'PITCH PREP',
      badgeVariant: 'purple',
      icon: '🎤',
      message: 'Your code is frozen. Rehearse the pitch 3 times.',
      submessage: 'Use the 2-minute practice timer. Test the live demo end-to-end once on the actual presentation machine.'
    };
  }
  return {
    name: 'FINAL CHECK',
    badgeVariant: 'destructive',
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
  const [activeTab, setActiveTab] = useState<string>('reality');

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
      const endTime = Date.now() + secondsLeft * 1000;
      localStorage.setItem(`${timerKey}_end`, endTime.toString());
      localStorage.setItem(`${timerKey}_running`, 'true');
      setIsTimerRunning(true);
    } else {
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
          <div className="w-16 h-16 rounded-full border-4 border-sage-500/20 border-t-sage-500 animate-spin" />
          <Flame className="w-6 h-6 text-amber-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse" />
        </div>
        <h2 className="text-xl font-bold tracking-tight mb-2">Preparing your Hackathon War Room...</h2>
        <p className="text-sand-400 text-sm max-w-md text-center leading-relaxed">
          Calibrating golden demo flow, matching curated toolkits, and drafting your 2-minute pitch script.
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#070b14] text-white flex flex-col items-center justify-center p-6">
        <AlertTriangle className="w-12 h-12 text-rose-400 mb-4" />
        <h2 className="text-xl font-bold mb-2">Could Not Load War Room</h2>
        <p className="text-sand-400 text-sm mb-6 max-w-md text-center">{error || 'Data missing'}</p>
        <Button
          onClick={() => navigate('/hackathon')}
          variant="default"
        >
          Back to Hackathon Form
        </Button>
      </div>
    );
  }

  // ─── Render View ───────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-[#070b14] text-sand-100 flex flex-col selection:bg-sage-500/30">
      {/* ─── Top Navbar ─── */}
      <header className="sticky top-0 z-40 bg-[#070b14]/90 backdrop-blur-xl border-b border-white/10 px-4 sm:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            to="/hackathon"
            className="p-2 rounded-xl text-sand-400 hover:text-white hover:bg-white/5 transition-colors border border-transparent hover:border-white/10"
            title="Back to input"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-2.5">
            <span className="text-amber-400 text-lg">⚡</span>
            <div>
              <h1 className="font-bold text-base sm:text-lg text-white tracking-tight leading-tight">
                {inputData?.ideaTitle || 'Hackathon War Room'}
              </h1>
              <p className="text-[11px] text-sand-400 hidden sm:block">
                Live Mission Control & Judging Defense
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setShowDevpostModal(true)}
            className="hidden sm:inline-flex"
          >
            <FileText className="w-3.5 h-3.5 text-purple-400" />
            <span>Devpost Draft</span>
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() => copyToClipboard(window.location.href, 'share')}
          >
            {copiedSection === 'share' ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400 font-semibold">Copied!</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5 text-sand-300" />
                <span>Share Link</span>
              </>
            )}
          </Button>
        </div>
      </header>

      {/* ─── Persistent War Room Mission Control Bar ─── */}
      <section className="bg-gradient-to-b from-[#0a1228] to-[#070b14] border-b border-white/10 px-4 sm:px-8 py-6">
        <div className="max-w-6xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Left: Timer & Phase indicator */}
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <div className="flex items-center gap-3.5 bg-[#0e1733]/90 border border-white/10 rounded-2xl px-5 py-3 shadow-xl backdrop-blur-md">
              <Clock className="w-5 h-5 text-sage-400 animate-pulse" />
              <div>
                <div className="text-[10px] tracking-wider uppercase font-bold text-sand-400">
                  Time Remaining
                </div>
                <div className="text-2xl sm:text-3xl font-mono font-bold tracking-tight text-white">
                  {formatTime(secondsLeft)}
                </div>
              </div>

              {/* Timer Controls */}
              <div className="flex items-center gap-1.5 ml-3 border-l border-white/10 pl-3">
                <button
                  onClick={toggleTimer}
                  className="p-2 rounded-xl hover:bg-white/10 text-sand-300 hover:text-white transition-colors"
                  title={isTimerRunning ? 'Pause Timer' : 'Start Timer'}
                >
                  {isTimerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 text-emerald-400" />}
                </button>
                <button
                  onClick={() => resetTimer()}
                  className="p-2 rounded-xl hover:bg-white/10 text-sand-300 hover:text-white transition-colors"
                  title="Reset Timer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Current Phase Badge */}
            <Badge variant={currentPhase.badgeVariant} className="px-3.5 py-2 text-xs font-bold gap-2">
              <span>{currentPhase.icon}</span>
              <span>{currentPhase.name} PHASE</span>
            </Badge>

            {/* Checklist Progress */}
            <div className="text-xs text-sand-400 flex items-center gap-2 bg-[#0e1733]/60 px-3.5 py-2 rounded-xl border border-white/5">
              <CheckSquare className="w-4 h-4 text-emerald-400" />
              <span>
                <strong className="text-white">{checklistStats.done}</strong> / {checklistStats.total} done
              </span>
            </div>
          </div>

          {/* Right: Smart Proactive Mentor Message */}
          <div className="bg-[#0e1938]/80 border border-sage-500/20 rounded-2xl px-5 py-3.5 max-w-xl shadow-lg backdrop-blur-md">
            <div className="text-xs font-bold text-sage-300 flex items-center gap-2 mb-1">
              <Sparkles className="w-3.5 h-3.5 text-sage-400" />
              <span>{currentPhase.message}</span>
            </div>
            <p className="text-xs text-sand-300/80 leading-relaxed">
              {currentPhase.submessage}
            </p>
          </div>
        </div>

        {/* Global Progress Bar */}
        <div className="max-w-6xl mx-auto mt-5">
          <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden border border-white/5">
            <div
              className="h-full bg-gradient-to-r from-sage-400 via-amber-400 to-purple-500 transition-all duration-1000 rounded-full"
              style={{ width: `${percentRemaining}%` }}
            />
          </div>
        </div>
      </section>

      {/* ─── Main Content Tabs ─── */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <div className="sticky top-[68px] z-30 bg-[#070b14]/95 backdrop-blur-md py-2 border-b border-white/5 mb-6">
            <TabsList className="w-full justify-start">
              <TabsTrigger value="reality" icon={<Zap className="w-3.5 h-3.5" />}>
                Reality Check
              </TabsTrigger>
              <TabsTrigger value="demo" icon={<Target className="w-3.5 h-3.5" />}>
                Golden Demo
              </TabsTrigger>
              <TabsTrigger value="toolkit" icon={<Wrench className="w-3.5 h-3.5" />}>
                Toolkit
              </TabsTrigger>
              <TabsTrigger value="pitch" icon={<Mic className="w-3.5 h-3.5" />}>
                Pitch Script
              </TabsTrigger>
              <TabsTrigger value="qa" icon={<HelpCircle className="w-3.5 h-3.5" />}>
                Judge Q&A
              </TabsTrigger>
              <TabsTrigger value="checklist" icon={<CheckSquare className="w-3.5 h-3.5" />}>
                Checklist
              </TabsTrigger>
            </TabsList>
          </div>

          {/* TAB 1: REALITY CHECK */}
          <TabsContent value="reality">
            <div className="space-y-6">
              <div className="border-l-4 border-amber-400 pl-4 py-1">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Zap className="w-5 h-5 text-amber-400" />
                  The Honest Reality Check
                </h2>
                <p className="text-xs text-sand-400">
                  No sugar-coating. What makes this idea hard to win with, and the exact twist you need to stand out.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {/* What Makes This Hard */}
                <Card variant="default" className="p-6 flex flex-col justify-between hover:border-white/20 transition-all">
                  <div>
                    <div className="w-9 h-9 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 mb-4">
                      <ShieldAlert className="w-5 h-5" />
                    </div>
                    <CardTitle className="text-base mb-2">What Makes This Hard</CardTitle>
                    <p className="text-xs sm:text-sm text-sand-300 leading-relaxed">
                      {data.realityCheck?.whatMakesThisHard}
                    </p>
                  </div>
                </Card>

                {/* Why Judges Might Pass */}
                <Card variant="default" className="p-6 flex flex-col justify-between hover:border-white/20 transition-all">
                  <div>
                    <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-4">
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                    <CardTitle className="text-base mb-2">Why Judges Might Pass</CardTitle>
                    <p className="text-xs sm:text-sm text-sand-300 leading-relaxed">
                      {data.realityCheck?.whyJudgesMightPass}
                    </p>
                  </div>
                </Card>

                {/* Your Winning Twist */}
                <Card variant="elevated" className="p-6 flex flex-col justify-between border-sage-500/30 bg-gradient-to-br from-sage-950/30 via-[#0e1733] to-[#0e1733] hover:border-sage-500/50 transition-all">
                  <div>
                    <div className="w-9 h-9 rounded-xl bg-sage-500/15 border border-sage-500/30 flex items-center justify-center text-sage-300 mb-4">
                      <Lightbulb className="w-5 h-5" />
                    </div>
                    <CardTitle className="text-base text-sage-200 mb-2">Your Winning Twist</CardTitle>
                    <p className="text-xs sm:text-sm text-sand-100 leading-relaxed font-medium">
                      {data.realityCheck?.winningTwist}
                    </p>
                  </div>
                  <div className="mt-5 pt-3 border-t border-sage-500/20 text-xs text-sage-300 font-semibold flex items-center gap-1.5">
                    <span>💡 Base your entire demo on this single twist</span>
                  </div>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* TAB 2: GOLDEN DEMO */}
          <TabsContent value="demo">
            <div className="space-y-6">
              <div className="border-l-4 border-emerald-400 pl-4 py-1">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Target className="w-5 h-5 text-emerald-400" />
                  The Golden Demo Strategy
                </h2>
                <p className="text-xs text-sand-400">
                  Judges give you 2-3 minutes. This is the exact screen to build, flow to click, and features to brutally cut.
                </p>
              </div>

              {/* The One Feature Hero Card */}
              <Card variant="elevated" className="p-7 border-sage-500/30 bg-gradient-to-br from-[#0c1633] via-[#0e1a3d] to-[#0a1228] shadow-2xl">
                <div className="text-xs font-bold text-sage-400 uppercase tracking-wider mb-2">
                  🎯 The Single Feature That Wins
                </div>
                <h3 className="text-xl sm:text-2xl font-extrabold text-white mb-3">
                  {data.goldenDemo?.theOneFeature}
                </h3>
                <p className="text-sm text-sand-300 leading-relaxed max-w-3xl">
                  {data.goldenDemo?.whyThisWins}
                </p>
              </Card>

              {/* Demo Flow Steps */}
              <Card variant="default" className="p-6">
                <CardTitle className="text-base mb-4 flex items-center gap-2">
                  <Flame className="w-4 h-4 text-amber-400" />
                  Your 60-Second Demo Click Flow
                </CardTitle>
                <div className="space-y-3">
                  {data.goldenDemo?.demoFlow?.map((step, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3.5 bg-black/30 border border-white/5 rounded-xl p-4 hover:border-white/15 transition-all"
                    >
                      <div className="w-7 h-7 rounded-lg bg-sage-500/20 border border-sage-400/40 text-sage-300 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </div>
                      <div className="text-xs sm:text-sm text-sand-200 leading-relaxed font-mono">
                        {step}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Scope Cutter: Skip vs Mock */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Skip These */}
                <Card variant="default" className="p-6 border-rose-500/20">
                  <CardTitle className="text-base text-rose-300 mb-3 flex items-center gap-2">
                    <span className="text-rose-400">❌</span>
                    Do NOT Build These (Scope Creep)
                  </CardTitle>
                  <ul className="space-y-2.5">
                    {data.goldenDemo?.skipThese?.map((item, idx) => (
                      <li key={idx} className="text-xs sm:text-sm text-sand-400 flex items-start gap-2.5">
                        <span className="text-rose-500 font-bold shrink-0">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </Card>

                {/* Mock These */}
                <Card variant="default" className="p-6 border-amber-500/20">
                  <CardTitle className="text-base text-amber-300 mb-3 flex items-center gap-2">
                    <Wrench className="w-4 h-4 text-amber-400" />
                    Fake / Hardcode These
                  </CardTitle>
                  <ul className="space-y-2.5">
                    {data.goldenDemo?.mockThese?.map((item, idx) => (
                      <li key={idx} className="text-xs sm:text-sm text-sand-400 flex items-start gap-2.5">
                        <span className="text-amber-400 font-bold shrink-0">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* TAB 3: TOOLKIT */}
          <TabsContent value="toolkit">
            <div className="space-y-6">
              <div className="border-l-4 border-blue-400 pl-4 py-1">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Wrench className="w-5 h-5 text-blue-400" />
                  Curated Hackathon Toolkit
                </h2>
                <p className="text-xs text-sand-400">
                  Human-verified tools selected for your specific project. Real documentation, setup times, and free tier limits.
                </p>
              </div>

              {/* Team Skills Advice Banners */}
              {data.teamNotes && data.teamNotes.length > 0 && (
                <div className="space-y-2.5">
                  {data.teamNotes.map((note, idx) => (
                    <div
                      key={idx}
                      className="bg-blue-950/40 border border-blue-500/30 rounded-xl px-4 py-3 text-xs text-blue-200 flex items-start gap-3 backdrop-blur-md"
                    >
                      <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                      <span className="leading-relaxed">{note}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Categorized Tools */}
              <div className="space-y-6">
                {data.toolkit?.map((categoryGroup, idx) => (
                  <Card key={idx} variant="default" className="p-6">
                    <div className="mb-5">
                      <div className="flex items-center gap-2.5">
                        <h3 className="text-base font-bold text-white">
                          {categoryGroup.label}
                        </h3>
                        <Badge variant="secondary" className="font-mono text-[10px]">
                          {categoryGroup.category}
                        </Badge>
                      </div>
                      {categoryGroup.reason && (
                        <p className="text-xs text-sage-300 mt-1.5">
                          Why: {categoryGroup.reason}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {categoryGroup.tools?.map((tool, tIdx) => (
                        <div
                          key={tIdx}
                          className="bg-[#080f24] border border-white/10 rounded-xl p-4 flex flex-col justify-between hover:border-sage-400/40 transition-all shadow-md"
                        >
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <h4 className="text-sm font-semibold text-white">
                                {tool.name}
                              </h4>
                              <Badge variant="sage" className="text-[10px]">
                                ⏱️ {tool.setupTime}
                              </Badge>
                            </div>

                            <p className="text-xs text-sand-300 leading-relaxed mb-3">
                              {tool.oneLiner}
                            </p>

                            <div className="text-[11px] text-sand-400 bg-white/[0.03] rounded-lg p-2.5 mb-3 border border-white/5">
                              <strong className="text-sand-200">Free tier:</strong> {tool.freeTier}
                            </div>
                          </div>

                          <div className="flex items-center gap-3 pt-2.5 border-t border-white/5">
                            {tool.quickstartUrl && (
                              <a
                                href={tool.quickstartUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-sage-300 hover:text-white font-medium flex items-center gap-1 transition-colors"
                              >
                                Quickstart <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                            {tool.docsUrl && (
                              <a
                                href={tool.docsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-sand-400 hover:text-white font-medium flex items-center gap-1 ml-auto transition-colors"
                              >
                                Docs <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </TabsContent>

          {/* TAB 4: PITCH SCRIPT */}
          <TabsContent value="pitch">
            <div className="space-y-6">
              <div className="border-l-4 border-purple-400 pl-4 py-1 flex items-start justify-between">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <Mic className="w-5 h-5 text-purple-400" />
                    The 2-Minute Stage Pitch
                  </h2>
                  <p className="text-xs text-sand-400">
                    Word-for-word rehearsable script formatted for standard hackathon judging timing.
                  </p>
                </div>

                {/* Pitch Rehearsal Stopwatch */}
                <div className="flex items-center gap-3 bg-[#0e1733] border border-purple-500/30 rounded-xl px-4 py-2 shadow-lg">
                  <div className="text-right">
                    <div className="text-[9px] uppercase tracking-wider text-purple-300 font-bold">
                      Practice Timer
                    </div>
                    <div className="font-mono text-base font-bold text-white">
                      {formatPitchTime(pitchTimerLeft)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={togglePitchTimer}
                      className="p-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white transition-colors"
                      title={isPitchTimerRunning ? 'Pause' : 'Start'}
                    >
                      {isPitchTimerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      onClick={resetPitchTimer}
                      className="p-1.5 rounded-lg hover:bg-white/10 text-sand-300 transition-colors"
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
                  { title: 'The Hook', badge: data.pitchScript?.hook?.duration || '0:00–0:15', text: data.pitchScript?.hook?.script, variant: 'amber' as const },
                  { title: 'The Live Demo', badge: data.pitchScript?.demo?.duration || '0:15–1:15', text: data.pitchScript?.demo?.script, variant: 'sage' as const },
                  { title: 'The Tech Architecture', badge: data.pitchScript?.tech?.duration || '1:15–1:45', text: data.pitchScript?.tech?.script, variant: 'blue' as const },
                  { title: 'The Close', badge: data.pitchScript?.close?.duration || '1:45–2:00', text: data.pitchScript?.close?.script, variant: 'purple' as const }
                ].map((section, idx) => (
                  <Card key={idx} variant="default" className="p-6 relative group">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2.5">
                        <span className="text-xs font-bold text-white uppercase tracking-wider">
                          {section.title}
                        </span>
                        <Badge variant={section.variant} className="text-[10px] font-mono">
                          ⏱️ {section.badge}
                        </Badge>
                      </div>
                      <button
                        onClick={() => copyToClipboard(section.text || '', `pitch_${idx}`)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-lg hover:bg-white/10 text-sand-400 hover:text-white"
                        title="Copy section"
                      >
                        {copiedSection === `pitch_${idx}` ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                    <p className="text-xs sm:text-sm text-sand-100 leading-relaxed font-sans">
                      "{section.text}"
                    </p>
                  </Card>
                ))}
              </div>

              {/* Full Script Copy Button */}
              <div className="flex justify-end">
                <Button
                  onClick={() => {
                    const full = `[${data.pitchScript?.hook?.duration}] ${data.pitchScript?.hook?.script}\n\n[${data.pitchScript?.demo?.duration}] ${data.pitchScript?.demo?.script}\n\n[${data.pitchScript?.tech?.duration}] ${data.pitchScript?.tech?.script}\n\n[${data.pitchScript?.close?.duration}] ${data.pitchScript?.close?.script}`;
                    copyToClipboard(full, 'full_pitch');
                  }}
                  variant="primary"
                  size="md"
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
                </Button>
              </div>
            </div>
          </TabsContent>

          {/* TAB 5: JUDGE Q&A */}
          <TabsContent value="qa">
            <div className="space-y-6">
              <div className="border-l-4 border-rose-400 pl-4 py-1">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <HelpCircle className="w-5 h-5 text-rose-400" />
                  Judge Trap Questions & Direct Answers
                </h2>
                <p className="text-xs text-sand-400">
                  Judges will ask these. Rehearse these crisp 2-sentence answers so your team looks confident and prepared.
                </p>
              </div>

              <div className="space-y-4">
                {data.judgeQuestions?.map((qa, idx) => (
                  <Card key={idx} variant="default" className="p-6">
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <div className="flex items-start gap-3">
                        <span className="w-6 h-6 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                          Q{idx + 1}
                        </span>
                        <h3 className="text-sm sm:text-base font-semibold text-white leading-snug">
                          "{qa.question}"
                        </h3>
                      </div>
                      <button
                        onClick={() => copyToClipboard(`Q: ${qa.question}\nA: ${qa.answer}`, `qa_${idx}`)}
                        className="text-sand-400 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors"
                        title="Copy Q&A"
                      >
                        {copiedSection === `qa_${idx}` ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>

                    <div className="ml-9 bg-[#070e24] border border-sage-500/20 rounded-xl p-4 shadow-inner">
                      <div className="text-[10px] font-bold text-sage-400 uppercase tracking-wider mb-1.5">
                        Recommended 2-Sentence Answer
                      </div>
                      <p className="text-xs sm:text-sm text-sand-200 leading-relaxed">
                        "{qa.answer}"
                      </p>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          </TabsContent>

          {/* TAB 6: BUILD CHECKLIST */}
          <TabsContent value="checklist">
            <div className="space-y-6">
              <div className="border-l-4 border-cyan-400 pl-4 py-1 flex items-start justify-between">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <CheckSquare className="w-5 h-5 text-cyan-400" />
                    Phase-Based Build Checklist
                  </h2>
                  <p className="text-xs text-sand-400">
                    Track your progress in hackathon hours. Check items off as your team completes them.
                  </p>
                </div>
                <div className="text-right">
                  <Badge variant="sage" className="font-mono text-xs">
                    {checklistStats.done} of {checklistStats.total} Done
                  </Badge>
                </div>
              </div>

              {/* Tasks List */}
              <div className="space-y-3">
                {data.buildChecklist?.map((item, idx) => {
                  const isChecked = !!checkedItems[idx];
                  const phaseBadges: Record<string, 'blue' | 'sage' | 'amber' | 'purple'> = {
                    setup: 'blue',
                    build: 'sage',
                    polish: 'amber',
                    pitch: 'purple'
                  };

                  return (
                    <div
                      key={idx}
                      onClick={() => toggleChecklistItem(idx)}
                      className={`flex items-center justify-between p-4 rounded-xl border cursor-pointer select-none transition-all ${
                        isChecked
                          ? 'bg-black/20 border-white/5 opacity-50 line-through'
                          : 'bg-[#091129] border-white/10 hover:border-white/20 hover:bg-[#0c1633]'
                      }`}
                    >
                      <div className="flex items-center gap-3.5">
                        <div
                          className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                            isChecked
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'border-white/20 bg-black/40'
                          }`}
                        >
                          {isChecked && <Check className="w-3.5 h-3.5" />}
                        </div>
                        <span className={`text-xs sm:text-sm font-medium ${isChecked ? 'text-sand-400' : 'text-sand-100'}`}>
                          {item.task}
                        </span>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <Badge variant={phaseBadges[item.phase] || 'secondary'} className="uppercase text-[10px]">
                          {item.phase}
                        </Badge>
                        <span className="text-xs text-sand-400 font-mono">
                          ⏱️ {item.timeEstimate}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* The Pinned 30-Minute Rule */}
              <Card variant="elevated" className="border-amber-500/30 bg-gradient-to-r from-amber-950/30 via-[#0e1733] to-amber-950/30 p-6">
                <div className="flex items-start gap-3.5">
                  <Flame className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-bold text-amber-300 mb-1.5">
                      🔑 The Golden 30-Minute Rule
                    </h3>
                    <p className="text-xs sm:text-sm text-sand-300 leading-relaxed">
                      If your team has been stuck debugging the same issue for more than <strong>30 minutes</strong> — hardcode it, mock the endpoint, or skip it completely. Do not let one stubborn bug consume 4 hours of your hackathon. You can always fix it after judging if you advance.
                    </p>
                  </div>
                </div>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      {/* ─── Devpost Draft Modal using shadcn Dialog ─── */}
      <Dialog open={showDevpostModal} onOpenChange={setShowDevpostModal}>
        <DialogContent onClose={() => setShowDevpostModal(false)} className="max-w-2xl max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-white">
              <FileText className="w-5 h-5 text-purple-400" />
              Devpost Submission Draft
            </DialogTitle>
            <DialogDescription>
              Pre-filled draft based on your project idea and matched toolkit. Copy and tweak on Devpost!
            </DialogDescription>
          </DialogHeader>

          <div className="overflow-y-auto space-y-4 text-xs text-sand-300 font-mono pr-2 my-2">
            <div>
              <h4 className="text-purple-300 font-bold mb-1">## Inspiration</h4>
              <p className="bg-black/40 p-3.5 rounded-xl border border-white/5 text-sand-200 leading-relaxed font-sans">
                {data.devpostDraft?.inspiration || data.realityCheck?.winningTwist}
              </p>
            </div>

            <div>
              <h4 className="text-purple-300 font-bold mb-1">## What it does</h4>
              <p className="bg-black/40 p-3.5 rounded-xl border border-white/5 text-sand-200 leading-relaxed font-sans">
                {data.devpostDraft?.whatItDoes || data.goldenDemo?.theOneFeature}
              </p>
            </div>

            <div>
              <h4 className="text-purple-300 font-bold mb-1">## How we built it</h4>
              <p className="bg-black/40 p-3.5 rounded-xl border border-white/5 text-sand-200 leading-relaxed font-sans">
                {data.devpostDraft?.howWeBuiltIt || 'Built using ' + (data.toolkit?.map(t => t.tools?.[0]?.name).filter(Boolean).join(', ') || 'modern web technologies')}
              </p>
            </div>

            <div>
              <h4 className="text-purple-300 font-bold mb-1">## Challenges we ran into</h4>
              <p className="bg-black/40 p-3.5 rounded-xl border border-white/5 text-sand-400 italic font-sans">
                [Fill in 2 sentences about the hardest technical hurdle your team solved during the hackathon]
              </p>
            </div>

            <div>
              <h4 className="text-purple-300 font-bold mb-1">## Accomplishments that we're proud of</h4>
              <p className="bg-black/40 p-3.5 rounded-xl border border-white/5 text-sand-400 italic font-sans">
                [Fill in: Getting the live demo working end-to-end within the time limit]
              </p>
            </div>

            <div>
              <h4 className="text-purple-300 font-bold mb-1">## What's next for {inputData?.ideaTitle || 'the project'}</h4>
              <p className="bg-black/40 p-3.5 rounded-xl border border-white/5 text-sand-200 leading-relaxed font-sans">
                {data.devpostDraft?.whatsNext || data.realityCheck?.winningTwist}
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button
              onClick={() => {
                const devpostText = `## Inspiration\n${data.devpostDraft?.inspiration || data.realityCheck?.winningTwist}\n\n## What it does\n${data.devpostDraft?.whatItDoes || data.goldenDemo?.theOneFeature}\n\n## How we built it\n${data.devpostDraft?.howWeBuiltIt || 'Built with ' + (data.toolkit?.map(t => t.tools?.[0]?.name).filter(Boolean).join(', ') || 'modern web tools')}\n\n## Challenges we ran into\n[Add your team's biggest challenge]\n\n## Accomplishments that we're proud of\n[Add what you are most proud of]\n\n## What's next\n${data.devpostDraft?.whatsNext || data.realityCheck?.winningTwist}`;
                copyToClipboard(devpostText, 'devpost_copy');
              }}
              variant="primary"
              className="w-full sm:w-auto"
            >
              {copiedSection === 'devpost_copy' ? (
                <>
                  <Check className="w-4 h-4 text-white" />
                  <span>Copied to Clipboard!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copy Full Devpost Draft</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default HackathonWarRoom;
