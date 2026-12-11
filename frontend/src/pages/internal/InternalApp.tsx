import React, { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../app/auth';
import { get, patch, post, put } from '../../shared/lib/api';

const STATUS_BADGE: Record<string, string> = {
  DRAFT: 'badge-muted', PRECHECK_FAILED: 'badge-warn', SUBMITTED: 'badge-info', UNDER_REVIEW: 'badge-info',
  RETURNED: 'badge-err', APPROVED_FOR_SED: 'badge-ok', SENT_TO_SED: 'badge-ok', IN_CIVIL_SERVICE: 'badge-info',
  ACT_SIGNED: 'badge-ok', ADMITTED: 'badge-info', JURY_SCORING: 'badge-info', PROTOCOL_READY: 'badge-ok', REJECTED: 'badge-err',
};
function Badge({ status, label }: { status: string; label?: string }) {
  return <span className={`badge ${STATUS_BADGE[status] || 'badge-muted'}`}>{label || status}</span>;
}

function Shell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const isManager = user?.role === 'MPIN_MANAGER' || user?.role === 'ADMIN';
  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <div className="app-sidebar-head">
          <div className="brand-title">Мастерство 48</div>
          <div className="brand-subtitle">Внутренний контур</div>
        </div>
        <nav className="app-nav" aria-label="Разделы системы">
          <NavLink to="/internal" end className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>Заявки</NavLink>
          <NavLink to="/internal/rating" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>Рейтинг профессий</NavLink>
          <NavLink to="/internal/enterprises" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>Предприятия</NavLink>
          <NavLink to="/internal/dashboard" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>Мониторинг</NavLink>
          <NavLink to="/internal/registry" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>Реестр наград</NavLink>
          {isManager && <NavLink to="/internal/users" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>Пользователи</NavLink>}
          <Link to="/" className="nav-item" style={{textDecoration:'none'}}>← Портал</Link>
        </nav>
        <div className="app-sidebar-foot">
          <div className="user-name">{user?.full_name}</div>
          <div className="user-role">{user?.role_label || user?.role}</div>
          <button type="button" className="btn btn-secondary btn-logout" onClick={() => { logout(); nav('/'); }}>Выйти</button>
        </div>
      </aside>
      <main className="app-main">{children}</main>
    </div>
  );
}

function ApplicationsList() {
  const [items, setItems] = useState<any[]>([]);
  const [q, setQ] = useState('');
  const [flow, setFlow] = useState('');
  const [status, setStatus] = useState('');
  async function load() {
    const params = new URLSearchParams();
    if (flow) params.set('flow', flow);
    if (status) params.set('status', status);
    if (q) params.set('q', q);
    const qs = params.toString() ? `?${params.toString()}` : '';
    setItems(await get<any[]>(`/api/internal/applications${qs}`));
  }
  useEffect(() => { void load(); }, [flow, status]);
  return (
    <div className="stack-lg">
      <div className="page-top">
        <div>
          <h1 className="page-h1">Реестр заявок и представлений</h1>
          <p className="page-sub">Единая очередь обработки наградных представлений и конкурсных заявок.</p>
        </div>
      </div>
      <div className="card">
        <div className="card-head">
          <div className="filters-row" style={{width:'100%'}}>
            <input className="input input-search" placeholder="Поиск по номеру или ФИО…" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void load()} />
            <select className="select" style={{maxWidth:220}} value={flow} onChange={(e) => setFlow(e.target.value)}>
              <option value="">Все потоки</option>
              <option value="AWARD">Региональные награды</option>
              <option value="CONTEST">Конкурс «Лучший по профессии»</option>
            </select>
            <select className="select" style={{maxWidth:240}} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">Все статусы</option>
              <option value="SUBMITTED">Отправлено в МПИН</option>
              <option value="UNDER_REVIEW">На проверке МПИН</option>
              <option value="RETURNED">На доработке</option>
              <option value="APPROVED_FOR_SED">Готово к выгрузке в СЭД</option>
              <option value="SENT_TO_SED">Выгружено в СЭД</option>
              <option value="ACT_SIGNED">Акт подписан / в реестре</option>
              <option value="ADMITTED">Допущен к конкурсу</option>
              <option value="JURY_SCORING">Идёт оценка комиссии</option>
              <option value="PROTOCOL_READY">Протокол сформирован</option>
            </select>
            <button className="btn btn-secondary" onClick={() => void load()}>Найти</button>
          </div>
        </div>
        <div className="table-scroll">
          <table className="data">
            <thead><tr><th>Номер</th><th>Кандидат</th><th>Организация</th><th>Поток / основание</th><th>Статус</th><th>Обновлено</th><th></th></tr></thead>
            <tbody>
              {items.map((a) => (
                <tr key={a.id}>
                  <td className="tabular"><strong>{a.public_number}</strong></td>
                  <td>{a.specialist_name || '—'}</td>
                  <td>{a.enterprise_name || '—'}</td>
                  <td>{a.flow === 'AWARD' ? (a.award_type_label || 'Награда') : (a.contest_nomination_title || 'Конкурс')}</td>
                  <td><Badge status={a.status} label={a.status_label} /></td>
                  <td className="tabular">{a.updated_at ? new Date(a.updated_at).toLocaleDateString('ru-RU') : '—'}</td>
                  <td><Link to={`/internal/applications/${a.id}`} className="link-btn">Открыть</Link></td>
                </tr>
              ))}
              {items.length === 0 && <tr><td colSpan={7} className="muted">Заявки не найдены.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function ApplicationDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [app, setApp] = useState<any>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [comment, setComment] = useState('');
  const [actNumber, setActNumber] = useState('');
  const [actDate, setActDate] = useState('');

  async function load() {
    setError('');
    try { setApp(await get<any>(`/api/internal/applications/${id}`)); }
    catch (e) { setError(e instanceof Error ? e.message : 'Ошибка загрузки'); }
  }
  useEffect(() => { void load(); }, [id]);

  async function runAction(name: string, fn: () => Promise<any>) {
    setBusy(name); setError('');
    try { await fn(); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Ошибка'); }
    finally { setBusy(''); }
  }

  async function setStatus(status: string) {
    await runAction(status, () => patch(`/api/internal/applications/${id}/status`, { status, comment: comment || null, act_number: actNumber || null, act_date: actDate || null }));
  }

  if (!app && !error) return <div className="page-loading">Загрузка…</div>;
  if (!app) return <div className="notice notice-err">{error}</div>;

  const canManage = user?.role !== 'JURY';

  return (
    <div className="stack-lg">
      <div className="page-top">
        <div>
          <Link to="/internal" className="back-crumb">← К реестру заявок</Link>
          <h1 className="page-h1">Заявка {app.public_number}</h1>
          <p className="page-sub">{app.enterprise_name || '—'} · {app.specialist_name || '—'}</p>
        </div>
        <Badge status={app.status} label={app.status_label} />
      </div>

      {error && <div className="notice notice-err">{error}</div>}

      <div className="card stack-md">
        <div className="card-head"><h2 className="section-h2">Сведения о кандидате и заявке</h2></div>
        <dl className="dl-grid">
          <div><dt>Кандидат</dt><dd>{app.specialist_name || '—'}</dd></div>
          <div><dt>Профессия / разряд</dt><dd>{app.profession_title || '—'}{app.qualification_grade ? ` · ${app.qualification_grade} разряд` : ''}{app.is_mentor ? ' · наставник' : ''}</dd></div>
          <div><dt>Организация</dt><dd>{app.enterprise_name || '—'}</dd></div>
          <div><dt>Должность</dt><dd>{app.position_title || '—'}</dd></div>
          <div><dt>Поток</dt><dd>{app.flow === 'AWARD' ? 'Региональная награда' : 'Конкурс «Лучший по профессии»'}</dd></div>
          <div><dt>Основание</dt><dd>{app.award_type_label || app.contest_nomination_title || '—'}</dd></div>
          <div><dt>Номер ходатайства</dt><dd>{app.petition_number || '—'}</dd></div>
          <div><dt>Стаж (отраслевой)</dt><dd className="tabular">{app.tenure_summary_years != null ? `${Number(app.tenure_summary_years).toFixed(2)} лет` : '—'}</dd></div>
          <div><dt>Квота / интервал / стаж</dt><dd>{app.quota_ok == null ? '—' : app.quota_ok ? 'Квота ОК' : 'Квота нет'} · {app.interval_ok == null ? '—' : app.interval_ok ? 'Интервал ОК' : 'Интервал нет'} · {app.tenure_ok == null ? '—' : app.tenure_ok ? 'Стаж ОК' : 'Стаж нет'}</dd></div>
          <div><dt>Акт</dt><dd>{app.act_number || '—'} {app.act_date ? `(${app.act_date})` : ''}</dd></div>
          <div className="col-span-2"><dt>Достижения</dt><dd>{app.achievements_text || '—'}</dd></div>
        </dl>
      </div>

      <div className="card stack-md">
        <div className="card-head">
          <h2 className="section-h2">Периоды стажа</h2>
          {canManage && <button className="btn btn-secondary" disabled={!!busy} onClick={() => void runAction('tenure', () => post(`/api/internal/applications/${id}/tenure/extract`, {}))}>{busy === 'tenure' ? 'Проверка…' : 'Проверить стаж'}</button>}
        </div>
        <div className="table-scroll">
          <table className="data">
            <thead><tr><th>Организация</th><th>Должность</th><th>Начало</th><th>Окончание</th><th>Отраслевой</th><th>Уверенность</th></tr></thead>
            <tbody>
              {(app.tenure_records || []).map((r: any) => (
                <tr key={r.id}><td>{r.organization_name}</td><td>{r.position_title || '—'}</td><td className="tabular">{r.start_date}</td><td className="tabular">{r.end_date || 'по н.в.'}</td><td>{r.is_industry ? 'Да' : 'Нет'}</td><td className="tabular">{r.confidence != null ? `${Math.round(r.confidence * 100)}%` : '—'}</td></tr>
              ))}
              {(!app.tenure_records || app.tenure_records.length === 0) && <tr><td colSpan={6} className="muted">Периоды не указаны.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card stack-md">
        <div className="card-head">
          <div>
            <h2 className="section-h2">Краткое заключение</h2>
            <p className="page-sub">Подготовлено автоматически по данным карточки для ускорения рассмотрения.</p>
          </div>
          {canManage && <button className="btn btn-secondary" disabled={!!busy} onClick={() => void runAction('brief', () => post(`/api/internal/applications/${id}/brief`, {}))}>{busy === 'brief' ? 'Подготовка…' : 'Сформировать заключение'}</button>}
        </div>
        <div style={{whiteSpace:'pre-wrap', lineHeight:1.55, fontSize:'0.9375rem'}}>{app.ai_brief_text || 'Заключение ещё не сформировано.'}</div>
      </div>

      <div className="card stack-md">
        <div className="card-head"><h2 className="section-h2">Действия по заявке</h2></div>
        <div className="form-grid-3">
          <div><label className="label" htmlFor="internal_comment">Комментарий / причина возврата</label><input id="internal_comment" className="input" value={comment} onChange={(e) => setComment(e.target.value)} /></div>
          <div><label className="label" htmlFor="internal_act_number">Номер акта (для реестра)</label><input id="internal_act_number" className="input" value={actNumber} onChange={(e) => setActNumber(e.target.value)} placeholder="Распоряжение № ..." /></div>
          <div><label className="label" htmlFor="internal_act_date">Дата акта</label><input id="internal_act_date" className="input tabular" type="date" value={actDate} onChange={(e) => setActDate(e.target.value)} /></div>
        </div>
        <div className="form-actions" style={{justifyContent:'flex-start'}}>
          {canManage && <button className="btn btn-secondary" disabled={!!busy} onClick={() => void setStatus('UNDER_REVIEW')}>Взять в работу</button>}
          {canManage && <button className="btn btn-secondary" disabled={!!busy} onClick={() => void setStatus('RETURNED')}>Вернуть на доработку</button>}
          {canManage && app.flow === 'AWARD' && <button className="btn btn-secondary" disabled={!!busy} onClick={() => void setStatus('APPROVED_FOR_SED')}>Готово к выгрузке</button>}
          {canManage && app.flow === 'AWARD' && <button className="btn btn-primary" disabled={!!busy} onClick={() => void runAction('sed', () => post(`/api/internal/applications/${id}/sed-export`, {}))}>Сформировать пакет для СЭД</button>}
          {canManage && <button className="btn btn-primary" disabled={!!busy} onClick={() => void setStatus('ACT_SIGNED')}>Внести акт / завершить</button>}
          {canManage && app.flow === 'CONTEST' && <button className="btn btn-secondary" disabled={!!busy} onClick={() => void setStatus('ADMITTED')}>Допустить к конкурсу</button>}
          {canManage && app.flow === 'CONTEST' && <button className="btn btn-secondary" disabled={!!busy} onClick={() => void setStatus('JURY_SCORING')}>На оценку комиссии</button>}
          {canManage && app.flow === 'CONTEST' && <button className="btn btn-secondary" disabled={!!busy} onClick={() => void setStatus('PROTOCOL_READY')}>Протокол сформирован</button>}
        </div>
      </div>

      <div className="card stack-md">
        <div className="card-head"><h2 className="section-h2">История статусов</h2></div>
        <div className="table-scroll">
          <table className="data">
            <thead><tr><th>Дата</th><th>Статус</th><th>Комментарий</th></tr></thead>
            <tbody>
              {(app.status_history || []).map((h: any) => (
                <tr key={h.id}><td className="tabular">{new Date(h.created_at).toLocaleString('ru-RU')}</td><td>{h.to_status}</td><td>{h.comment || '—'}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function RatingPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [profession, setProfession] = useState('');
  useEffect(() => { const q = profession ? `?profession=${encodeURIComponent(profession)}` : ''; void get<any[]>(`/api/internal/ratings${q}`).then(setRows).catch(() => setRows([])); }, [profession]);
  const professions = useMemo(() => Array.from(new Set(rows.map((r) => r.profession))), [rows]);
  return (
    <div className="stack-lg">
      <div className="page-top">
        <div>
          <h1 className="page-h1">Отраслевой рейтинг специалистов</h1>
          <p className="page-sub">Сквозной рейтинг по профессиям для отбора лидеров и формирования наградных представлений.</p>
        </div>
        <select className="select" style={{width:260}} value={profession} onChange={(e) => setProfession(e.target.value)}>
          <option value="">Все профессии</option>
          {professions.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      <div className="card">
        <div className="table-scroll">
          <table className="data">
            <thead><tr><th className="text-center">Место</th><th>Специалист</th><th>Предприятие</th><th>Профессия</th><th>Стаж</th><th>Конкурс</th><th>Наставничество</th><th>Итог</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={`${r.profession}-${r.specialist_id}`}>
                  <td className="tabular text-center"><strong>{r.place}</strong></td>
                  <td><strong>{r.full_name}</strong>{r.is_mentor ? <span className="pill" style={{marginLeft:8}}>Наставник</span> : null}</td>
                  <td>{r.enterprise_name}</td>
                  <td>{r.profession}{r.grade_label ? ` · ${r.grade_label}` : ''}</td>
                  <td className="tabular">{r.industry_years}</td>
                  <td className="tabular">{r.contest_index}</td>
                  <td className="tabular">{r.mentorship_index}</td>
                  <td className="tabular"><strong>{r.total_score}</strong></td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={8} className="muted">Нет данных.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function EnterprisesPage() {
  const [items, setItems] = useState<any[]>([]);
  const [editing, setEditing] = useState<any>(null);
  const [msg, setMsg] = useState('');
  async function load() { setItems(await get<any[]>('/api/internal/enterprises')); }
  useEffect(() => { void load(); }, []);
  async function save() {
    if (!editing) return;
    await put(`/api/internal/enterprises/${editing.id}`, editing);
    setMsg('Сохранено.');
    setEditing(null);
    await load();
  }
  return (
    <div className="stack-lg">
      <div className="page-top">
        <div>
          <h1 className="page-h1">Предприятия и квоты</h1>
          <p className="page-sub">Профили организаций, штатная численность и годовые квоты на наградные представления.</p>
        </div>
      </div>
      {msg && <div className="notice notice-ok">{msg}</div>}
      <div className="card">
        <div className="table-scroll">
          <table className="data">
            <thead><tr><th>Организация</th><th>ИНН</th><th>Штат</th><th>Квота</th><th>Использовано</th><th>Остаток</th><th></th></tr></thead>
            <tbody>
              {items.map((e) => (
                <tr key={e.id}>
                  <td><strong>{e.full_name}</strong><div style={{fontSize:'0.75rem',color:'var(--fg-muted)'}}>{e.okved || '—'}</div></td>
                  <td className="tabular">{e.inn || '—'}</td>
                  <td className="tabular">{e.headcount_staff}</td>
                  <td className="tabular">{e.annual_award_quota}</td>
                  <td className="tabular">{e.used_award_quota_current_year}</td>
                  <td className="tabular">{e.remaining_quota}</td>
                  <td><button className="btn btn-secondary btn-small" onClick={() => setEditing({...e})}>Изменить</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <div className="modal-overlay" role="dialog" aria-modal="true" onClick={(ev) => { if (ev.target === ev.currentTarget) setEditing(null); }}>
          <div className="modal-box stack-md">
            <div className="card-head" style={{marginBottom:0}}>
              <h2 className="section-h2">Карточка предприятия</h2>
              <button className="btn btn-secondary" onClick={() => setEditing(null)}>Закрыть</button>
            </div>
            <div className="form-grid-2">
              <div><label className="label">Наименование</label><input className="input" value={editing.full_name || ''} onChange={(e) => setEditing({...editing, full_name: e.target.value})} /></div>
              <div><label className="label">ИНН</label><input className="input tabular" value={editing.inn || ''} onChange={(e) => setEditing({...editing, inn: e.target.value})} /></div>
              <div><label className="label">Штатная численность</label><input className="input tabular" type="number" value={editing.headcount_staff} onChange={(e) => setEditing({...editing, headcount_staff: Number(e.target.value)})} /></div>
              <div><label className="label">Годовая квота</label><input className="input tabular" type="number" value={editing.annual_award_quota} onChange={(e) => setEditing({...editing, annual_award_quota: Number(e.target.value)})} /></div>
              <div><label className="label">Использовано в текущем году</label><input className="input tabular" type="number" value={editing.used_award_quota_current_year} onChange={(e) => setEditing({...editing, used_award_quota_current_year: Number(e.target.value)})} /></div>
              <div><label className="label">Контакт</label><input className="input" value={editing.contact_person || ''} onChange={(e) => setEditing({...editing, contact_person: e.target.value})} /></div>
            </div>
            <div className="form-actions"><button className="btn btn-primary" onClick={() => void save()}>Сохранить</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  useEffect(() => { void get<any>('/api/internal/dashboard').then(setData); }, []);
  useEffect(() => { void get<any>('/api/internal/analytics').then(setAnalytics).catch(() => null); }, []);
  if (!data) return <div className="page-loading">Загрузка…</div>;
  const statusLabels: Record<string,string> = data.labels || {};
  return (
    <div className="stack-lg">
      <div className="page-top">
        <div>
          <h1 className="page-h1">Мониторинг</h1>
          <p className="page-sub">Сводка по очереди заявок, воронке статусов и кадровой активности предприятий.</p>
        </div>
      </div>
      <div className="kpi-grid">
        <div className="card kpi-card"><div className="kpi-label">Всего заявок</div><div className="kpi-value tabular">{data.total_applications}</div></div>
        <div className="card kpi-card"><div className="kpi-label">Записей в реестре наград</div><div className="kpi-value tabular">{data.registry_count}</div></div>
        <div className="card kpi-card"><div className="kpi-label">Предприятий в системе</div><div className="kpi-value tabular">{data.enterprises_count}</div></div>
        <div className="card kpi-card"><div className="kpi-label">Активных потоков</div><div className="kpi-value tabular">{Object.keys(data.by_flow || {}).length}</div></div>
      </div>

      <div className="card stack-md">
        <div className="card-head"><h2 className="section-h2">Воронка по статусам</h2></div>
        <div className="table-scroll">
          <table className="data">
            <thead><tr><th>Статус</th><th>Количество</th></tr></thead>
            <tbody>
              {Object.entries(data.by_status || {}).map(([code, count]) => (
                <tr key={code}><td>{statusLabels[code] || code}</td><td className="tabular">{String(count)}</td></tr>
              ))}
              {Object.keys(data.by_status || {}).length === 0 && <tr><td colSpan={2} className="muted">Нет данных.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {analytics && (
        <div className="card stack-md">
          <div className="card-head">
            <div>
              <h2 className="section-h2">Кадровая аналитика</h2>
              <p className="page-sub">Сводка по кадровому составу, активности предприятий и воронке заявок.</p>
            </div>
          </div>
          <p style={{margin:0}}>{analytics.headline}</p>
          <div className="form-grid-2">
            <div>
              <h3 className="section-h3">Профессии</h3>
              <ul className="dir-list">{(analytics.top_professions || []).map((p: any) => <li key={p.profession}>{p.profession}: {p.specialists}</li>)}</ul>
            </div>
            <div>
              <h3 className="section-h3">Активность предприятий</h3>
              <ul className="dir-list">{(analytics.enterprise_activity || []).map((e: any) => <li key={e.enterprise}>{e.enterprise}: {e.applications} заявок</li>)}</ul>
            </div>
          </div>
          <div>
            <h3 className="section-h3">Рекомендации</h3>
            <ul className="dir-list">{(analytics.recommendations || []).map((r: string, i: number) => <li key={i}>{r}</li>)}</ul>
          </div>
        </div>
      )}
    </div>
  );
}

function RegistryPage() {
  const [rows, setRows] = useState<any[]>([]);
  useEffect(() => { void get<any[]>('/api/internal/registry').then(setRows); }, []);
  return (
    <div className="stack-lg">
      <div className="page-top">
        <div>
          <h1 className="page-h1">Реестр награждённых</h1>
          <p className="page-sub">Единый реестр по результатам подписанных актов и завершённых наградных процедур.</p>
        </div>
      </div>
      <div className="card">
        <div className="table-scroll">
          <table className="data">
            <thead><tr><th>Кандидат</th><th>Профессия</th><th>Организация</th><th>Награда</th><th>Акт</th><th>Дата</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td><strong>{r.specialist_name || '—'}</strong></td>
                  <td>{r.profession || '—'}</td>
                  <td>{r.enterprise_name || '—'}</td>
                  <td>{r.award_type || '—'}</td>
                  <td>{r.act_number || '—'}</td>
                  <td className="tabular">{r.act_date || '—'}</td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={6} className="muted">Записей пока нет.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function UsersPage() {
  const [rows, setRows] = useState<any[]>([]);
  async function load() { setRows(await get<any[]>('/api/internal/users')); }
  useEffect(() => { void load(); }, []);
  async function approve(id: number) { await patch(`/api/internal/users/${id}/approve`, {}); await load(); }
  return (
    <div className="stack-lg">
      <div className="page-top">
        <div>
          <h1 className="page-h1">Пользователи</h1>
          <p className="page-sub">Учётные записи и подтверждение доступа для внешних кабинетов.</p>
        </div>
      </div>
      <div className="card">
        <div className="table-scroll">
          <table className="data">
            <thead><tr><th>ФИО</th><th>Логин</th><th>Роль</th><th>Организация</th><th>Доступ</th><th></th></tr></thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id}>
                  <td><strong>{u.full_name}</strong></td>
                  <td className="tabular">{u.login}</td>
                  <td>{u.role_label}</td>
                  <td>{u.enterprise_name || '—'}</td>
                  <td>{u.is_approved ? <span className="badge badge-ok">Подтверждён</span> : <span className="badge badge-warn">Ожидает</span>}</td>
                  <td>{!u.is_approved && <button className="btn btn-secondary btn-small" onClick={() => void approve(u.id)}>Подтвердить</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function InternalApp() {
  return (
    <Shell>
      <Routes>
        <Route index element={<ApplicationsList />} />
        <Route path="applications/:id" element={<ApplicationDetail />} />
        <Route path="rating" element={<RatingPage />} />
        <Route path="enterprises" element={<EnterprisesPage />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="registry" element={<RegistryPage />} />
        <Route path="users" element={<UsersPage />} />
      </Routes>
    </Shell>
  );
}
