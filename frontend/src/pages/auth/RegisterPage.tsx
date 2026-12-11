import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { post } from '../../shared/lib/api';

export function RegisterPage() {
  const nav = useNavigate();
  const [form, setForm] = useState({
    login: '',
    password: '',
    full_name: '',
    role: 'HR_PLANT',
    enterprise_name: '',
    inn: '',
    email: '',
    phone: '',
    position_title: '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await post('/api/auth/register', form);
      nav('/login');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось зарегистрировать кабинет.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{minHeight:'100vh', padding:'32px 16px'}}>
      <div style={{maxWidth:860, margin:'0 auto'}} className="stack-lg">
        <div className="page-top">
          <div>
            <h1 className="page-h1">Подключение личного кабинета заявителя</h1>
            <p className="page-sub">Для кадровых служб предприятий, колледжей СПО, индивидуальных предпринимателей и самозанятых специалистов.</p>
          </div>
          <Link to="/login" className="btn btn-secondary">← К входу</Link>
        </div>

        <form className="card stack-lg" onSubmit={onSubmit}>
          <div className="form-grid-2">
            <div>
              <label className="label" htmlFor="reg_role">Тип заявителя</label>
              <select id="reg_role" className="select" value={form.role} onChange={(e) => set('role', e.target.value)}>
                <option value="HR_PLANT">Кадровая служба предприятия</option>
                <option value="SPO">Колледж / техникум СПО</option>
                <option value="SELF_EMPLOYED">ИП / самозанятый специалист</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="reg_login">Логин *</label>
              <input id="reg_login" className="input" value={form.login} onChange={(e) => set('login', e.target.value)} required minLength={3} />
            </div>
          </div>

          <div className="form-grid-2">
            <div>
              <label className="label" htmlFor="reg_full_name">ФИО *</label>
              <input id="reg_full_name" className="input" value={form.full_name} onChange={(e) => set('full_name', e.target.value)} required />
            </div>
            <div>
              <label className="label" htmlFor="reg_position_title">Должность</label>
              <input id="reg_position_title" className="input" value={form.position_title} onChange={(e) => set('position_title', e.target.value)} />
            </div>
          </div>

          <div className="form-grid-2">
            <div>
              <label className="label" htmlFor="reg_enterprise_name">Организация / ИП *</label>
              <input id="reg_enterprise_name" className="input" value={form.enterprise_name} onChange={(e) => set('enterprise_name', e.target.value)} required />
            </div>
            <div>
              <label className="label" htmlFor="reg_inn">ИНН</label>
              <input id="reg_inn" className="input tabular" value={form.inn} onChange={(e) => set('inn', e.target.value)} />
            </div>
          </div>

          <div className="form-grid-3">
            <div>
              <label className="label" htmlFor="reg_email">E-mail</label>
              <input id="reg_email" className="input" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="reg_phone">Телефон</label>
              <input id="reg_phone" className="input" value={form.phone} onChange={(e) => set('phone', e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="reg_password">Пароль *</label>
              <input id="reg_password" className="input" type="password" value={form.password} onChange={(e) => set('password', e.target.value)} required minLength={6} />
            </div>
          </div>

          {error && <div className="notice notice-err">{error}</div>}
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Создание…' : 'Создать кабинет'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
