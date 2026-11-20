/**
 * MediQueue auth page — faithful React port of the approved reference design
 * (mediqueue-login.html): living background, glass cards, sliding toggle,
 * tilt preview card, live queue simulation and one morphing login/register form.
 */
import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { useNavigate } from 'react-router-dom';

import { api, ApiError, storeSession, type AuthUser } from '@/lib/api';
import '@/styles/auth.css';

type Mode = 'login' | 'register';

const COPY: Record<Mode, { eb: string; ttl: string; ld: string; go: string; q: string; a: string; ph: string; pw: string }> = {
  login: {
    eb: 'Welcome back',
    ttl: 'Good to see you again',
    ld: 'Log in to manage appointments and queues.',
    go: 'Log in',
    q: 'New to MediQueue?',
    a: 'Register as a patient',
    ph: 'Enter your password',
    pw: 'current-password',
  },
  register: {
    eb: 'Patient registration',
    ttl: 'Create your account',
    ld: 'Book your next visit. Keep track of your place.',
    go: 'Create patient account',
    q: 'Already have an account?',
    a: 'Log in',
    ph: 'Create a password',
    pw: 'new-password',
  },
};

const MY = 24; // our queue number in the preview simulation
const pad = (n: number) => String(n).padStart(3, '0');

/** Per-character rolling animation used by the live queue numbers. */
function Roll({ value }: { value: string }) {
  return (
    <>
      {[...value].map((c, i) => (
        <span key={`${value}:${i}`} style={{ '--i': i } as CSSProperties}>
          {c === ' ' ? '\u00A0' : c}
        </span>
      ))}
    </>
  );
}

export default function AuthPage({ mode }: { mode: Mode }) {
  const navigate = useNavigate();
  const t = COPY[mode];
  const reg = mode === 'register';

  // form state
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [msg, setMsg] = useState('');
  const [msgKind, setMsgKind] = useState<'err' | 'ok' | null>(null);
  const [busy, setBusy] = useState(false);

  // live queue simulation state
  const [serving, setServing] = useState(18);

  // refs for the imperative behaviors kept from the reference
  const segRef = useRef<HTMLDivElement>(null);
  const loginBtnRef = useRef<HTMLButtonElement>(null);
  const regBtnRef = useRef<HTMLButtonElement>(null);
  const gvRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  /* pointer parallax on the background blobs + grid paper */
  useEffect(() => {
    const onMove = (e: globalThis.PointerEvent) => {
      const r = document.documentElement.style;
      r.setProperty('--mx', String(e.clientX / window.innerWidth - 0.5));
      r.setProperty('--my', String(e.clientY / window.innerHeight - 0.5));
    };
    addEventListener('pointermove', onMove);
    return () => removeEventListener('pointermove', onMove);
  }, []);

  /* sliding indicator of the segmented toggle */
  useEffect(() => {
    const slide = () => {
      const box = segRef.current;
      const btn = mode === 'login' ? loginBtnRef.current : regBtnRef.current;
      const ind = box?.querySelector<HTMLElement>('.ind');
      if (!box || !btn || !ind) return;
      ind.style.width = `${btn.offsetWidth}px`;
      ind.style.translate = `${btn.offsetLeft}px 0`;
    };
    slide();
    addEventListener('resize', slide);
    return () => removeEventListener('resize', slide);
  }, [mode]);

  /* fit everything into the window: no page scrolling, scale down on short screens */
  useEffect(() => {
    const gv = gvRef.current;
    const gr = gridRef.current;
    if (!gv || !gr) return;
    const fit = () => {
      gr.style.setProperty('--s', '1');
      gr.style.setProperty('--mt', '0px');
      const nat = gr.offsetHeight;
      const av = gv.clientHeight;
      const k = Math.min(1, av / nat);
      gr.style.setProperty('--s', String(k));
      gr.style.setProperty('--mt', `${Math.max(0, (av - nat * k) / 2)}px`);
    };
    fit();
    addEventListener('resize', fit);
    const t1 = setTimeout(fit, 400);
    const t2 = setTimeout(fit, 1500);
    document.fonts?.ready.then(fit).catch(() => undefined);
    return () => {
      removeEventListener('resize', fit);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [mode]);

  /* queue moves every few seconds, like the reference */
  useEffect(() => {
    const id = setInterval(() => {
      setServing((s) => (s > MY + 1 ? MY - 5 : s + 1));
    }, 4200);
    return () => clearInterval(id);
  }, []);

  /* 3D tilt + cursor glare on the glass preview card */
  const onTilt = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--rx', `${(0.5 - y) * 7}deg`);
    el.style.setProperty('--ry', `${(x - 0.5) * 9}deg`);
    el.style.setProperty('--gx', `${x * 100}%`);
    el.style.setProperty('--gy', `${y * 100}%`);
  }, []);
  const onTiltLeave = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
  }, []);

  /* live preview values (patient view, same math as the reference) */
  const pos = MY - serving;
  const vb = pos <= 0 ? 'Your turn' : `${pos * 2} min`;
  const fill = Math.min(100, Math.max(4, (1 - pos / 6) * 100));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setMsg('');
    setMsgKind(null);
    setBusy(true);
    try {
      const res =
        mode === 'register'
          ? await api<{ token: string; user: AuthUser }>('/auth/register', {
              method: 'POST',
              body: JSON.stringify({ full_name: name, phone, email, password }),
            })
          : await api<{ token: string; user: AuthUser }>('/auth/login', {
              method: 'POST',
              body: JSON.stringify({ email, password }),
            });
      storeSession(res.token, res.user);
      setMsgKind('ok');
      setMsg(
        mode === 'register'
          ? '✓ Account created — you are logged in. Dashboards arrive in the next sprint.'
          : '✓ Logged in. Dashboards arrive in the next sprint.',
      );
      setPassword('');
    } catch (err) {
      setMsgKind('err');
      setMsg(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {/* shared icon symbols from the reference */}
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <symbol id="cal" viewBox="0 0 24 24">
            <rect x="3" y="5" width="18" height="16" rx="3" />
            <path d="M8 3v4M16 3v4M3 10h18" />
          </symbol>
          <symbol id="clk" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </symbol>
          <symbol id="eye" viewBox="0 0 24 24">
            <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
            <circle cx="12" cy="12" r="3" />
          </symbol>
          <symbol id="off" viewBox="0 0 24 24">
            <path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6A17 17 0 0 0 2 12s4 7 10 7a9.7 9.7 0 0 0 4.4-1" />
          </symbol>
        </defs>
      </svg>

      <div className="bg">
        <i className="b b1" />
        <i className="b b2" />
        <i className="b b3" />
        <i className="b b4" />
      </div>
      <div className="paper" />
      <div className="grain" />

      <div className="page">
        <header className="nav in">
          <div className="logo">
            <b>Q</b>
            MediQueue
          </div>
          <div className="seg glass" role="tablist" aria-label="Log in or register" ref={segRef}>
            <i className="ind" />
            <button
              ref={loginBtnRef}
              className={mode === 'login' ? 'on' : ''}
              data-m="login"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => navigate('/login')}
            >
              Log in
            </button>
            <button
              ref={regBtnRef}
              className={mode === 'register' ? 'on' : ''}
              data-m="register"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => navigate('/register')}
            >
              Register
            </button>
          </div>
          <div className="tag">
            <svg className="i">
              <use href="#cal" />
            </svg>
            A little less waiting.
          </div>
        </header>

        <div className="sub in" style={{ '--d': 1 } as CSSProperties}>
          <span>© MediQueue · Made for a smoother visit.</span>
          <span>Appointments. Queues. Peace of mind.</span>
        </div>

        <div className="gv" ref={gvRef}>
          <main className="grid" ref={gridRef}>
            <section className="hero">
              <p className="eye in" style={{ '--d': 2 } as CSSProperties}>
                <i />
                Your time, better spent
              </p>
              <h1>
                <span className="w" style={{ '--i': 0 } as CSSProperties}>
                  Less
                </span>{' '}
                <span className="w" style={{ '--i': 1 } as CSSProperties}>
                  waiting.
                </span>
                <br />
                <span className="w bl" style={{ '--i': 3 } as CSSProperties}>
                  More
                </span>{' '}
                <span className="w bl" style={{ '--i': 4 } as CSSProperties}>
                  living.
                </span>
              </h1>
              <p className="lead in" style={{ '--d': 5 } as CSSProperties}>
                Appointments planned. Your place in line, clear. A simpler clinic visit starts with
                MediQueue.
              </p>

              <div className="pv glass tilt in" style={{ '--d': 6 } as CSSProperties} onPointerMove={onTilt} onPointerLeave={onTiltLeave}>
                <div className="hd">
                  <span>A calmer kind of check-in</span>
                  <small>EXAMPLE · LIVE</small>
                </div>
                <div className="tiles">
                  <div className="tile m">
                    <div>
                      <span>Your queue number</span>
                      <svg className="i">
                        <use href="#cal" />
                      </svg>
                    </div>
                    <strong className="roll">
                      <Roll value="A-024" />
                    </strong>
                  </div>
                  <div className="tile p">
                    <div>
                      <span>Estimated wait</span>
                      <svg className="i">
                        <use href="#clk" />
                      </svg>
                    </div>
                    <strong className="roll">
                      <Roll value={vb} />
                    </strong>
                  </div>
                </div>

                <div className="track">
                  <div className="lb">
                    <span>Now serving A-{pad(serving)}</span>
                    <span>You · A-{pad(MY)}</span>
                  </div>
                  <div className="rail">
                    <i style={{ width: `${fill}%` }} />
                  </div>
                </div>

                <div className="appt">
                  <div className="av">AL</div>
                  <div>
                    <p>Your next appointment</p>
                    <small>Mon, 24 May · 10:30 AM</small>
                  </div>
                  <span className="badge">Confirmed</span>
                </div>
                <p className="fn">Fictional preview · Scheduling and queues only.</p>
              </div>
            </section>

            <form className="card glass" data-mode={mode} onSubmit={onSubmit}>
              <p className="eb">{t.eb}</p>
              <h2>{t.ttl}</h2>
              <p className="ld">{t.ld}</p>

              <label className="fl" hidden={!reg}>
                <span>Full name</span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  name="name"
                  autoComplete="name"
                  placeholder="e.g. Alex Lane"
                  required={reg}
                />
              </label>
              <label className="fl" hidden={!reg}>
                <span>Phone number</span>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="e.g. +1 202 555 0148"
                  required={reg}
                />
              </label>
              <label className="fl">
                <span>Email address</span>
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  required
                />
              </label>
              <label className="fl">
                <span>Password</span>
                <div className="pwrap">
                  <input
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    name="password"
                    type={showPw ? 'text' : 'password'}
                    autoComplete={t.pw}
                    placeholder={t.ph}
                    required
                    minLength={reg ? 8 : undefined}
                  />
                  <button
                    type="button"
                    className="tg"
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                    aria-pressed={showPw}
                    onClick={() => setShowPw((s) => !s)}
                  >
                    <svg className="i">
                      <use href={showPw ? '#off' : '#eye'} />
                    </svg>
                  </button>
                </div>
              </label>

              {!reg && (
                <p className="hint">
                  One login for patients, doctors, receptionists and administrators.
                </p>
              )}

              <button className="cta" type="submit" disabled={busy}>
                {busy ? 'Please wait…' : t.go}
              </button>
              <p className={`msg${msgKind ? ` ${msgKind}` : ''}`} role="status">
                {msg}
              </p>
              <div className="note">Staff accounts are created by a clinic administrator.</div>
              <p className="swl">
                <span>{t.q}</span>{' '}
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(reg ? '/login' : '/register');
                  }}
                >
                  {t.a}
                </a>
              </p>
            </form>
          </main>
        </div>
      </div>
    </>
  );
}
