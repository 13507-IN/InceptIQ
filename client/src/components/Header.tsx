import React, { useContext, useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthContext } from '../contexts/AuthContext';
import { Menu, X, User, Bell, Handshake, Sparkles, Info, ArrowUpRight, ChevronDown, LogOut } from 'lucide-react';
import { useNotifications } from '../hooks/useNotifications';
import { apiService } from '../services/api';
import { AppNotification } from '../types';
import Brand from './Brand';

const founderLinks = [
  ['/founder', 'Dashboard'], ['/founder/analysis', 'New analysis'], ['/compare', 'Compare'],
  ['/competitors', 'Competitors'], ['/community', 'Community'], ['/hackathon', 'Hackathon']
];
const publicLinks = [
  ['/community', 'Community'], ['/pricing', 'Pricing'], ['/documentation', 'Docs'], ['/investor', 'For investors']
];
const investorLinks = [['/investor', 'Investor home'], ['/investor/projects', 'Projects']];

const notifTypeIcon = (type: string) => {
  switch (type) {
    case 'investor_interest': return <Handshake className="h-3.5 w-3.5 text-emerald-400" />;
    case 'founder_match': return <Sparkles className="h-3.5 w-3.5 text-sage-300" />;
    default: return <Info className="h-3.5 w-3.5 text-blue-400" />;
  }
};

type Panel = 'navigation' | 'account' | 'notifications';

const Header: React.FC = () => {
  const { user, setAuth } = useContext(AuthContext);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { unreadCount, clearUnread, requestSubscription, isSubscribed } = useNotifications();
  const [panel, setPanel] = useState<Panel | null>(null);
  const [recentNotifs, setRecentNotifs] = useState<AppNotification[]>([]);
  const [notice, setNotice] = useState('');
  const header = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const investor = user?.role === 'investor' || pathname === '/investor' || pathname.startsWith('/investor/');
  const links = investor ? investorLinks : user ? founderLinks : publicLinks;
  const login = investor ? '/investor/login' : '/login';
  const toggle = (name: Panel, button: HTMLButtonElement) => {
    trigger.current = button;
    setPanel(panel === name ? null : name);
  };

  useEffect(() => { setPanel(null); }, [pathname, user]);

  useEffect(() => {
    if (!panel) return;
    if (panel === 'navigation') header.current?.querySelector<HTMLElement>('nav a')?.focus();
    const dismiss = (event: Event) => {
      if (!header.current?.contains(event.target as Node)) setPanel(null);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPanel(null);
        trigger.current?.focus();
      }
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, [panel]);

  useEffect(() => {
    if (user && !isSubscribed) requestSubscription().catch(() => {});
  }, [user, isSubscribed, requestSubscription]);

  useEffect(() => {
    if (panel !== 'notifications' || !user) return;
    let active = true;
    setNotice('Loading notifications…');
    apiService.listNotifications(5).then(items => {
      if (!active) return;
      setRecentNotifs(items);
      setNotice(items.length ? '' : 'No notifications yet');
    }).catch(() => { if (active) setNotice('Couldn’t load notifications. Try opening this menu again.'); });
    return () => { active = false; };
  }, [panel, user]);

  const popover = 'absolute top-full mt-2 bg-[#111b36] shadow-xl rounded-xl border border-white/10 overflow-auto max-h-[75dvh]';
  return (
    <header ref={header} className="sticky top-0 z-50 border-b border-white/10 bg-ink-900 text-sand-100">
      <div className="relative mx-auto max-w-7xl px-4 sm:px-8 flex items-center justify-between gap-4 h-16">
        <Brand to={investor ? '/investor' : '/'} />
        <nav aria-label="Main" className={`lg:flex lg:items-stretch lg:gap-6 lg:h-full text-sm font-medium ${panel === 'navigation' ? popover + ' inset-x-4 p-3 lg:static lg:p-0 lg:m-0 lg:bg-transparent lg:shadow-none lg:border-none' : 'hidden'}`}>
          {links.map(([to, label]) => {
            const selected = pathname === to || (to === '/founder/analysis' && pathname === '/analysis');
            return <Link key={to} to={to} aria-current={selected ? 'page' : undefined} onClick={() => setPanel(null)}
              className={`flex items-center min-h-11 px-2 lg:px-0 border-b transition-colors hover:text-white ${selected ? 'text-sand-50 border-sage-400' : 'border-transparent text-sand-400 hover:border-sand-400'}`}>
              {label}
            </Link>;
          })}
          {!user && <Link to={investor ? '/login' : '/investor/login'} className="lg:hidden flex items-center min-h-11 px-2 text-sage-300">{investor ? 'Founder login' : 'Investor login'}</Link>}
        </nav>
        <div className="flex items-center gap-1 sm:gap-3">
          {user ? (
            <>
              <button aria-label="Notifications" aria-expanded={panel === 'notifications'} onClick={e => toggle('notifications', e.currentTarget)}
                className="relative p-2.5 text-sand-300 hover:text-white">
                <Bell size={20} />
                {unreadCount > 0 && <span className="absolute -top-0.5 right-0 text-xs font-bold rounded-full bg-sage-300 text-ink-900 min-w-4">{unreadCount > 9 ? '9+' : unreadCount}</span>}
              </button>
              {panel === 'notifications' && (
                <div className={`${popover} right-4 sm:right-8 w-[min(23rem,calc(100%-2rem))]`}>
                  <div className="p-4 border-b border-white/10 flex flex-wrap items-center gap-3 text-xs">
                    <h2 className="text-base font-medium mr-auto">Notifications</h2>
                    {unreadCount > 0 && <button className="text-sage-300" onClick={() => {
                      clearUnread();
                      setRecentNotifs(items => items.map(n => ({ ...n, read: true })));
                    }}>Mark all read</button>}
                    {user.role !== 'investor' && <Link className="text-sage-300" to="/notifications" onClick={() => setPanel(null)}>View all</Link>}
                  </div>
                  {notice ? <p role="status" className="p-5 text-sm text-sand-400">{notice}</p> : recentNotifs.map(n => (
                    <button key={n.id} onClick={() => {
                      if (!n.read) apiService.markNotificationAsRead(n.id).catch(() => {});
                      setPanel(null);
                      if (n.data?.url) navigate(n.data.url);
                    }} className={`p-4 flex items-start gap-3 w-full text-left hover:bg-white/5 ${n.read ? 'text-sand-400' : 'bg-sage-500/10'}`}>
                      <span className="mt-1">{notifTypeIcon(n.type)}</span>
                      <span className="text-sm">{n.title}<span className="block text-xs text-sand-400 mt-1">{n.body}</span></span>
                    </button>
                  ))}
                </div>
              )}
              <button aria-label="Account menu" aria-expanded={panel === 'account'} onClick={e => toggle('account', e.currentTarget)} className="flex items-center gap-2 py-1 px-1">
                <span className="grid place-items-center w-8 h-8 rounded-full bg-sand-200 text-ink-900 font-semibold uppercase">{(user.name || user.email).charAt(0)}</span>
                <ChevronDown size={15} className="hidden sm:block" />
              </button>
              {panel === 'account' && (
                <div className={`${popover} right-4 sm:right-8 w-64 p-2 text-sm`}>
                  <p className="px-3 py-3 break-all text-sand-400 border-b border-white/10">{user.email}</p>
                  {user.role !== 'investor' && <Link onClick={() => setPanel(null)} to="/profile" className="flex items-center gap-3 p-3 hover:bg-white/5"><User size={16} /> Profile</Link>}
                  <button className="w-full flex items-center gap-3 p-3 hover:bg-white/5" onClick={() => { setAuth(null); navigate('/'); }}><LogOut size={16} /> Log out</button>
                </div>
              )}
            </>
          ) : (
            <>
              <Link className="hidden sm:inline-flex text-sm hover:text-white py-3 mr-2" to={investor ? '/login' : '/investor/login'}>{investor ? 'Founder login' : 'Investor login'}</Link>
              <Link to={login} className="inline-flex items-center gap-2 bg-sage-400 hover:bg-sage-300 text-ink-900 text-sm font-semibold py-2.5 px-4 rounded-full transition-colors">
                Sign in <ArrowUpRight size={16} className="hidden sm:block" />
              </Link>
            </>
          )}
          <button className="lg:hidden p-2.5 -mr-2" aria-label="Toggle navigation menu" aria-expanded={panel === 'navigation'} onClick={e => toggle('navigation', e.currentTarget)}>
            {panel === 'navigation' ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
