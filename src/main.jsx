import React, { useEffect, useRef, useState } from 'react';

import { createRoot } from 'react-dom/client';
import {
  Activity, Moon, Sun, RefreshCw, ArrowRight, ArrowUpRight, CheckCircle2,
  ChevronRight, CircleAlert, CircleHelp, Clock3, CreditCard, Copy, Eye, EyeOff,
  Headphones, Home, LockKeyhole,
  Menu, MessageCircle, Plus, Settings2, ShieldCheck, Wallet, X, UserRound, ChartNoAxesCombined, Mail
} from 'lucide-react';
import './styles.css';
import './update.css';
import './dark-mode.css';
import './mobile-polish.css';
import './demo-nav.css';
import './auth.css';

const API_BASE_URL = (window.ADSPLUS_CONFIG?.apiBaseUrl || 'https://api.adsplusprof.me').replace(/\/$/, '');
const AUTH_URL = API_BASE_URL + '/api/auth';

function milliPaiseToPaise(value) {
  try { return (BigInt(value || '0') / 1000n).toString(); } catch { return '0'; }
}
function formatINRFromPaise(value) {
  if (value === null || value === undefined || value === '' || !Number.isFinite(Number(value))) return '—';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2
  }).format(Number(value) / 100);
}

function formatDateTime(value) {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  }).format(date);
}



const NAV = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'earnings', label: 'Earnings', icon: ChartNoAxesCombined },
  { id: 'wallet', label: 'Wallet', icon: Wallet },
  { id: 'profile', label: 'Profile', icon: UserRound },
];

function popTab(button) {
  if (!button || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const el = button.querySelector('[data-nav-content]') || button;
  if (typeof el.animate !== 'function') return;
  el.getAnimations?.().forEach((animation) => animation.cancel());
  const motion = {
    home: [
      { transform: 'translateY(0) scale(1)' },
      { transform: 'translateY(-3px) scale(1.12)', offset: .4 },
      { transform: 'translateY(0) scale(1)' }
    ],
    earnings: [
      { transform: 'rotate(0) scale(1)' },
      { transform: 'rotate(-16deg) scale(1.15)', offset: .45 },
      { transform: 'rotate(0) scale(1)' }
    ],
    wallet: [
      { transform: 'scale(1)' },
      { transform: 'scale(1.26)', offset: .35 },
      { transform: 'scale(.92)', offset: .65 },
      { transform: 'scale(1)' }
    ],
    profile: [
      { transform: 'scaleY(1)' },
      { transform: 'scaleY(1.22)', offset: .5 },
      { transform: 'scaleY(1)' }
    ]
  };
  el.animate(motion[button.dataset.mobileNavId] || motion.home, {
    duration: 420,
    easing: 'cubic-bezier(.34,1.3,.64,1)'
  });
}


function App() {
  const [page, setPage] = useState('home');
  const [darkMode, setDarkMode] = useState(() => { try { return window.localStorage.getItem('adsplus.theme') === 'dark'; } catch { return false; } });
  const [showBalances, setShowBalances] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [dashboard, setDashboard] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [backendState, setBackendState] = useState({ status: 'checking', message: 'Loading your Ads+ account…' });
  const [sessionUser, setSessionUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [authNotice, setAuthNotice] = useState('');
  const authUser = sessionUser || {};
  const mobileTabbarRef = useRef(null);
  const mobileTabbarPillRef = useRef(null);
  const previousMobileNavPositionRef = useRef(null);

  const notify = (message) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 3600);
  };
  const navigate = (target) => {
    if (target !== page) {
      window.history.pushState(
        { ...(window.history.state || {}), adsPlusPage: target },
        '',
        window.location.pathname + window.location.search
      );
    }
    setPage(target);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const refreshData = () => setRefreshKey((v) => v + 1);

  useEffect(() => {
    // Keep the selected page in each browser-history entry so Android/browser
    // Back returns to the previous tab instead of always jumping Home.
    window.history.replaceState(
      { ...(window.history.state || {}), adsPlusPage: page },
      '',
      window.location.href
    );
    const onPopState = (event) => {
      const previousPage = event.state?.adsPlusPage;
      const knownPages = ['home', 'earnings', 'wallet', 'profile', 'help'];
      setPage(knownPages.includes(previousPage) ? previousPage : 'home');
      setMenuOpen(false);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // One persistent pill travels between tabs and stretches briefly mid-flight.
  // This also follows browser/Android Back because it is driven by page state.
  useEffect(() => {
    const nav = mobileTabbarRef.current;
    const pill = mobileTabbarPillRef.current;
    if (!nav || !pill) return;

    const findActiveButton = () => [...nav.querySelectorAll('[data-mobile-nav-id]')]
      .find((button) => button.dataset.mobileNavId === page);
    const activeButton = findActiveButton();

    const dockPalettes = [
      ['linear-gradient(135deg, #0284c7, #2563eb)', 'rgba(37, 99, 235, .42)'],
      ['linear-gradient(135deg, #ea580c, #f97316)', 'rgba(249, 115, 22, .38)'],
      ['linear-gradient(135deg, #e11d48, #f43f5e)', 'rgba(225, 29, 72, .36)'],
      ['linear-gradient(135deg, #059669, #10b981)', 'rgba(16, 185, 129, .35)']
    ];
    const activeIndex = Math.max(0, NAV.findIndex((item) => item.id === page));
    const palette = dockPalettes[activeIndex % dockPalettes.length];
    pill.style.background = palette[0];
    pill.style.boxShadow = '0 8px 24px -10px ' + palette[1] + ', inset 0 1px 2px rgba(255,255,255,.42)';

    if (!activeButton) {
      pill.getAnimations?.().forEach((animation) => animation.cancel());
      pill.style.opacity = '0';
      previousMobileNavPositionRef.current = null;
      return;
    }

    const navRect = nav.getBoundingClientRect();
    const buttonRect = activeButton.getBoundingClientRect();
    const target = {
      page,
      x: buttonRect.left - navRect.left - nav.clientLeft,
      width: buttonRect.width
    };
    const previous = previousMobileNavPositionRef.current;
    pill.style.opacity = '1';

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (previous && previous.page !== page && !reduceMotion && typeof pill.animate === 'function') {
      const middleX = (previous.x + target.x) / 2;
      const middleWidth = (previous.width + target.width) / 2;
      try {
        const animation = pill.animate([
          { transform: `translateX(${previous.x}px) scaleX(1) scaleY(1)`, width: `${previous.width}px` },
          { offset: 0.38, transform: `translateX(${middleX}px) scaleX(1.16) scaleY(.88)`, width: `${middleWidth}px` },
          { offset: 0.72, transform: `translateX(${target.x}px) scaleX(.94) scaleY(1.06)`, width: `${target.width}px` },
          { transform: `translateX(${target.x}px) scaleX(1) scaleY(1)`, width: `${target.width}px` }
        ], {
          duration: 560,
          easing: 'cubic-bezier(.22, 1, .36, 1)',
          fill: 'both'
        });
        animation.onfinish = () => {
          pill.style.width = `${target.width}px`;
          pill.style.transform = `translateX(${target.x}px)`;
          animation.cancel();
        };
      } catch {
        pill.style.width = `${target.width}px`;
        pill.style.transform = `translateX(${target.x}px)`;
      }
    } else {
      pill.style.width = `${target.width}px`;
      pill.style.transform = `translateX(${target.x}px)`;
    }

    previousMobileNavPositionRef.current = target;

    const syncPillToViewport = () => {
      const resizedButton = findActiveButton();
      if (!resizedButton) return;
      const resizedNavRect = nav.getBoundingClientRect();
      const resizedButtonRect = resizedButton.getBoundingClientRect();
      const resizedTarget = {
        page,
        x: resizedButtonRect.left - resizedNavRect.left - nav.clientLeft,
        width: resizedButtonRect.width
      };
      pill.getAnimations?.().forEach((item) => item.cancel());
      pill.style.width = `${resizedTarget.width}px`;
      pill.style.transform = `translateX(${resizedTarget.x}px)`;
      previousMobileNavPositionRef.current = resizedTarget;
    };
    window.addEventListener('resize', syncPillToViewport);
    window.addEventListener('orientationchange', syncPillToViewport);
    return () => {
      window.removeEventListener('resize', syncPillToViewport);
      window.removeEventListener('orientationchange', syncPillToViewport);
    };
  }, [page]);


  useEffect(() => {
    let active = true;

    const jsonRequest = async (path) => {
      const response = await fetch(API_BASE_URL + path, {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
        headers: { Accept: 'application/json' }
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const detail = typeof data.error === 'string' ? data.error : data.message;
        throw new Error(detail || 'Ads+ account request failed (' + response.status + ').');
      }
      return data;
    };

    const restoreAccount = async () => {
      setAuthChecking(true);
      setBackendState({ status: 'checking', message: 'Checking your Ads+ session…' });
      try {
        const session = await jsonRequest('/api/auth/get-session');
        if (!session?.user) {
          if (active) {
            setSessionUser(null);
            setDashboard(null);
            setBackendState({ status: 'disconnected', message: 'Sign in to connect your account.' });
          }
          return;
        }

        if (active) setSessionUser(session.user);
        const [earningsData, historyData, payoutData] = await Promise.all([
          jsonRequest('/v1/me/earnings'),
          jsonRequest('/v1/me/earnings/history?limit=50&offset=0'),
          jsonRequest('/v1/payouts?limit=50&offset=0')
        ]);

        const history = (Array.isArray(historyData.items) ? historyData.items : []).map((item) => {
          const kind = item.kind === 'payout' ? 'payout' : 'reward';
          const label = kind === 'payout' ? 'Payout request' : 'Verified ad reward';
          return {
            ...item,
            type: kind,
            label,
            description: label,
            amount_paise: milliPaiseToPaise(item.amount_milli_paise),
            created_at: item.occurred_at || item.created_at
          };
        });
        const payouts = (Array.isArray(payoutData.items) ? payoutData.items : []).map((item) => ({
          ...item,
          type: 'payout',
          label: 'Payout request',
          description: 'Payout request'
        }));
        const pendingMilli = BigInt(earningsData.pending_rewards_milli_paise || '0');
        const creditedMilli = BigInt(earningsData.credited_rewards_milli_paise || '0');

        if (active) {
          setDashboard({
            user: {
              id: session.user.id,
              email: session.user.email,
              display_name: session.user.name || session.user.email
            },
            wallet: {
              available_paise: milliPaiseToPaise(earningsData.wallet_balance_milli_paise),
              pending_paise: milliPaiseToPaise(pendingMilli.toString()),
              total_earned_paise: milliPaiseToPaise((pendingMilli + creditedMilli).toString())
            },
            services: { payout_enabled: false },
            recent_activity: history,
            reward_ledger: history.filter((item) => item.kind === 'reward'),
            withdrawals: payouts,
            earnings: earningsData
          });
          setBackendState({ status: 'connected', message: 'Live Ads+ account connected.' });
        }
      } catch (error) {
        if (active) {
          setDashboard(null);
          setBackendState({ status: 'error', message: error?.message || 'Could not load Ads+ account data.' });
          setAuthNotice(error?.message || 'Could not connect to Ads+ right now.');
        }
      } finally {
        if (active) setAuthChecking(false);
      }
    };

    restoreAccount();
    return () => { active = false; };
  }, [refreshKey]);

  const handleSignOut = async () => {
    try {
      await fetch(AUTH_URL + '/sign-out', {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store'
      });
    } catch (error) {
      console.warn('Ads+ sign-out request failed:', error);
    }
    setSessionUser(null);
    setDashboard(null);
    setAuthNotice('');
    setBackendState({ status: 'disconnected', message: 'You are signed out.' });
  };

  const requestWithdrawal = async ({ amount, upiId }) => {
    const amountText = String(amount ?? '').trim();
    if (!/^\d+(?:\.\d{1,2})?$/.test(amountText)) throw new Error('Enter an amount with up to 2 decimal places.');
    const [whole, fraction = ''] = amountText.split('.');
    const paise = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'));
    if (paise < 2000n) throw new Error('Minimum payout is ₹20.');
    if (!upiId || !upiId.trim()) throw new Error('Enter your UPI ID.');
    const response = await fetch(API_BASE_URL + '/v1/payouts', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': window.crypto.randomUUID()
      },
      body: JSON.stringify({ amount_paise: paise.toString(), upi_id: upiId.trim() })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'Payout request could not be submitted.');
    setRefreshKey((value) => value + 1);
    return { message: 'Payout request recorded. Payment still requires Ads+ review.' };
  };

  const profile = dashboard?.user || dashboard?.profile || sessionUser || {};
  const navItems = NAV;
  if (authChecking) return <AuthLoadingScreen />;
  if (!sessionUser) return <AuthScreen
    apiBaseUrl={API_BASE_URL}
    notice={authNotice}
    onAuthenticated={() => {
      setAuthNotice('');
      setAuthChecking(true);
      setRefreshKey((value) => value + 1);
    }}
  />;
  return <div className={`app-shell ${darkMode ? 'theme-dark' : 'theme-light'}`}>
    <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
      <button className="brand" onClick={() => navigate('home')} aria-label="Ads+ home">
        <span className="brand-mark adsplus-brand-mark"><img className="adsplus-logo-image adsplus-logo-light" src="/logo-black.png" alt="Ads+ logo" onError={(event) => { event.currentTarget.style.display = 'none'; event.currentTarget.parentElement?.classList.add('logo-missing'); }} /><img className="adsplus-logo-image adsplus-logo-dark" src="/logo-white.png" alt="" aria-hidden="true" onError={(event) => { event.currentTarget.style.display = 'none'; event.currentTarget.parentElement?.classList.add('logo-missing'); }} /><span className="brand-logo-fallback">A<span>+</span></span></span>
        <span className="brand-copy"><strong>Ads<span>+</span></strong></span>
      </button>
      
      <nav className="side-nav" aria-label="Main navigation">{navItems.map((item) => {
        const Icon = item.icon;
        return <button key={item.id} className={`nav-item ${page === item.id ? 'selected' : ''}`} onClick={() => navigate(item.id)}><Icon size={18} /><span>{item.label}</span>{page === item.id && <span className="nav-dot" />}</button>;
      })}</nav>
      <div className="sidebar-spacer" />
      <button className="text-link sidebar-help-link" onClick={() => navigate('help')}><Headphones size={16} /> Help centre</button>
      <div className="side-user"><div className="avatar">{String(authUser.name || profile.display_name || profile.name || 'A').slice(0,1).toUpperCase()}</div><div className="side-user-copy"><strong>{authUser?.name || profile.display_name || profile.name || 'Ads+ account'}</strong><small>{profile.email || (backendState.status === 'connected' ? 'Connected' : 'Not connected')}</small></div><button className="icon-quiet" onClick={() => navigate('profile')} aria-label="Open profile"><ChevronRight size={16} /></button></div>
    </aside>
    {menuOpen && <button className="scrim" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
    <div className="main-column">
      <header className="topbar"><div className="topbar-left"><button className="mobile-menu icon-quiet" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Close menu' : 'Open menu'}>{menuOpen ? <X size={21} /> : <Menu size={21} />}</button><div className="breadcrumb"><strong>{pageLabel(page)}</strong></div><span className="demo-pill"><span className="demo-dot" /> LIVE ACCOUNT</span></div><div className="topbar-actions"><button type="button" className={`theme-toggle ${darkMode ? 'is-dark' : 'is-light'}`} role="switch" aria-checked={darkMode} aria-label={darkMode ? 'Turn dark mode off' : 'Turn dark mode on'} title={darkMode ? 'Dark mode: on' : 'Dark mode: off'} onClick={() => setDarkMode((value) => !value)}><span className="theme-toggle-icon">{darkMode ? <Sun size={17} /> : <Moon size={17} />}</span><span className="theme-toggle-label">Dark mode</span><span className="theme-switch-track"><span className="theme-switch-thumb" /></span></button><button type="button" className={`refresh-btn icon-quiet ${backendState.status === 'checking' ? 'is-refreshing' : ''}`} aria-label="Refresh account information" title="Refresh account information" onClick={refreshData}><RefreshCw size={18} /></button><button className="top-avatar" onClick={() => navigate('profile')} aria-label="Your profile">{String(profile.display_name || profile.name || 'A').slice(0,1).toUpperCase()}</button></div></header>
      <main className="page-content">
        {page === 'home' && <HomePage navigate={navigate} dashboard={dashboard} backendState={backendState} showBalances={showBalances} setShowBalances={setShowBalances} />}
        {page === 'earnings' && <EarningsPage navigate={navigate} dashboard={dashboard} backendState={backendState} />}
        {page === 'wallet' && <WalletPage notify={notify} dashboard={dashboard} backendState={backendState} onWithdraw={requestWithdrawal} showBalances={showBalances} setShowBalances={setShowBalances} />}
        {page === 'profile' && <ProfilePage navigate={navigate} notify={notify} dashboard={dashboard} backendState={backendState} sessionUser={sessionUser} onSignOut={handleSignOut} />}
        {page === 'help' && <HelpPage notify={notify} />}
      </main>
      
    </div>
    <nav ref={mobileTabbarRef} className="mobile-tabbar" aria-label="Mobile navigation">
      <span ref={mobileTabbarPillRef} className="mobile-tabbar-indicator" aria-hidden="true" />
      {NAV.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.id}
            type="button"
            data-mobile-nav-id={item.id}
            aria-current={page === item.id ? 'page' : undefined}
            className={page === item.id ? 'current' : ''}
            onClick={(event) => {
              popTab(event.currentTarget);
              navigate(item.id);
            }}
          >
            <span className="mobile-tab-content" data-nav-content>
              <Icon size={19} />
              <span>{item.label}</span>
            </span>
          </button>
        );
      })}
    </nav>
    <FeedbackWidget />
    {toast && <div className="toast" role="status"><CheckCircle2 size={17} />{toast}</div>}
  </div>;
}


function AuthLoadingScreen() {
  return <main className="auth-screen">
    <section className="auth-card auth-loading" role="status" aria-live="polite">
      <div className="auth-brand"><span className="auth-brand-mark">A<span>+</span></span><span>Ads+</span></div>
      <div className="auth-spinner" aria-hidden="true"></div>
      <h1>Checking your Ads+ account</h1>
      <p>Your secure session is being verified.</p>
    </section>
  </main>;
}

function AuthScreen({ apiBaseUrl, notice, onAuthenticated }) {
  const [mode, setMode] = useState('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [accepted, setAccepted] = useState(false);
  const [totpCode, setTotpCode] = useState('');
  const [needsTotp, setNeedsTotp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(notice || '');
  const [isError, setIsError] = useState(Boolean(notice));

  const requestAuth = async (path, payload = {}) => {
    const response = await fetch(apiBaseUrl.replace(/\/$/, '') + '/api/auth/' + path, {
      method: 'POST',
      credentials: 'include',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.error) {
      const detail = typeof data.error === 'string' ? data.error : data.message;
      throw new Error(detail || 'Authentication failed (' + response.status + ').');
    }
    return data;
  };

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    setMessage('');
    setIsError(false);
    if (needsTotp) {
      if (!/^\d{6,8}$/.test(totpCode.trim())) {
        setMessage('Enter the 6–8 digit code from your authenticator app.');
        setIsError(true);
        return;
      }
      try {
        setBusy(true);
        await requestAuth('two-factor/verify-totp', { code: totpCode.trim(), trustDevice: rememberMe });
        onAuthenticated();
      } catch (error) {
        setMessage(error.message || 'Two-step verification failed.');
        setIsError(true);
      } finally { setBusy(false); }
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setMessage('Enter a valid email address.');
      setIsError(true);
      return;
    }
    if (password.length < 10) {
      setMessage('Password must be at least 10 characters.');
      setIsError(true);
      return;
    }
    if (mode === 'signup') {
      if (name.trim().length < 2) {
        setMessage('Enter your full name.');
        setIsError(true);
        return;
      }
      if (password !== confirmPassword) {
        setMessage('Passwords do not match.');
        setIsError(true);
        return;
      }
      if (!accepted) {
        setMessage('Accept the Privacy Policy and Terms & Conditions to create an account.');
        setIsError(true);
        return;
      }
    }

    try {
      setBusy(true);
      if (mode === 'signup') {
        await requestAuth('sign-up/email', {
          name: name.trim(),
          email: email.trim(),
          password,
          callbackURL: window.location.origin + window.location.pathname
        });
        setMode('signin');
        setPassword('');
        setConfirmPassword('');
        setAccepted(false);
        setMessage('Account request received. Check your email and verify it before signing in.');
        setIsError(false);
      } else {
        const result = await requestAuth('sign-in/email', {
          email: email.trim(),
          password,
          rememberMe
        });
        if (result.twoFactorRedirect) {
          setNeedsTotp(true);
          setMessage('Two-step verification is enabled for this account. Enter your authenticator code.');
          setIsError(false);
        } else {
          onAuthenticated();
        }
      }
    } catch (error) {
      setMessage(error.message || 'Sign-in failed. Please try again.');
      setIsError(true);
    } finally { setBusy(false); }
  };

  const googleSignIn = async () => {
    if (busy) return;
    setMessage('');
    setIsError(false);
    try {
      setBusy(true);
      const result = await requestAuth('sign-in/social', {
        provider: 'google',
        callbackURL: window.location.origin + window.location.pathname
      });
      const redirect = result.url || result.redirect;
      if (!redirect) throw new Error('Google sign-in did not return a redirect URL.');
      window.location.assign(redirect);
    } catch (error) {
      setBusy(false);
      setMessage(error.message || 'Google sign-in is unavailable right now.');
      setIsError(true);
    }
  };

  return <main className="auth-screen">
    <section className="auth-card">
      <div className="auth-brand"><span className="auth-brand-mark">A<span>+</span></span><span>Ads+</span></div>
      {needsTotp ? <>
        <p className="auth-eyebrow">ACCOUNT SECURITY</p>
        <h1>Verify it's you.</h1>
        <p className="auth-subtitle">Enter the code from your authenticator app to finish signing in.</p>
      </> : <>
        <p className="auth-eyebrow">YOUR ADS+ ACCOUNT</p>
        <h1>{mode === 'signup' ? 'Create your account.' : 'Welcome back.'}</h1>
        <p className="auth-subtitle">{mode === 'signup' ? 'Create one secure account for your Ads+ earnings and wallet.' : 'Sign in to view your verified earnings, wallet and account activity.'}</p>
      </>}
      <form className="auth-form" onSubmit={submit}>
        {needsTotp ? <label>Authenticator code
          <input value={totpCode} onChange={event => setTotpCode(event.target.value.replace(/\D/g, '').slice(0, 8))} inputMode="numeric" autoComplete="one-time-code" placeholder="123456" required />
        </label> : <>
          {mode === 'signup' && <label>Full name
            <input value={name} onChange={event => setName(event.target.value)} autoComplete="name" maxLength={80} placeholder="Your full name" required />
          </label>}
          <label>Email address
            <input type="email" value={email} onChange={event => setEmail(event.target.value)} autoComplete="email" placeholder="you@example.com" required />
          </label>
          <label>Password
            <input type="password" value={password} onChange={event => setPassword(event.target.value)} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={10} maxLength={128} placeholder="At least 10 characters" required />
          </label>
          {mode === 'signup' && <label>Confirm password
            <input type="password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} autoComplete="new-password" minLength={10} placeholder="Re-enter your password" required />
          </label>}
          {mode === 'signup' ? <label className="auth-consent">
            <input type="checkbox" checked={accepted} onChange={event => setAccepted(event.target.checked)} />
            <span>I agree to the <a href="https://policy.adsplusprof.me/privacy.html" target="_blank" rel="noopener noreferrer">Privacy Policy</a> and <a href="https://policy.adsplusprof.me/terms.html" target="_blank" rel="noopener noreferrer">Terms &amp; Conditions</a>.</span>
          </label> : <label className="auth-remember">
            <input type="checkbox" checked={rememberMe} onChange={event => setRememberMe(event.target.checked)} />
            <span>Keep me signed in</span>
          </label>}
        </>}
        {message && <p className={isError ? 'auth-message is-error' : 'auth-message'} role="status">{message}</p>}
        <button className="auth-submit" type="submit" disabled={busy}>
          {busy ? 'Please wait…' : needsTotp ? 'Verify and continue' : mode === 'signup' ? 'Create account' : 'Sign in'}
        </button>
        {needsTotp && <button className="auth-text-button" type="button" onClick={() => { setNeedsTotp(false); setTotpCode(''); setMessage(''); }}>Back to sign in</button>}
      </form>
      {!needsTotp && <>
        <div className="auth-divider"><span>or continue with</span></div>
        <button className="auth-google" type="button" onClick={googleSignIn} disabled={busy}>
          <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" transform="translate(0 5)"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.72 7.18l7.64 5.93c4.46-4.12 7.12-10.2 7.12-17.58Z"/><path fill="#FBBC05" d="M10.54 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.75-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.54 2.56 10.78l7.98-6.19Z" transform="translate(0 5)"/><path fill="#34A853" d="M24 48c6.47 0 11.91-2.13 15.87-5.87l-7.64-5.93c-2.12 1.42-4.83 2.27-8.23 2.27-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" transform="translate(0 -5)"/></svg>
          <span>Continue with Google</span>
        </button>
        <p className="auth-mode-switch">
          {mode === 'signup' ? 'Already have an account?' : "Don't have an account?"}
          <button type="button" className="auth-text-button" onClick={() => { setMode(mode === 'signup' ? 'signin' : 'signup'); setMessage(''); setIsError(false); }}>
            {mode === 'signup' ? 'Sign in' : 'Create account'}
          </button>
        </p>
      </>}
      <p className="auth-footnote">Your Ads+ login is shared securely with Ads+ Studio.</p>
    </section>
  </main>;
}

function pageLabel(page) { return ({ home: 'Overview', earnings: 'Earnings', wallet: 'Wallet', profile: 'Profile', help: 'Help centre' })[page] || 'Overview'; }
function PageHeading({ title, subtitle, action }) { return <div className="page-heading"><div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>{action && <div className="heading-action">{action}</div>}</div>; }
function SweetEmptyBox({ icon: Icon = Activity, title }) {
  return <div className="sweet-empty-box" role="status">
    <span className="sweet-empty-icon"><Icon size={20} /></span>
    <strong>{title}</strong>
  </div>;
}

function ActivityList({ items, emptyTitle }) {
  if (!Array.isArray(items) || items.length === 0) return <SweetEmptyBox title={emptyTitle} />;
  return <div className="activity-list">{items.map((item, index) => <div className="activity-row" key={item.id || `${item.created_at || 'event'}-${index}`}><span className="activity-icon"><Activity size={16} /></span><div className="activity-copy"><strong>{item.label || item.description || item.type || 'Verified Ads+ activity'}</strong><small>{formatDateTime(item.created_at || item.createdAt)}</small></div><strong className="activity-amount">{formatINRFromPaise(item.amount_paise)}</strong></div>)}</div>;
}
function countLabel(value) { return value === null || value === undefined || !Number.isFinite(Number(value)) ? '—' : new Intl.NumberFormat('en-IN').format(Number(value)); }

function HomePage({ navigate, dashboard, backendState, showBalances, setShowBalances }) {
  const connected = backendState.status === 'connected' && Boolean(dashboard);
  const wallet = dashboard?.wallet || {};
  const activity = Array.isArray(dashboard?.recent_activity) ? dashboard.recent_activity : [];
  return <>
    <PageHeading
      title="Welcome to Ads+."
      subtitle="Your verified Ads+ account, earnings and activity."
      action={<span className="profile-status"><span className={`status-point ${connected ? 'status-point-on' : ''}`} /> Demo preview</span>}
    />
    <section className="wallet-hero">
      <div className="wallet-hero-top"><span className="hero-kicker"><Wallet size={15} /> AVAILABLE BALANCE</span><button type="button" className="balance-visibility-toggle hero-eye" onClick={() => setShowBalances(value => !value)} aria-label={showBalances ? 'Hide balances' : 'Show balances'} aria-pressed={!showBalances} title={showBalances ? 'Hide balances' : 'Show balances'}>{showBalances ? <Eye size={17} /> : <EyeOff size={17} />}</button></div>
      <div className="hero-amount">{showBalances ? formatINRFromPaise(connected ? wallet.available_paise : undefined) : '••••••'}</div>
      <div className="hero-under">{connected ? 'Available balance' : 'Sign in to view your available balance'}</div>
      <div className="hero-rule" />
      <div className="hero-bottom">
        <div><small>Total earned</small><strong>{showBalances ? formatINRFromPaise(connected ? wallet.total_earned_paise : undefined) : '••••••'}</strong></div>
        <div><small>Pending rewards</small><strong>{showBalances ? formatINRFromPaise(connected ? wallet.pending_paise : undefined) : '••••••'}</strong></div>
        <button className="hero-button" onClick={() => navigate('wallet')}>Wallet <ArrowUpRight size={16} /></button>
      </div>
      <div className="hero-glow hero-glow-one" /><div className="hero-glow hero-glow-two" />
    </section>
    <section className="section-card">
      <div className="section-header">
        <div><h2>Recent activity</h2></div>
        <button className="text-link" onClick={() => navigate('earnings')}>See all <ArrowRight size={14} /></button>
      </div>
      <ActivityList
        items={connected ? activity.slice(0, 8) : []}
        emptyTitle="No recent activity"
      />
    </section>
    <SweetEmptyBox title="Your Ads+ account is protected" icon={ShieldCheck} />
  </>;
}

function EarningsPage({ navigate, dashboard, backendState }) {
  const connected = backendState.status === 'connected' && Boolean(dashboard);
  const wallet = dashboard?.wallet || {};
  const records = Array.isArray(dashboard?.reward_ledger) ? dashboard.reward_ledger : (Array.isArray(dashboard?.recent_activity) ? dashboard.recent_activity : []);
  return <><PageHeading title="Earnings" subtitle={connected ? 'Your verified rewards and their status.' : 'Sign in to view your verified earnings.'} /><div className="earnings-summary-grid"><SummaryCard label="Total earnings" value={formatINRFromPaise(connected ? wallet.total_earned_paise : undefined)} note="Total earned" icon={ChartNoAxesCombined} tone="brown" /><SummaryCard label="Available" value={formatINRFromPaise(connected ? wallet.available_paise : undefined)} note="Withdrawable balance" icon={Wallet} tone="lavender" /><SummaryCard label="Pending" value={formatINRFromPaise(connected ? wallet.pending_paise : undefined)} note="Pending rewards" icon={Clock3} tone="platinum" /></div><section className="section-card earnings-chart-card"><div className="section-header"><div><h2>Reward activity</h2></div></div><ActivityList items={connected ? records.slice(0, 8) : []} emptyTitle="No earnings yet" /></section><section className="section-card"><div className="section-header"><div><h2>Reward history</h2></div><span className="record-count">{connected ? `${records.length} records` : '0 records'}</span></div>{connected && records.length > 0 ? <><div className="ledger-header"><span>ACTIVITY</span><span>DATE</span><span>STATUS</span><span>AMOUNT</span></div>{records.map((item, index) => <div className="ledger-row" key={item.id || `${item.created_at || 'record'}-${index}`}><div className="ledger-activity"><span className="activity-icon"><Activity size={15} /></span><div><strong>{item.label || item.description || item.type || 'Reward event'}</strong><small>{item.reference || item.id || 'Ads+ record'}</small></div></div><span className="ledger-date">{formatDateTime(item.created_at)}</span><span><em className="status-tag">{item.status || 'verified'}</em></span><strong className="ledger-amount">{formatINRFromPaise(item.amount_paise)}</strong></div>)}</> : <SweetEmptyBox title="No reward history" icon={ChartNoAxesCombined} />}</section><SweetEmptyBox title={connected ? 'Rewards verified' : 'Sign in to continue'} icon={ShieldCheck} /><button className="secondary-button" onClick={() => navigate('profile')}>Account settings <ArrowRight size={15} /></button></>;
}

function SummaryCard({ label, value, note, icon: Icon, tone }) { return <section className="summary-card"><div className={`summary-icon ${tone}`}><Icon size={18} /></div><span className="summary-label">{label}</span><strong className="summary-value">{value}</strong><p>{note}</p></section>; }

function WalletPage({ notify, dashboard, backendState, onWithdraw, showBalances, setShowBalances }) {
  const [amount, setAmount] = useState('');
  const [upiId, setUpiId] = useState('');
  const [sending, setSending] = useState(false);
  const connected = backendState.status === 'connected' && Boolean(dashboard);
  const wallet = dashboard?.wallet || {};
  const payoutEnabled = connected && dashboard?.services?.payout_enabled === true;
  const withdrawals = Array.isArray(dashboard?.withdrawals) ? dashboard.withdrawals : [];
  const submit = async (event) => {
    event.preventDefault();
    setSending(true);
    try {
      const result = await onWithdraw({ amount, upiId });
      notify(result?.message || 'Your withdrawal request has been submitted.');
      setAmount('');
      setUpiId('');
    } catch (error) {
      notify(error?.message || 'Withdrawal request failed.');
    } finally { setSending(false); }
  };
  return <><PageHeading title="Wallet" subtitle={connected ? 'Your balance and payout history.' : 'Sign in to view your balance and request a payout.'} /><section className="wallet-page-grid"><section className="wallet-main-card"><div className="wallet-main-top"><span><Wallet size={16} /> AVAILABLE BALANCE</span><button type="button" className="balance-visibility-toggle wallet-balance-eye" onClick={() => setShowBalances(value => !value)} aria-label={showBalances ? 'Hide balances' : 'Show balances'} aria-pressed={!showBalances} title={showBalances ? 'Hide balances' : 'Show balances'}>{showBalances ? <Eye size={17} /> : <EyeOff size={17} />}</button></div><strong>{showBalances ? formatINRFromPaise(connected ? wallet.available_paise : undefined) : '••••••'}</strong><p>{connected ? 'Your Ads+ balance' : 'Sign in to view your balance.'}</p><div className="wallet-mini-stats"><div><small>Pending rewards</small><b>{showBalances ? formatINRFromPaise(connected ? wallet.pending_paise : undefined) : '••••••'}</b></div><div><small>Total earned</small><b>{showBalances ? formatINRFromPaise(connected ? wallet.total_earned_paise : undefined) : '••••••'}</b></div></div></section><section className="section-card withdraw-card"><div className="section-header"><div><h2>Withdraw funds</h2><p>{payoutEnabled ? 'Submit a payout request.' : 'Payouts are not available yet.'}</p></div><span className="small-icon"><ArrowUpRight size={18} /></span></div><div className="warning-callout"><CircleAlert size={17} /><p><strong>{payoutEnabled ? 'Verification required.' : 'Not available yet.'}</strong> {payoutEnabled ? 'Ads+ checks your available balance and payout eligibility before accepting your request.' : 'Payouts will be available once this feature is enabled.'}</p></div><form className="withdraw-form" onSubmit={submit}><label htmlFor="withdraw-amount">Amount (INR)</label><div className="amount-input-wrap"><span>₹</span><input id="withdraw-amount" type="number" inputMode="decimal" min="20" step="0.01" placeholder="Enter amount" value={amount} onChange={(event) => setAmount(event.target.value)} disabled={!payoutEnabled || sending} required /></div><label htmlFor="withdraw-upi">UPI ID / payout destination</label><input id="withdraw-upi" type="text" autoComplete="off" placeholder="Enter your approved payout ID" value={upiId} onChange={(event) => setUpiId(event.target.value)} disabled={!payoutEnabled || sending} required /><p className="field-helper">Ads+ will verify your payout details before processing the payment.</p><button className="primary-button form-submit" type="submit" disabled={!payoutEnabled || sending}>{sending ? 'Submitting…' : payoutEnabled ? 'Request withdrawal' : 'Withdrawals unavailable'} <LockKeyhole size={15} /></button></form></section></section><section className="section-card payment-explainer"><div className="explainer-icon"><ShieldCheck size={19} /></div><div><h2>Secure payout process</h2><p>Ads+ verifies your balance and payout status to keep your account accurate and secure. Never share your UPI PIN or banking password.</p></div></section><section className="section-card"><div className="section-header"><div><h2>Withdrawal activity</h2><p>Your recent withdrawal requests.</p></div></div><ActivityList items={connected ? withdrawals : []} emptyTitle="No withdrawals yet" /></section></>;
}

function ProfilePage({ navigate, notify, dashboard, backendState, sessionUser, onSignOut }) {
  const profile = dashboard?.user || {};
  const name = sessionUser?.name || profile.display_name || 'Ads+ account';
  const email = sessionUser?.email || profile.email || 'Email unavailable';
  const initial = String(name || email || 'A').slice(0, 1).toUpperCase();
  return <>
    <PageHeading title="Profile & settings" subtitle="Manage your Ads+ account and security." />
    <section className="profile-hero">
      <div className="profile-avatar-large">{initial}</div>
      <div className="profile-main-copy">
        <h2>{name}</h2>
        <p>{email}</p>
        <div className="profile-chips">
          <span><span className={'status-point ' + (backendState.status === 'connected' ? 'status-point-on' : '')} /> {backendState.status === 'connected' ? 'Account connected' : 'Session active'}</span>
          <span><ShieldCheck size={13} /> Ads+ protected session</span>
        </div>
      </div>
    </section>
    <div className="profile-grid">
      <section className="section-card">
        <div className="section-header"><div><h2>Account connections</h2><p>Your sign-in is managed securely by Ads+.</p></div></div>
        <ConnectionRow icon={UserRound} title="Ads+ account" detail={email} status="Connected" />
        <ConnectionRow icon={ShieldCheck} title="Secure session" detail="HttpOnly session cookie managed by Ads+." status="Active" />
      </section>
      <section className="section-card">
        <div className="section-header"><div><h2>Account details</h2><p>Your account identity comes from the verified sign-in session.</p></div><Settings2 size={18} /></div>
        <SweetEmptyBox title={backendState.status === 'connected' ? 'Account data synced' : 'Account session active'} icon={LockKeyhole} />
        <button className="secondary-button settings-action" onClick={() => notify('Profile editing will be available after the profile API is enabled.')}>Profile settings</button>
      </section>
    </div>
    <section className="section-card account-safety">
      <span className="safety-icon"><LockKeyhole size={20} /></span>
      <div><h2>Sign out</h2><p>End your Ads+ session on this device. Your account and ledger remain on Ads+ servers.</p></div>
      <button className="text-link" onClick={onSignOut}>Sign out <ArrowRight size={14} /></button>
    </section>
  </>;
}
function ConnectionRow({ icon: Icon, title, detail, status }) { return <div className="connection-row"><span className="connection-icon"><Icon size={17} /></span><div className="connection-copy"><strong>{title}</strong><small>{detail}</small></div><span className="connection-status"><span />{status}</span></div>; }


function FeedbackWidget() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    const clean = message.trim();
    if (!clean || Array.from(clean).length > 2000 || sending) return;
    setSending(true);
    setStatus('');
    await Promise.resolve();
    setMessage('');
    setStatus('Demo only — this message was not sent to Ads+.');
    setSending(false);
  };

  return <div className="feedback-widget-root">
    {open && <section className="feedback-widget-panel" role="dialog" aria-label="Send feedback">
      <header className="feedback-widget-header">
        <strong>Send feedback</strong>
        <button type="button" className="feedback-widget-close" aria-label="Close feedback" onClick={() => setOpen(false)}><X size={17} /></button>
      </header>
      <form onSubmit={submit}>
        <label className="feedback-widget-label" htmlFor="adsplus-floating-feedback">Your message</label>
        <textarea
          id="adsplus-floating-feedback"
          className="feedback-widget-textarea"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          maxLength={2000}
          placeholder="Write your feedback…"
          required
        />
        <button type="submit" className="feedback-widget-send" disabled={!message.trim() || sending}>
          {sending ? 'Sending…' : 'Send'}
        </button>
        {status && <p className="feedback-widget-status" role="status">{status}</p>}
      </form>
    </section>}
    <button
      type="button"
      className="feedback-widget-launcher"
      aria-label={open ? 'Close feedback' : 'Open feedback'}
      aria-expanded={open}
      onClick={() => { setOpen(value => !value); setStatus(''); }}
    >
      {open ? <X size={19} /> : <MessageCircle size={19} />}
      <span>Feedback</span>
    </button>
  </div>;
}


function HelpPage({ notify }) { const [openFaq, setOpenFaq] = useState(0); const faqs = [
  ['Are earnings active?', 'Your earnings appear after an ad view has been verified by Ads+.'],
  ['Can I withdraw money?', 'Once payouts are enabled and your available balance meets the minimum, submit your UPI details from Wallet.'],
  ['Will the extension share my account?', 'Use the same Ads+ account when connecting the browser extension.'],
]; return <><PageHeading title="Help centre" subtitle="Account setup, earnings and payouts." /><section className="help-hero"><div className="help-orb large"><Headphones size={25} /></div><div><p>Find answers about your account, earnings and payouts.</p></div><span className="demo-pill"><MessageCircle size={13} /> Feedback preview only</span></section><section className="section-card faq-card"><div className="section-header"><div><h2>Frequently asked questions</h2></div><CircleHelp size={19} /></div>{faqs.map(([q,a],i)=><div className={`faq-item ${openFaq===i?'faq-open':''}`} key={q}><button onClick={() => setOpenFaq(openFaq===i?-1:i)} aria-expanded={openFaq===i}><span>{q}</span><span className="faq-toggle">{openFaq===i?<X size={15}/>:<Plus size={15}/>}</span></button>{openFaq===i&&<p>{a}</p>}</div>)}</section><section className="section-card support-info-grid"><div><ShieldCheck size={19}/><strong>Safety first</strong><p>Never share a banking PIN, UPI PIN or password with support.</p></div><div><ShieldCheck size={19}/><strong>Privacy & terms</strong><p>Read how Ads+ handles account and advertising data.</p><p>Privacy Policy · Terms of Service (preview references)</p></div></section></>; }

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
