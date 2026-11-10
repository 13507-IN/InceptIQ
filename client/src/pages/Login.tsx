import React, { useContext, useEffect, useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { login, signup, setToken } from '../services/auth';
import { AuthContext } from '../contexts/AuthContext';
import { Eye, EyeOff, Check, AlertCircle, ChevronLeft, ChevronRight, Facebook, Twitter, Linkedin, Instagram, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const CAROUSEL_SLIDES = [
  {
    id: 1,
    tagline: 'Selected Works',
    title: 'AI Startup Intelligence',
    author: 'Andrew.ui',
    role: 'UI & Illustration',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    image: '/login_slide_1.png'
  },
  {
    id: 2,
    tagline: 'AI Matrix',
    title: 'Holographic Neural Engine',
    author: 'Sarah.tech',
    role: 'AI Product Lead',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    image: '/login_slide_2.png'
  },
  {
    id: 3,
    tagline: 'Venture Capital',
    title: 'TAM & Unit Economics Radar',
    author: 'Elena.vc',
    role: 'Venture Architect',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    image: '/login_slide_3.png'
  }
];

const LANGUAGES = [
  { code: 'EN', flag: '🇬🇧', label: 'EN' },
  { code: 'ES', flag: '🇪🇸', label: 'ES' },
  { code: 'FR', flag: '🇫🇷', label: 'FR' },
  { code: 'DE', flag: '🇩🇪', label: 'DE' }
];

const Login: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { setAuth } = useContext(AuthContext);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [mode, setMode] = useState<'login'|'signup'>('login');
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [selectedLang, setSelectedLang] = useState('EN');
  const [showLangMenu, setShowLangMenu] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);

  const isInvestorRoute = location.pathname.startsWith('/investor');
  const authRole: 'user' | 'investor' = isInvestorRoute ? 'investor' : 'user';

  useEffect(() => {
    setMode('login');
    setError(null);
    setShowPassword(false);
    setShowConfirmPassword(false);
  }, [authRole]);

  // Auto carousel slide transition
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % CAROUSEL_SLIDES.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  const handlePrevSlide = () => {
    setCurrentSlide(prev => (prev - 1 + CAROUSEL_SLIDES.length) % CAROUSEL_SLIDES.length);
  };

  const handleNextSlide = () => {
    setCurrentSlide(prev => (prev + 1) % CAROUSEL_SLIDES.length);
  };

  const getErrorMessage = (err: any) => {
    if (!err) return 'Authentication failed';
    const candidate =
      err?.response?.data?.error ??
      err?.response?.data?.message ??
      err?.message ??
      err;
    if (typeof candidate === 'string') return candidate;
    if (typeof candidate?.message === 'string') return candidate.message;
    return 'Authentication failed';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'signup') {
      if (!name || name.trim().length < 2) {
        setError('Please enter your full name');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters');
        return;
      }
    } else {
      if (!email || !password) {
        setError('Please enter your email and password');
        return;
      }
    }

    setIsLoading(true);
    try {
      const resp = mode === 'login'
        ? await login(email, password, authRole)
        : await signup(email, password, name, authRole);
      if (resp && resp.token) {
        setToken(resp.token);
        setAuth(resp.token);
        const destination = (resp?.user?.role || authRole) === 'investor' ? '/investor/projects' : '/founder';
        navigate(destination);
      }
    } catch (err: any) {
      setError(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const handleGoogleLogin = () => {
    setToastMessage('Google Sign-In will be available in the future.');
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  const handleForgotPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail) return;
    setForgotSent(true);
    setTimeout(() => {
      setForgotSent(false);
      setShowForgotModal(false);
      setForgotEmail('');
    }, 2500);
  };

  const slide = CAROUSEL_SLIDES[currentSlide];
  const langObj = LANGUAGES.find(l => l.code === selectedLang) || LANGUAGES[0];

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#e9ecf0] flex items-center justify-center p-4 md:p-10 font-sans antialiased">
      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-6 right-6 z-50 bg-[#111827] border border-gray-700 text-white px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-3 text-xs font-semibold"
          >
            <Sparkles className="h-4 w-4 text-orange-400" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Outer Split Backdrop Atmosphere */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Left Dark Cosmic Atmosphere */}
        <div 
          className="absolute left-0 top-0 w-full lg:w-7/12 h-full bg-[#080b14] bg-cover bg-center opacity-90 transition-all duration-700"
          style={{ backgroundImage: `url(${slide.image})` }}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-[#080b14]/85 to-[#e9ecf0]" />
        </div>
        {/* Top-Right Soft Light Canvas */}
        <div className="absolute right-0 top-0 w-full lg:w-5/12 h-full bg-[#e9ecf0]" />
      </div>

      {/* Main White Card Frame Container */}
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 w-full max-w-6xl bg-white p-2 md:p-2.5 rounded-[40px] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.35)] flex flex-col lg:flex-row min-h-[670px]"
      >
        {/* LEFT PANEL: Cosmic Hero Showcase */}
        <div className="relative w-full lg:w-1/2 min-h-[420px] lg:min-h-[650px] rounded-[30px] overflow-hidden p-6 md:p-8 flex flex-col justify-between select-none">
          {/* Background Images Carousel */}
          <AnimatePresence mode="wait">
            <motion.div
              key={slide.id}
              initial={{ opacity: 0, scale: 1.05 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7 }}
              className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: `url(${slide.image})` }}
            >
              {/* Dark Overlay Gradient */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/40" />
            </motion.div>
          </AnimatePresence>

          {/* Top Bar Overlay */}
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-2 text-white font-medium text-sm tracking-wide">
              <Sparkles className="h-4 w-4 text-orange-400" />
              <span>{slide.tagline}</span>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
                className="text-white text-xs font-semibold hover:text-orange-300 transition-colors"
              >
                {mode === 'login' ? 'Sign Up' : 'Sign In'}
              </button>
              <button
                onClick={() => setMode('signup')}
                className="border border-white/40 hover:border-white text-white text-xs font-semibold rounded-full px-4 py-1.5 backdrop-blur-md hover:bg-white/10 transition-all"
              >
                Join Us
              </button>
            </div>
          </div>

          {/* Bottom Overlay: Profile Card & Arrows */}
          <div className="relative z-10 flex items-center justify-between pt-12">
            <div className="flex items-center gap-3 bg-black/40 backdrop-blur-md border border-white/10 rounded-full py-1.5 pl-1.5 pr-5">
              <img
                src={slide.avatar}
                alt={slide.author}
                className="w-9 h-9 rounded-full object-cover border border-white/30"
              />
              <div className="text-left">
                <p className="text-white font-bold text-xs leading-none mb-0.5">{slide.author}</p>
                <p className="text-gray-300 text-[10px] font-medium leading-none">{slide.role}</p>
              </div>
            </div>

            {/* Carousel Arrow Controls */}
            <div className="flex items-center gap-2">
              <button
                onClick={handlePrevSlide}
                className="w-9 h-9 rounded-full border border-white/30 hover:border-white text-white flex items-center justify-center backdrop-blur-md bg-black/30 hover:bg-white/20 transition-all active:scale-95"
                title="Previous Slide"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={handleNextSlide}
                className="w-9 h-9 rounded-full border border-white/30 hover:border-white text-white flex items-center justify-center backdrop-blur-md bg-black/30 hover:bg-white/20 transition-all active:scale-95"
                title="Next Slide"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: Clean White Form */}
        <div className="w-full lg:w-1/2 bg-white rounded-b-[30px] lg:rounded-b-none lg:rounded-r-[30px] p-8 md:p-12 flex flex-col justify-between">
          {/* Top Row: Brand & Language Selector */}
          <div className="flex items-center justify-between mb-6">
            <Link to="/" className="text-2xl font-black text-gray-900 tracking-tighter hover:opacity-90 transition-opacity">
              inceptIQ
            </Link>

            {/* Language Selector Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowLangMenu(!showLangMenu)}
                className="border border-gray-200 hover:border-gray-300 rounded-full px-3.5 py-1.5 text-xs font-semibold text-gray-700 flex items-center gap-1.5 bg-gray-50/80 hover:bg-gray-100 transition-all shadow-sm"
              >
                <span>{langObj.flag}</span>
                <span>{langObj.label}</span>
                <span className="text-gray-400 text-[10px]">▼</span>
              </button>

              {showLangMenu && (
                <div className="absolute right-0 mt-2 w-28 bg-white border border-gray-200 rounded-2xl shadow-xl z-30 overflow-hidden p-1">
                  {LANGUAGES.map(lang => (
                    <button
                      key={lang.code}
                      onClick={() => {
                        setSelectedLang(lang.code);
                        setShowLangMenu(false);
                      }}
                      className="w-full text-left px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 rounded-xl flex items-center gap-2"
                    >
                      <span>{lang.flag}</span>
                      <span>{lang.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Form Content */}
          <div className="my-auto max-w-md mx-auto w-full">
            {/* Title & Subtitle */}
            <div className="mb-6 text-left">
              <h1 className="text-4xl md:text-5xl font-black text-gray-900 tracking-tight leading-none mb-2">
                {mode === 'login'
                  ? (authRole === 'investor' ? 'Hi Investor' : 'Hi Founder')
                  : 'Join Us'}
              </h1>
              <p className="text-gray-500 text-sm font-medium">
                {mode === 'login' ? 'Welcome to inceptIQ' : 'Create your account to continue'}
              </p>
            </div>

            {/* Error Banner */}
            {error && (
              <div className="mb-4 p-3.5 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-2.5 text-red-600 text-xs font-medium">
                <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Auth Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <div>
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    required
                    className="w-full border border-gray-200 rounded-xl px-4 py-3.5 text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:border-[#ea4335] focus:ring-2 focus:ring-[#ea4335]/15 transition bg-gray-50/30"
                  />
                </div>
              )}

              <div>
                <input
                  type="email"
                  placeholder="Email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  className="w-full border border-gray-200 rounded-xl px-4 py-3.5 text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:border-[#ea4335] focus:ring-2 focus:ring-[#ea4335]/15 transition bg-gray-50/30"
                />
              </div>

              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  className="w-full border border-gray-200 rounded-xl px-4 py-3.5 pr-11 text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:border-[#ea4335] focus:ring-2 focus:ring-[#ea4335]/15 transition bg-gray-50/30"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3.5 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {mode === 'signup' && (
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Confirm Password"
                    value={confirmPassword}
                    onChange={e => setConfirmPassword(e.target.value)}
                    required
                    className="w-full border border-gray-200 rounded-xl px-4 py-3.5 pr-11 text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:border-[#ea4335] focus:ring-2 focus:ring-[#ea4335]/15 transition bg-gray-50/30"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3.5 top-3.5 text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              )}

              {/* Forgot Password Link */}
              {mode === 'login' && (
                <div className="text-right">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(true)}
                    className="text-[#ea4335] text-xs font-semibold hover:underline"
                  >
                    Forgot password ?
                  </button>
                </div>
              )}

              {/* Divider: OR */}
              <div className="flex items-center gap-3 my-4">
                <div className="h-[1px] bg-gray-200 flex-1" />
                <span className="text-xs text-gray-400 font-medium">or</span>
                <div className="h-[1px] bg-gray-200 flex-1" />
              </div>

              {/* Google OAuth Login Button */}
              <button
                type="button"
                onClick={handleGoogleLogin}
                className="w-full border border-gray-200 hover:border-gray-300 rounded-xl py-3 px-4 flex items-center justify-center gap-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50/80 transition-all shadow-sm"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                <span>Login with Google</span>
              </button>

              {/* Primary Coral Red Action Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-[#ea4335] hover:bg-[#d93025] active:scale-[0.99] text-white font-bold py-3.5 rounded-full text-base transition-all shadow-md shadow-red-500/25 mt-4 disabled:opacity-60"
              >
                {isLoading ? 'Processing...' : (mode === 'login' ? 'Login' : 'Sign Up')}
              </button>
            </form>

            {/* Toggle Mode Link */}
            <p className="text-xs text-gray-500 font-medium text-center mt-5">
              {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
              <button
                type="button"
                onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}
                className="text-[#ea4335] font-semibold hover:underline"
              >
                {mode === 'login' ? 'Sign up' : 'Sign in'}
              </button>
            </p>

            {/* Investor / Founder Switch Route */}
            <div className="text-center text-[11px] text-gray-400 mt-2">
              {authRole === 'investor' ? (
                <Link to="/login" className="hover:text-gray-600 underline">Switch to Founder Portal</Link>
              ) : (
                <Link to="/investor/login" className="hover:text-gray-600 underline">Switch to Investor Portal</Link>
              )}
            </div>
          </div>

          {/* Bottom Social Icons Row */}
          <div className="flex items-center justify-center gap-5 text-gray-400 mt-6 pt-4 border-t border-gray-100">
            <a href="https://facebook.com" target="_blank" rel="noreferrer" className="hover:text-[#ea4335] transition-colors"><Facebook className="h-4 w-4" /></a>
            <a href="https://twitter.com" target="_blank" rel="noreferrer" className="hover:text-[#ea4335] transition-colors"><Twitter className="h-4 w-4" /></a>
            <a href="https://linkedin.com" target="_blank" rel="noreferrer" className="hover:text-[#ea4335] transition-colors"><Linkedin className="h-4 w-4" /></a>
            <a href="https://instagram.com" target="_blank" rel="noreferrer" className="hover:text-[#ea4335] transition-colors"><Instagram className="h-4 w-4" /></a>
          </div>
        </div>
      </motion.div>

      {/* Forgot Password Modal */}
      <AnimatePresence>
        {showForgotModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 md:p-8 max-w-sm w-full shadow-2xl text-left"
            >
              <h3 className="text-xl font-extrabold text-gray-900 mb-1">Reset Password</h3>
              <p className="text-xs text-gray-500 mb-4">Enter your email address to receive password reset instructions.</p>

              {forgotSent ? (
                <div className="p-4 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-2xl flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-500" />
                  <span>Reset link has been sent to your email!</span>
                </div>
              ) : (
                <form onSubmit={handleForgotPassword} className="space-y-4">
                  <input
                    type="email"
                    placeholder="Enter your email"
                    value={forgotEmail}
                    onChange={e => setForgotEmail(e.target.value)}
                    required
                    className="w-full border border-gray-200 rounded-xl px-4 py-3 text-gray-900 text-sm focus:outline-none focus:border-[#ea4335]"
                  />
                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowForgotModal(false)}
                      className="flex-1 py-2.5 text-gray-500 text-xs font-semibold hover:text-gray-700"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 bg-[#ea4335] hover:bg-[#d93025] text-white text-xs font-bold py-2.5 rounded-full shadow-md"
                    >
                      Send Link
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Login;
