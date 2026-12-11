import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../app/auth';

const EXTERNAL_HINTS = [
  { login: 'hr_nlmk', pass: 'hr123', label: 'ПАО «НЛМК»' },
  { login: 'hr_lmz', pass: 'lmz123', label: 'Лебедянский машзавод' },
  { login: 'spo_lmk', pass: 'spo123', label: 'Колледж СПО' },
  { login: 'master_ip', pass: 'ip123', label: 'ИП / Самозанятый' },
];

const INTERNAL_HINTS = [
  { login: 'minister', pass: 'min123', label: 'Замминистра' },
  { login: 'mpin', pass: 'mpin123', label: 'Специалист МПИН' },
  { login: 'jury', pass: 'jury123', label: 'Эксперт комиссии' },
  { login: 'ugs', pass: 'ugs123', label: 'УпрГосслужбы ЛО' },
];

export function LoginPage({ mode }: { mode: 'external' | 'internal' }) {
  const { login } = useAuth();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [loginName, setLoginName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const isInternal = mode === 'internal';

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await login(loginName.trim(), password);
      if (['MPIN_SPECIALIST', 'MPIN_MANAGER', 'JURY', 'UGS', 'ADMIN'].includes(user.role)) {
        nav('/internal', { replace: true });
      } else {
        nav('/cabinet', { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось войти.');
    } finally {
      setBusy(false);
    }
  }

  const hints = isInternal ? INTERNAL_HINTS : EXTERNAL_HINTS;
  const suggested = params.get('role');
  // small convenience: prefill by role hint from portal links
  React.useEffect(() => {
    if (!suggested) return;
    const map: Record<string, {login:string;pass:string}> = {
      hr_plant: { login: 'hr_nlmk', pass: 'hr123' },
      spo: { login: 'spo_lmk', pass: 'spo123' },
      self: { login: 'master_ip', pass: 'ip123' },
    };
    const m = map[suggested];
    if (m) { setLoginName(m.login); setPassword(m.pass); }
  }, [suggested]);

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
          <span className="brand-icon" aria-hidden="true">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2l2.4 5.4L20 8.2l-4.1 3.9 1.1 5.7L12 15l-5 2.8 1.1-5.7L4 8.2l5.6-.8L12 2z" />
            </svg>
          </span>
          <h1 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, color: 'var(--brand-700)' }}>
            {isInternal ? 'Мастерство 48 · МПИН ЛО' : 'Мастерство 48 · Личный кабинет'}
          </h1>
        </div>

        <p style={{ margin: '0 0 18px', color: 'var(--fg-muted)', fontSize: '0.875rem' }}>
          {isInternal
            ? 'Единая система профессиональных конкурсов, рейтингов и региональных наград'
            : 'Подача представлений на региональные награды и заявок на конкурс «Лучший по профессии»'}
        </p>

        <form className="stack-md" onSubmit={onSubmit}>
          <div>
            <label className="label" htmlFor="inp-login">Логин</label>
            <input
              id="inp-login"
              className="input"
              type="text"
              autoComplete="username"
              placeholder="Введите логин"
              required
              value={loginName}
              onChange={(e) => setLoginName(e.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="inp-pass">Пароль</label>
            <input
              id="inp-pass"
              className="input"
              type="password"
              autoComplete="current-password"
              placeholder="Введите пароль"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error && <div className="notice notice-err">{error}</div>}
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={busy}>
            {busy ? 'Вход…' : (isInternal ? 'Войти в систему' : 'Войти в кабинет')}
          </button>
        </form>

        <p style={{ margin: '14px 0 0', textAlign: 'center', fontSize: '0.84375rem', color: 'var(--fg-secondary)' }}>
          {isInternal ? (
            <>
              Эксперт конкурсной комиссии?{' '}
              <Link to="/login" className="link-btn" style={{ minHeight: 36, padding: 4, textDecoration: 'none' }}>
                Вход для заявителей
              </Link>
            </>
          ) : (
            <>
              Нет учётной записи?{' '}
              <Link to="/register" className="link-btn" style={{ minHeight: 36, padding: 4, textDecoration: 'none' }}>
                Подключить организацию / участника
              </Link>
            </>
          )}
        </p>

        <div className="demo-accounts">
          <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--fg-secondary)', marginBottom: 4 }}>
            Тестовые учётные записи:
          </div>
          {hints.map((h) => (
            <button
              key={h.login}
              type="button"
              className="demo-acc-btn"
              onClick={() => { setLoginName(h.login); setPassword(h.pass); }}
            >
              <span><strong>{h.login}</strong> / {h.pass}</span>
              <span className="badge badge-neutral">{h.label}</span>
            </button>
          ))}
        </div>

        <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border-card)', display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
          {isInternal ? (
            <>
              <Link to="/" className="link-btn" style={{ minHeight: 36, textDecoration: 'none' }}>← На сайт портала</Link>
              <Link to="/login" className="link-btn" style={{ minHeight: 36, textDecoration: 'none' }}>Открыть внешний кабинет заявителя →</Link>
            </>
          ) : (
            <>
              <Link to="/" className="link-btn" style={{ minHeight: 36, textDecoration: 'none' }}>← На сайт портала</Link>
              <Link to="/login/internal" className="link-btn" style={{ minHeight: 36, textDecoration: 'none' }}>Внутренний контур МПИН →</Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
