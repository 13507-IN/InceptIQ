import React, { useContext, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { AuthContext, AuthContextValue } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Plans } from '../components/Plans';
import WeeklySpotlight from '../components/WeeklySpotlight';
import { ArrowRight, Rocket, Sparkles, ShieldCheck, CheckCircle2, Lightbulb, Clock, Star } from 'lucide-react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const metricFormatter = new Intl.NumberFormat('en-US');

const formatMetricValue = (value: number, decimals: number, suffix: string) => {
  const fixed = decimals > 0 ? value.toFixed(decimals) : Math.round(value).toString();
  const [intPart, decimalPart] = fixed.split('.');
  const formattedInt = metricFormatter.format(Number(intPart || 0));
  const formatted = decimalPart ? `${formattedInt}.${decimalPart}` : formattedInt;
  return `${formatted}${suffix}`;
};

const Home: React.FC = () => {
  const { token } = useContext<AuthContextValue>(AuthContext);
  const [requests, setRequests] = useState<any[]>([]);
  const [introDone, setIntroDone] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const analysisCtaHref = token ? '/analysis' : '/login';
  const analysisCtaLabel = token ? 'Start Free Analysis' : 'Sign in to start';
  const [topic, setTopic] = useState(0);

  useEffect(() => {
    const load = async () => {
      if (!token) return;
      try {
        const resp = await axios.get(`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/auth/requests`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (resp.data && resp.data.requests) setRequests(resp.data.requests || []);
      } catch (e) {
        // ignore
      }
    };
    load();
  }, [token]);

  useEffect(() => {
    let isMounted = true;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      const introTl = gsap.timeline({
        defaults: { ease: 'power3.out' },
        onComplete: () => {
          if (isMounted) setIntroDone(true);
        }
      });

      gsap.set('.home-content', { opacity: 0 });
      gsap.set('.intro-video-stage', { opacity: 0, scale: 1.02 });
      gsap.set('.intro-logo-stage', { opacity: 0 });
      gsap.set('.intro-center', { opacity: 0, scale: 0.85 });
      gsap.set('.intro-piece', { opacity: 0, scale: 0.85 });
      gsap.set('.intro-top', { y: -160 });
      gsap.set('.intro-bottom', { y: 160 });
      gsap.set('.intro-left', { x: -160 });
      gsap.set('.intro-right', { x: 160 });

      introTl
        .to('.intro-video-stage', { opacity: 1, scale: 1, duration: 0.7 }, 0)
        .to({}, { duration: 2.2 })
        .to('.intro-video-stage', { opacity: 0.3, duration: 0.45 })
        .to('.intro-logo-stage', { opacity: 1, duration: 0.28 }, '-=0.1')
        .to('.intro-piece', { opacity: 1, duration: 0.55, stagger: 0.1 }, '-=0.05')
        .to('.intro-top', { y: 0, duration: 0.95 }, '<')
        .to('.intro-bottom', { y: 0, duration: 0.95 }, '<')
        .to('.intro-left', { x: 0, duration: 0.95 }, '<')
        .to('.intro-right', { x: 0, duration: 0.95 }, '<')
        .to('.intro-center', { opacity: 1, scale: 1, duration: 0.8 }, '-=0.55')
        .to('.intro-video-stage', { opacity: 0, duration: 0.45 }, '-=0.2')
        .to('.home-content', { opacity: 1, duration: 0.9 }, '+=0.2')
        .to('.intro-overlay', { opacity: 0, duration: 0.8 }, '-=0.1')
        .set('.intro-overlay', { display: 'none' });

      const heroDelay = Math.max(0, introTl.duration() - 1.3);
      gsap.from('.hero-title', {
        y: 40,
        opacity: 0,
        duration: 1,
        ease: 'power4.out',
        delay: heroDelay
      });
      gsap.from('.hero-subtitle', {
        y: 24,
        opacity: 0,
        duration: 0.9,
        ease: 'power3.out',
        delay: heroDelay + 0.15
      });
      gsap.from('.hero-badge', {
        y: 18,
        opacity: 0,
        duration: 0.8,
        ease: 'power3.out',
        delay: heroDelay + 0.05
      });
      gsap.from('.hero-cta', {
        y: 24,
        opacity: 0,
        duration: 0.9,
        ease: 'power3.out',
        delay: heroDelay + 0.3
      });
      gsap.from('.hero-metrics', {
        y: 18,
        opacity: 0,
        duration: 0.8,
        ease: 'power3.out',
        delay: heroDelay + 0.45
      });
      gsap.from('.hero-image', {
        y: 30,
        opacity: 0,
        duration: 1,
        ease: 'power3.out',
        delay: heroDelay + 0.25
      });

      gsap.to('.float-slow', {
        y: -12,
        duration: 4,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1
      });

      gsap.to('.float-fast', {
        y: -16,
        duration: 3,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1
      });

      gsap.to('.hero-orbit', {
        rotate: 6,
        transformOrigin: '50% 50%',
        duration: 12,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1
      });

      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        gsap.utils.toArray<HTMLElement>('.reveal').forEach(el => {
          gsap.from(el.children, {
            y: 18, opacity: 0, duration: 0.6, stagger: 0.08, ease: 'power2.out',
            scrollTrigger: { trigger: el, start: 'top 92%', once: true }
          });
        });
      }

      gsap.utils.toArray<HTMLElement>('.stat-card').forEach((el, i) => {
        gsap.fromTo(
          el,
          { y: 20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.6,
            ease: 'power3.out',
            delay: 0.4 + i * 0.1
          }
        );
      });

      gsap.utils.toArray<HTMLElement>('.metric-value').forEach((el) => {
        const endValue = Number(el.dataset.value || '0');
        const decimals = Number(el.dataset.decimals || '0');
        const suffix = el.dataset.suffix || '';
        const counter = { value: 0 };

        gsap.to(counter, {
          value: endValue,
          duration: 1.6,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 85%',
            toggleActions: 'play none none none'
          },
          onUpdate: () => {
            el.textContent = formatMetricValue(counter.value, decimals, suffix);
          }
        });
      });

      gsap.utils.toArray<HTMLElement>('.parallax').forEach((el) => {
        const speed = Number(el.dataset.speed || '0.2');
        gsap.to(el, {
          y: -80 * speed,
          ease: 'none',
          scrollTrigger: {
            trigger: el,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true
          }
        });
      });

    }, rootRef);

    return () => {
      isMounted = false;
      ctx.revert();
    };
  }, []);

  const topics = [
    {
      name: 'Market',
      question: 'Who needs this most?',
      finding: 'Start with independent bike shops that still book repairs by phone. A missed call during a busy shift can mean a lost booking.',
      action: 'Ask five shops to count missed booking calls for a week.'
    },
    {
      name: 'Competition',
      question: 'Why switch from a calendar?',
      finding: 'A calendar can reserve time. A repair booking also needs to account for available parts, workbench space and mechanic skills.',
      action: 'Prototype a booking that checks all three before offering a time.'
    },
    {
      name: 'Risk',
      question: 'What could slow adoption?',
      finding: 'Shop owners may give up if they have to enter the same repair in both the booking tool and their existing calendar.',
      action: 'Test a calendar sync with one shop before building a full dashboard.'
    }
  ];
  const insight = topics[topic];

  const metrics = [
    { label: 'Ideas analyzed', value: 18000, suffix: '+', decimals: 0, icon: Lightbulb },
    { label: 'Avg. report time', value: 45, suffix: ' sec', decimals: 0, icon: Clock },
    { label: 'Founder satisfaction', value: 4.9, suffix: '/5', decimals: 1, icon: Star }
  ];

  return (
    <div ref={rootRef} className="min-h-screen bg-[#0a122a] text-sand-200">
      {!introDone && (
        <div className="intro-overlay fixed inset-0 z-[60] flex items-center justify-center bg-[#0a122a]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(104,143,63,0.25),transparent_60%)]" />
          <div className="intro-video-stage absolute inset-0 z-0 overflow-hidden">
            <video autoPlay muted playsInline preload="auto" className="h-full w-full object-cover">
              <source src="/landing.mp4" type="video/mp4" />
            </video>
            <div className="absolute inset-0 bg-gradient-to-b from-[#0a122a]/25 via-[#0a122a]/10 to-[#0a122a]/55" />
          </div>

          <div className="intro-logo-stage absolute left-1/2 top-1/2 z-20 h-72 w-72 -translate-x-1/2 -translate-y-1/2">
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
              <img
                src="/logo-main.png"
                alt="InceptIQ logo"
                className="intro-piece intro-top h-28 w-28 opacity-0"
              />
            </div>
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
              <img
                src="/logo-main.png"
                alt="InceptIQ logo"
                className="intro-piece intro-bottom h-28 w-28 opacity-0"
              />
            </div>
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
              <img
                src="/logo-main.png"
                alt="InceptIQ logo"
                className="intro-piece intro-left h-28 w-28 opacity-0"
              />
            </div>
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
              <img
                src="/logo-main.png"
                alt="InceptIQ logo"
                className="intro-piece intro-right h-28 w-28 opacity-0"
              />
            </div>
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
              <img
                src="/logo-main.png"
                alt="InceptIQ logo"
                className="intro-center h-36 w-36 opacity-0 drop-shadow-[0_0_28px_rgba(156,184,95,0.45)]"
              />
            </div>
          </div>
          <div className="absolute bottom-16 text-xs uppercase tracking-[0.4em] text-sand-400">
            Loading insights
          </div>
        </div>
      )}

      <div className="home-content">
        {/* Hero */}
        <section className="relative min-h-screen flex items-center overflow-hidden">
        <div
          className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(104,143,63,0.25),transparent_55%)] parallax"
          data-speed="0.15"
        />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(10,18,42,0.6),rgba(10,18,42,0.95))]" />

        <svg
          className="absolute -top-24 right-0 w-[520px] h-[520px] opacity-40 hero-orbit parallax"
          data-speed="0.25"
          viewBox="0 0 400 400"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M200 20C100 20 20 100 20 200C20 300 100 380 200 380C300 380 380 300 380 200"
            stroke="#688F3F"
            strokeWidth="2"
            strokeDasharray="6 14"
          />
          <circle cx="200" cy="200" r="110" stroke="#E7DECD" strokeWidth="2" />
          <circle cx="200" cy="200" r="60" stroke="#9CB85F" strokeWidth="2" />
        </svg>

        <div className="container mx-auto px-6 py-20 relative z-10 grid lg:grid-cols-[1.1fr_0.9fr] gap-12 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-sand-100/10 border border-sand-100/10 text-xs uppercase tracking-[0.2em] text-sage-200 mb-6 hero-subtitle hero-badge">
              <Sparkles className="h-4 w-4" />
              AI Startup Validator
            </div>
            <h1 className="hero-title text-4xl sm:text-5xl lg:text-6xl font-semibold leading-tight">
              Turn raw startup ideas into
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-sage-300 via-sand-200 to-sage-500">
                investor-ready strategies
              </span>
            </h1>
            <p className="hero-subtitle mt-6 text-lg text-sand-300 max-w-xl">
              Explore the market, uncover risks, and get an AI playbook in minutes. Built for founders who want
              clarity before they commit time and money.
            </p>
            <div className="hero-cta mt-8 flex flex-col sm:flex-row gap-4">
              <Button className="btn-primary rounded-full group glow-effect" asChild>
                <Link to={analysisCtaHref} className="flex items-center gap-2">
                  {analysisCtaLabel}
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Link>
              </Button>
              <Button className="btn-secondary rounded-full bg-transparent border border-sand-200/40 text-sand-100 hover:bg-sand-100/10 px-6 py-3" asChild>
                <Link to="/community" className="flex items-center gap-2">
                  Explore Community
                </Link>
              </Button>
            </div>

            {/* Hackathon War Room Feature Highlight */}
            <Link
              to="/hackathon"
              className="mt-6 block group p-4 sm:p-5 rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/15 via-[#0e1733]/90 to-[#0c142b]/80 hover:border-amber-400/60 hover:shadow-xl hover:shadow-amber-500/10 transition-all duration-300 max-w-xl backdrop-blur-xl"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300 text-xl group-hover:scale-105 transition-transform shadow-inner">
                    ⚡
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-white group-hover:text-amber-300 transition-colors">
                        Hackathon War Room
                      </h4>
                      <Badge variant="amber" className="text-[10px] uppercase font-bold tracking-wider">
                        For Students
                      </Badge>
                    </div>
                    <p className="text-xs text-sand-300 mt-1 leading-relaxed">
                      Live countdown timer, golden demo scoping, curated toolkits & 2-min pitch rehearsal.
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-amber-400 group-hover:translate-x-1.5 transition-transform shrink-0 ml-3" />
              </div>
            </Link>
            <div className="mt-10 grid gap-4 sm:grid-cols-3 hero-metrics">
              {metrics.map((metric) => {
                const MetricIcon = metric.icon;
                return (
                  <div
                    key={metric.label}
                    className="stat-card flex items-center gap-4 rounded-2xl border border-sand-100/10 bg-sand-100/5 px-4 py-3"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sage-500/15 border border-sage-400/30">
                      <MetricIcon className="h-5 w-5 text-sage-300" />
                    </div>
                    <div>
                      <div
                        className="metric-value text-xl font-semibold text-sand-100"
                        data-value={metric.value}
                        data-decimals={metric.decimals}
                        data-suffix={metric.suffix}
                      >
                        {formatMetricValue(0, metric.decimals, metric.suffix)}
                      </div>
                      <div className="text-xs uppercase tracking-[0.2em] text-sand-400">{metric.label}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="hero-image relative">
            <Card className="bg-sand-100/5 border border-sand-100/10 rounded-3xl overflow-hidden float-slow">
              <CardContent className="p-0">
                <div className="p-6 border-b border-sand-100/10">
                  <div className="flex items-center justify-between text-sm text-sand-300">
                    <span>Insight Snapshot</span>
                    <span className="text-sage-300">Live</span>
                  </div>
                </div>
                <div className="p-6 space-y-4">
                  <img
                    src="/download.jpg"
                    alt="Analytics preview dashboard"
                    className="w-full rounded-2xl object-cover border border-sand-100/10"
                  />
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="bg-sand-100/5 rounded-xl p-3">
                      <div className="text-sand-400">Overall score</div>
                      <div className="text-2xl font-semibold text-sage-300">82</div>
                    </div>
                    <div className="bg-sand-100/5 rounded-xl p-3">
                      <div className="text-sand-400">Time to market</div>
                      <div className="text-2xl font-semibold text-sand-200">10 weeks</div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="absolute -bottom-10 -left-10 bg-[#111b36] border border-sand-100/10 rounded-2xl p-4 shadow-2xl float-fast">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-sage-400/20 flex items-center justify-center">
                  <CheckCircle2 className="h-5 w-5 text-sage-300" />
                </div>
                <div className="text-sm">
                  <div className="text-sand-100 font-semibold">Report ready</div>
                  <div className="text-sand-400">PDF export in one click</div>
                </div>
              </div>
            </div>
            <div className="absolute -top-8 right-6 bg-[#111b36] border border-sand-100/10 rounded-2xl px-4 py-3 shadow-2xl float-fast">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-sand-200/20 flex items-center justify-center">
                  <ShieldCheck className="h-5 w-5 text-sand-200" />
                </div>
                <div className="text-sm">
                  <div className="text-sand-100 font-semibold">Risk shield</div>
                  <div className="text-sand-400">Blind spots flagged</div>
                </div>
              </div>
            </div>
          </div>
        </div>
        </section>

        {/* Weekly Spotlight */}
        <WeeklySpotlight />

        <section className="site-width reveal grid lg:grid-cols-[2fr_3fr] gap-10 lg:gap-16 py-16 lg:py-28 items-center">
          <div>
            <h2 className="section-title">Inside a startup report</h2>
            <p className="mt-6 text-lg leading-relaxed text-sand-300">
              Describe your idea or upload a pitch deck. Dristi AI examines the market, competition and risks, then gives you a score and a plan for your first week.
            </p>
            <Link to="/documentation" className="mt-6 inline-flex items-center gap-2 font-medium text-sage-300 hover:underline">
              How analysis works <ArrowRight size={18} />
            </Link>
          </div>
          <div data-ui="" className="bg-[#111b36] rounded-2xl p-5 sm:p-9">
            <p className="text-sm text-sand-400">Example report</p>
            <h3 className="mt-2 text-2xl font-medium text-sand-100">Bike repair bookings</h3>
            <div className="flex gap-5 sm:gap-8 mt-5 border-b border-white/10" role="group" aria-label="Report section">
              {topics.map((item, i) => (
                <button key={item.name} onClick={() => setTopic(i)} aria-pressed={topic === i}
                  className="text-sm sm:text-base font-medium py-3 border-b border-transparent text-sand-400 hover:text-white aria-pressed:text-sage-300 aria-pressed:border-sage-300">
                  {item.name}
                </button>
              ))}
            </div>
            <div aria-live="polite" className="mt-6">
              <p className="text-xl text-sand-100 font-medium">{insight.question}</p>
              <p className="mt-3 leading-relaxed text-sand-300">{insight.finding}</p>
              <div className="flex items-start gap-3 mt-6 bg-ink-900 rounded-xl p-4">
                <CheckCircle2 className="shrink-0 mt-0.5 text-sage-300" size={19} />
                <p className="text-sm leading-relaxed">{insight.action}</p>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-[#0f1a33]">
          <div className="site-width reveal grid lg:grid-cols-[3fr_2fr] items-center gap-10 lg:gap-16 py-16 lg:py-24">
            <img className="rounded-2xl aspect-video w-full object-cover" loading="lazy" src="/@LofiMidnight24.jpg" alt="An illustration of a founder working beside a laptop at night" />
            <div>
              <h2 className="section-title">Get a second opinion</h2>
              <p className="mt-6 text-lg leading-relaxed text-sand-300">
                Share the PDF with your team or publish your idea to the community. Your AI report stays private when you post.
              </p>
              <Link to="/community" className="inline-flex items-center gap-2 text-sage-300 hover:underline mt-6">Explore community ideas <ArrowRight size={18} /></Link>
            </div>
          </div>
        </section>

        <section className="site-width reveal py-16 lg:py-28">
          <div className="flex flex-wrap items-end justify-between gap-5 mb-10">
            <h2 className="section-title">Start with one idea</h2>
            <p className="text-sand-400 text-lg">Your first analysis is free. So is one every day after that.</p>
          </div>
          <Plans preview />
        </section>

        {requests.length > 0 && (
          <section className="site-width pb-16">
            <h2 className="text-2xl font-semibold mb-5">Recent analyses</h2>
            {requests.slice(0, 3).map(request => (
              <Link key={request.id} to={`/results/${request.id}`} className="flex justify-between items-center gap-4 py-4 hover:text-sage-300">
                <span className="truncate">{request.input?.ideaTitle || 'Untitled'}</span>
                <span className="flex items-center gap-3 text-sm">{new Date(request.createdAt).toLocaleDateString()} <ArrowRight size={16} /></span>
              </Link>
            ))}
            <Link to="/founder" className="text-sage-300 hover:underline">View all analyses</Link>
          </section>
        )}
        <section className="bg-[#0f1a33]">
          <div className="site-width reveal flex flex-wrap items-center justify-between gap-6 py-14 sm:py-20">
            <h2 className="section-title">What will you test first?</h2>
            <Link className="action-link" to={analysisCtaHref}>{analysisCtaLabel} <Rocket size={18} /></Link>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Home;
