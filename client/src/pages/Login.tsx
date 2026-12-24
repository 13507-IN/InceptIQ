import React, { useContext, useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { login, signup } from '../services/auth';
import { AuthContext } from '../contexts/AuthContext';
import Brand from '../components/Brand';
import { Eye, EyeOff, AlertCircle, ArrowLeft, ArrowRight, BriefcaseBusiness, Rocket, Mail, LockKeyhole, UserRound, Loader2 } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';

const slides = [
  { image: '/login_slide_1.png', title: 'Explore an idea.', copy: 'See where your startup fits in the market and who else is solving the same problem.' },
  { image: '/login_slide_2.png', title: 'Test the assumptions.', copy: 'Review the risks behind a readiness score and decide what needs more evidence.' },
  { image: '/login_slide_3.png', title: 'Plan the next milestone.', copy: 'Turn findings into a seven-day checklist and track progress toward launch.' },
];

const fieldStyle = 'w-full h-[50px] rounded-xl border border-gray-300 bg-white pl-11 pr-12 text-gray-900 placeholder:text-gray-500 transition focus:border-[#ea4335] focus:ring-2 focus:ring-red-100 focus:outline-none';
const iconStyle = 'pointer-events-none absolute top-1/2 -translate-y-1/2 left-4 text-gray-500';
const textLink = 'font-semibold text-[#c12c21] hover:underline underline-offset-4';

function PasswordField({ confirm = false, signup, value, onChange }: {
  confirm?: boolean;
  signup: boolean;
  value: string;
  onChange: (value: string) => void;
}) {
  const [visible, setVisible] = useState(false);
  const id = confirm ? 'confirmation' : 'password';
  const label = confirm ? 'Confirm password' : 'Password';
  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-2 text-sm">
        <label className="font-semibold" htmlFor={id}>{label}</label>
        {!signup && <a className={textLink} href="mailto:support@inceptiq.com?subject=Password%20reset%20help" title="Email InceptIQ support">Forgot password?</a>}
      </div>
      <div className="relative">
        <LockKeyhole size={18} className={iconStyle} />
        <input id={id} className={fieldStyle} type={visible ? 'text' : 'password'}
          autoComplete={signup ? 'new-password' : 'current-password'} required
          placeholder={confirm ? 'Repeat your password' : signup ? 'At least 6 characters' : 'Enter your password'}
          value={value} onChange={e => onChange(e.target.value)} />
        <button type="button" aria-label={(visible ? 'Hide ' : 'Show ') + label.toLowerCase()}
          className="absolute right-0 inset-y-0 px-4 text-gray-500 hover:text-gray-900" onClick={() => setVisible(!visible)}>
          {visible ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </div>
    </div>
  );
}

const Login: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { setAuth } = useContext(AuthContext);
  const reduceMotion = useReducedMotion();
  const [slide, setSlide] = useState(0);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const isInvestor = location.pathname.startsWith('/investor');
  const authRole = isInvestor ? 'investor' : 'user';
  const isSignup = location.search === '?signup';
  const mode = isSignup ? 'signup' : 'login';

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

  return (
    <div className="min-h-[100svh] bg-white grid grid-rows-[auto_1fr] lg:grid-rows-1 lg:grid-cols-2 text-gray-900 lg:p-4">
      <aside className="relative isolate flex flex-col justify-between items-start bg-[#080b14] text-white overflow-hidden lg:rounded-[26px] p-6 lg:p-12 xl:p-16">
        <motion.img key={slide} src={slides[slide].image} alt=""
          initial={{ opacity: reduceMotion ? 1 : 0.6 }} animate={{ opacity: 1 }}
          className="absolute inset-0 -z-20 h-full w-full object-cover object-[center_38%]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-transparent to-black/45" />
        <Brand />
        <div className="hidden lg:block w-full">
          <div aria-live="polite">
            <p className="font-display font-medium text-[clamp(2rem,3.25vw,4rem)] leading-[1.08] tracking-tight text-balance">
              {isInvestor && slide === 0 ? 'Find your next investment.' : slides[slide].title}
            </p>
            <p className="mt-4 text-base xl:text-lg leading-relaxed text-gray-200 max-w-md">
              {isInvestor ? ['Browse projects shared by founders and connect with the people building them.', 'Review each project’s business model and target market.', 'Express interest in a project to start a conversation with its founder.'][slide] : slides[slide].copy}
            </p>
          </div>
          <div className="flex justify-between items-center mt-8">
            <div className="flex gap-2">
              {slides.map((item, index) => (
                <button key={item.image} onClick={() => setSlide(index)} aria-label={'Slide ' + (index + 1)} aria-pressed={slide === index}
                  className="py-5 group">
                  <span className={`block h-1 w-10 rounded-full transition-colors ${index === slide ? 'bg-white' : 'bg-white/40 group-hover:bg-white/75'}`} />
                </button>
              ))}
            </div>
            <div className="flex gap-3">
              {[-1, 1].map(step => (
                <button key={step} aria-label={step < 0 ? 'Previous slide' : 'Next slide'}
                  onClick={() => setSlide((slide + step + slides.length) % slides.length)}
                  className="p-3 rounded-full border border-white/50 hover:bg-white/15 transition-colors">
                  {step < 0 ? <ArrowLeft size={18} /> : <ArrowRight size={18} />}
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>
      <div className="flex flex-col gap-8 px-6 py-7 sm:px-12 lg:py-8">
        <div className="flex justify-between text-sm text-gray-600">
          <Link to={isInvestor ? '/investor' : '/'} className="inline-flex items-center gap-2 hover:text-black"><ArrowLeft size={16} /> Back to home</Link>
          <Link to="/support" className="hover:text-black">Need help?</Link>
        </div>
        <div className="my-auto w-full max-w-[408px] mx-auto">
          <h1 className="font-semibold tracking-tight text-[32px] leading-tight">{isSignup ? 'Create an account' : 'Welcome back'}</h1>
          <p className="text-gray-600 mt-2">{isSignup ? 'Choose how you’ll use InceptIQ.' : 'Sign in to your InceptIQ account.'}</p>
          <nav aria-label="Account type" className="grid grid-cols-2 my-7 border-b border-gray-200">
            {[{ to: '/login', label: 'Founder', Icon: Rocket }, { to: '/investor/login', label: 'Investor', Icon: BriefcaseBusiness }].map(({ to, label, Icon }) => (
              <Link key={to} to={to + (isSignup ? '?signup' : '')} aria-current={location.pathname === to ? 'page' : undefined}
                className="inline-flex justify-center items-center gap-2 py-3 border-b-2 border-transparent text-gray-600 hover:text-black font-semibold text-sm aria-[current=page]:border-[#ea4335] aria-[current=page]:text-[#c12c21]">
                <Icon size={17} /> {label}
              </Link>
            ))}
          </nav>
          <form onSubmit={handleSubmit} className="space-y-5" onChange={() => setError(null)}>
            {isSignup && <div>
              <label htmlFor="full-name" className="block text-sm font-semibold mb-2">Full name</label>
              <div className="relative">
                <UserRound size={18} className={iconStyle} />
                <input id="full-name" autoComplete="name" className={fieldStyle} placeholder="Your full name" value={name} onChange={e => setName(e.target.value)} required />
              </div>
            </div>}
            <div>
              <label htmlFor="email" className="block text-sm font-semibold mb-2">Email address</label>
              <div className="relative">
                <Mail size={18} className={iconStyle} />
                <input id="email" type="email" autoComplete="username" className={fieldStyle} placeholder="you@company.com" value={email} onChange={e => setEmail(e.target.value)} required />
              </div>
            </div>
            <PasswordField key={mode} signup={isSignup} value={password} onChange={setPassword} />
            {isSignup && <PasswordField confirm signup value={confirmPassword} onChange={setConfirmPassword} />}
            {error && <p role="alert" className="flex gap-2 text-sm text-red-700"><AlertCircle size={18} className="shrink-0" />{error}</p>}
            <button disabled={isLoading} className="inline-flex items-center justify-center gap-2 w-full bg-[#ea4335] hover:bg-[#d93025] disabled:opacity-60 transition-colors text-white font-bold rounded-xl h-[52px] text-[19px]">
              {isLoading ? <><Loader2 className="animate-spin" size={18} /> Please wait…</> : <>{isSignup ? 'Create account' : 'Sign in'} <ArrowRight size={19} /></>}
            </button>
          </form>
          <p className="mt-6 text-center text-sm text-gray-600">
            {isSignup ? 'Already have an account? ' : 'Don’t have an account? '}
            <Link to={location.pathname + (isSignup ? '' : '?signup')} className={textLink} onClick={() => { setError(null); setConfirmPassword(''); setPassword(''); }}>
              {isSignup ? 'Sign in' : 'Sign up'}
            </Link>
          </p>
        </div>
        <div className="flex items-center justify-center gap-6 text-sm text-gray-500">
          <Link to="/privacy" className="hover:text-black">Privacy policy</Link>
          <Link to="/terms" className="hover:text-black">Terms of service</Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
