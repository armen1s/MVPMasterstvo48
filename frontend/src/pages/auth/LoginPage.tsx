import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../app/auth';

const EXTERNAL_HINTS = [
  { login: 'hr_nlmk', pass: 'hr123', label: 'Кадровая служба предприятия (НЛМК)' },
  { login: 'spo_lmk', pass: 'spo123', label: 'Колледж / СПО' },
  { login: 'master_ip', pass: 'ip123', label: 'ИП / самозанятый специалист' },
];

const INTERNAL_HINTS = [
  { login: 'mpin', pass: 'mpin123', label: 'Специалист МПИН' },
  { login: 'minister', pass: 'min123', label: 'Руководитель МПИН' },
  { login: 'jury', pass: 'jury123', label: 'Член комиссии / эксперт' },
  { login: 'ugs', pass: 'ugs123', label: 'Управление госслужбы' },
];

export function LoginPage({ mode }: { mode: 'external' | 'internal' }) {
  const { login } = useAuth();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [loginName, setLoginName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const hints = mode === 'internal' ? INTERNAL_HINTS : EXTERNAL_HINTS;
  const title = mode === 'internal' ? 'Вход в служебный контур' : 'Вход в личный кабинет заявителя';
  const subtitle = mode === 'internal'
    ? 'Доступ для специалистов МПИН, комиссии и Управления госслужбы.'
    : 'Доступ для кадровых служб предприятий, колледжей СПО и самозанятых специалистов.';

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

  const suggested = params.get('role');

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="brand-icon" aria-hidden="true">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2l2.4 5.4L20 8.2l-4.1 3.9 1.1 5.7L12 15l-5 2.8 1.1-5.7L4 8.2l5.6-.8L12 2z"/></svg>
          </span>
          <div>
            <div className="brand-title">Мастерство 48</div>
            <div className="brand-subtitle">{mode === 'internal' ? 'Служебный контур' : 'Личный кабинет заявителя'}</div>
          </div>
        </div>

        <div>
          <h1 className="page-h1" style={{fontSize:'1.4rem'}}>{title}</h1>
          <p className="page-sub">{subtitle}</p>
        </div>

        <form className="stack-md" onSubmit={onSubmit}>
          <div>
            <label className="label" htmlFor="login">Логин</label>
            <input id="login" className="input" value={loginName} onChange={(e) => setLoginName(e.target.value)} autoComplete="username" placeholder="Введите логин" required />
          </div>
          <div>
            <label className="label" htmlFor="password">Пароль</label>
            <input id="password" className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" placeholder="Введите пароль" required />
          </div>
          {error && <div className="notice notice-err">{error}</div>}
          <button className="btn btn-primary" type="submit" disabled={busy} style={{width:'100%'}}>{busy ? 'Вход…' : 'Войти'}</button>
        </form>

        <div className="stack-md">
          {mode === 'external' ? (
            <div style={{display:'flex',justifyContent:'space-between',gap:8,flexWrap:'wrap'}}>
              <Link to="/register" className="link-btn" style={{paddingLeft:0}}>Подключить организацию / участника</Link>
              <Link to="/login/internal" className="link-btn">Служебный вход</Link>
            </div>
          ) : (
            <div style={{display:'flex',justifyContent:'space-between',gap:8,flexWrap:'wrap'}}>
              <Link to="/login" className="link-btn" style={{paddingLeft:0}}>Вход для заявителей</Link>
              <Link to="/" className="link-btn">На портал</Link>
            </div>
          )}
        </div>

        <div className="notice" style={{fontSize:'0.8125rem'}}>
          <div style={{fontWeight:600, marginBottom:6}}>Демо-доступ для проверки</div>
          <div className="stack-sm">
            {hints.map((h) => (
              <button
                key={h.login}
                type="button"
                className="doc-row-link"
                style={{padding:'8px 10px', textAlign:'left'}}
                onClick={() => { setLoginName(h.login); setPassword(h.pass); }}
              >
                <span>
                  <span style={{display:'block', fontWeight:500}}>{h.label}</span>
                  <span style={{display:'block', fontSize:'0.75rem', color:'var(--fg-muted)'}}>{h.login} / {h.pass}</span>
                </span>
                <span style={{color:'var(--brand-600)', fontWeight:600}}>Заполнить</span>
              </button>
            ))}
          </div>
        </div>

        <div style={{fontSize:'0.75rem', color:'var(--fg-muted)'}}>
          <Link to="/" style={{color:'inherit'}}>← Вернуться на портал</Link>
        </div>
      </div>
    </div>
  );
}
