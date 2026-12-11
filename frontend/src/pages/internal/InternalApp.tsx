import React, { useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../app/auth';
import { get, patch, post } from '../../shared/lib/api';

type AppRow = {
  id: number;
  public_number: string;
  flow: string;
  status: string;
  status_label: string;
  specialist_name?: string | null;
  enterprise_name?: string | null;
  award_type_label?: string | null;
  contest_nomination_title?: string | null;
  updated_at?: string | null;
};

const STATUS_BADGE: Record<string, string> = {
  DRAFT: 'badge-neutral',
  SUBMITTED: 'badge-warn',
  UNDER_REVIEW: 'badge-warn',
  RETURNED: 'badge-danger',
  APPROVED_FOR_SED: 'badge-info',
  SENT_TO_SED: 'badge-info',
  ACT_SIGNED: 'badge-ok',
  REGISTERED: 'badge-ok',
  REJECTED: 'badge-danger',
  ADMITTED: 'badge-info',
  JURY_SCORING: 'badge-info',
  PROTOCOL_READY: 'badge-info',
};
function badgeClass(status: string) { return STATUS_BADGE[status] || 'badge-neutral'; }
function formatDateRu(v?: string | null) {
  if (!v) return '—';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return v;
  return d.toLocaleDateString('ru-RU');
}

export function InternalApp() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [counts, setCounts] = useState({ apps: 0 });

  useEffect(() => {
    void get<AppRow[]>('/api/internal/applications').then((rows) => setCounts({ apps: rows.length })).catch(() => {});
  }, []);

  return (
    <div id="app-shell">
      <header className="app-header">
        <div className="app-header-inner">
          <div className="header-left">
            <button type="button" className="brand-title" onClick={() => nav('/internal')}>
              <span className="brand-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2l2.4 5.4L20 8.2l-4.1 3.9 1.1 5.7L12 15l-5 2.8 1.1-5.7L4 8.2l5.6-.8L12 2z" />
                </svg>
              </span>
              <span>Мастерство 48</span>
            </button>

            <nav className="app-nav" aria-label="Разделы системы">
              <NavLink to="/internal" end style={({ isActive }) => ({ textDecoration: 'none' })}>
                {({ isActive }) => (
                  <span className="nav-item" style={{ fontWeight: isActive ? 600 : 500, color: isActive ? 'var(--brand-700)' : undefined }}>
                    Заявки
                    <span className="nav-count tabular">{counts.apps}</span>
                  </span>
                )}
              </NavLink>
              <NavLink to="/internal/monitoring" className="nav-item" style={({ isActive }) => ({ textDecoration: 'none', fontWeight: isActive ? 600 : 500, color: isActive ? 'var(--brand-700)' : undefined })}>Мониторинг</NavLink>
              <NavLink to="/internal/registry" className="nav-item" style={({ isActive }) => ({ textDecoration: 'none', fontWeight: isActive ? 600 : 500, color: isActive ? 'var(--brand-700)' : undefined })}>Реестр наград</NavLink>
              <NavLink to="/internal/enterprises" className="nav-item" style={({ isActive }) => ({ textDecoration: 'none', fontWeight: isActive ? 600 : 500, color: isActive ? 'var(--brand-700)' : undefined })}>Предприятия</NavLink>
              <NavLink to="/internal/analytics" className="nav-item" style={({ isActive }) => ({ textDecoration: 'none', fontWeight: isActive ? 600 : 500, color: isActive ? 'var(--brand-700)' : undefined })}>Аналитика</NavLink>
            </nav>
          </div>

          <div className="header-right">
            <div className="user-meta">
              <div className="user-name">{user?.full_name}</div>
              <div className="user-role">{user?.role_label || 'Сотрудник МПИН'}</div>
            </div>
            <button type="button" className="btn btn-secondary btn-logout" onClick={() => { logout(); nav('/login/internal'); }}>Выйти</button>
          </div>
        </div>
      </header>

      <main id="main-area" className="app-main">
        <Routes>
          <Route index element={<ApplicationsList onCount={(n) => setCounts({ apps: n })} />} />
          <Route path="applications/:id" element={<ApplicationDetail />} />
          <Route path="monitoring" element={<MonitoringPage />} />
          <Route path="registry" element={<RegistryPage />} />
          <Route path="enterprises" element={<EnterprisesPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
        </Routes>
      </main>
    </div>
  );
}

function ApplicationsList({ onCount }: { onCount: (n: number) => void }) {
  const [items, setItems] = useState<AppRow[]>([]);
  const [q, setQ] = useState('');
  const [flow, setFlow] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (flow) params.set('flow', flow);
      if (status) params.set('status', status);
      const rows = await get<AppRow[]>(`/api/internal/applications${params.toString() ? `?${params.toString()}` : ''}`);
      setItems(rows);
      onCount(rows.length);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { void load(); }, []);

  return (
    <section className="stack-lg">
      <div className="page-top">
        <div>
          <h1 className="page-h1">Реестр заявок и представлений</h1>
          <p className="page-sub">Поступившие из личных кабинетов предприятий, колледжей СПО и участников представления на награды и конкурсные заявки</p>
        </div>
      </div>

      <div className="card">
        <div className="toolbar-row">
          <div className="toolbar-filters">
            <input type="search" className="input input-search" placeholder="Поиск по номеру, ФИО, предприятию…" aria-label="Поиск заявок" value={q} onChange={(e) => setQ(e.target.value)} />
            <select className="select" style={{ maxWidth: 230 }} aria-label="Фильтр по потоку" value={flow} onChange={(e) => setFlow(e.target.value)}>
              <option value="">Все потоки</option>
              <option value="AWARD">Региональные награды</option>
              <option value="CONTEST">Конкурс «Лучший по профессии»</option>
            </select>
            <select className="select" style={{ maxWidth: 220 }} aria-label="Фильтр по статусу" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">Все статусы</option>
              <option value="SUBMITTED">Отправлено</option>
              <option value="UNDER_REVIEW">На проверке МПИН</option>
              <option value="RETURNED">Требуется доработка</option>
              <option value="APPROVED_FOR_SED">Готово к выгрузке</option>
              <option value="SENT_TO_SED">Выгружено в СЭД</option>
              <option value="ACT_SIGNED">Акт подписан</option>
              <option value="ADMITTED">Допущен к конкурсу</option>
              <option value="JURY_SCORING">Оценка комиссии</option>
            </select>
            <button className="btn btn-secondary" onClick={() => void load()}>Найти</button>
          </div>
        </div>

        <div className="table-scroll">
          <table className="data">
            <thead>
              <tr>
                <th>Номер заявки</th>
                <th>Поток</th>
                <th>Специалист</th>
                <th>Предприятие</th>
                <th>Вид награды / Номинация</th>
                <th>Статус</th>
                <th>Обновлено</th>
                <th className="text-right">Карточка</th>
              </tr>
            </thead>
            <tbody>
              {items.map((a) => (
                <tr key={a.id}>
                  <td className="tabular"><strong>{a.public_number}</strong></td>
                  <td>{a.flow === 'AWARD' ? 'Региональная награда' : 'Конкурс'}</td>
                  <td>{a.specialist_name || '—'}</td>
                  <td>{a.enterprise_name || '—'}</td>
                  <td>{a.award_type_label || a.contest_nomination_title || '—'}</td>
                  <td><span className={`badge ${badgeClass(a.status)}`}>{a.status_label}</span></td>
                  <td className="tabular">{formatDateRu(a.updated_at)}</td>
                  <td className="text-right"><Link to={`/internal/applications/${a.id}`} className="link-btn">Открыть</Link></td>
                </tr>
              ))}
              {!loading && items.length === 0 && (
                <tr><td colSpan={8} style={{ padding: 36, textAlign: 'center', color: 'var(--fg-muted)' }}>Заявки по заданным условиям фильтрации не найдены.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function ApplicationDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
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
    <section className="stack-lg">
      <div className="page-top">
        <div>
          <button type="button" className="back-crumb" onClick={() => nav('/internal')}>← К реестру заявок</button>
          <h1 className="page-h1">Заявка {app.public_number}</h1>
          <p className="page-sub">{app.enterprise_name || '—'} · {app.specialist_name || '—'}</p>
        </div>
        <span className={`badge ${badgeClass(app.status)}`}>{app.status_label}</span>
      </div>

      {error && <div className="notice notice-err">{error}</div>}

      <section className="card">
        <div className="card-head">
          <h2 className="section-h2">Сведения о кандидате и заявке</h2>
        </div>
        <dl className="dl-grid">
          <div><dt>Кандидат</dt><dd>{app.specialist_name || '—'}</dd></div>
          <div><dt>Профессия / разряд</dt><dd>{app.profession_title || '—'}{app.qualification_grade ? ` · ${app.qualification_grade} разряд` : ''}{app.is_mentor ? ' · наставник' : ''}</dd></div>
          <div><dt>Организация</dt><dd>{app.enterprise_name || '—'}</dd></div>
          <div><dt>Должность</dt><dd>{app.position_title || '—'}</dd></div>
          <div><dt>Поток</dt><dd>{app.flow === 'AWARD' ? 'Региональная награда' : 'Конкурс «Лучший по профессии»'}</dd></div>
          <div><dt>Основание</dt><dd>{app.award_type_label || app.contest_nomination_title || '—'}</dd></div>
          <div><dt>Номер ходатайства</dt><dd>{app.petition_number || '—'}</dd></div>
          <div><dt>Отраслевой стаж (расчёт)</dt><dd className="tabular">{app.tenure_summary_years != null ? `${Number(app.tenure_summary_years).toFixed(2)} лет` : '—'}</dd></div>
          <div className="col-span-2"><dt>Производственные показатели</dt><dd>{app.achievements_text || '—'}</dd></div>
        </dl>
      </section>

      <section className="card stack-md">
        <div className="card-head">
          <h2 className="section-h2">Периоды стажа</h2>
          {canManage && (
            <button className="btn btn-secondary" disabled={!!busy} onClick={() => void runAction('tenure', () => post(`/api/internal/applications/${id}/tenure/extract`, {}))}>
              {busy === 'tenure' ? 'Извлечение…' : 'Проверить стаж'}
            </button>
          )}
        </div>
        <div className="table-scroll">
          <table className="data">
            <thead>
              <tr>
                <th>Организация</th>
                <th>Должность</th>
                <th>Период</th>
                <th>Лет</th>
                <th>Отраслевой</th>
                <th>Источник</th>
              </tr>
            </thead>
            <tbody>
              {(app.tenure_records || []).map((r: any) => (
                <tr key={r.id}>
                  <td>{r.organization_name}</td>
                  <td>{r.position_title || '—'}</td>
                  <td className="tabular">{formatDateRu(r.start_date)} — {r.end_date ? formatDateRu(r.end_date) : 'по н.в.'}</td>
                  <td className="tabular">{r.years != null ? Number(r.years).toFixed(2) : '—'}</td>
                  <td>{r.is_industry ? <span className="badge badge-ok">Да</span> : <span className="badge badge-neutral">Нет</span>}</td>
                  <td>{r.source === 'AGENT' ? <span className="badge badge-info">извлечено</span> : <span className="badge badge-neutral">вручную</span>}</td>
                </tr>
              ))}
              {(!app.tenure_records || app.tenure_records.length === 0) && <tr><td colSpan={6} className="muted">Периоды не указаны.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card stack-md">
        <div className="card-head" style={{ marginBottom: 0 }}>
          <div>
            <h2 className="section-h2">Краткое заключение по кандидату</h2>
            <p className="page-sub">Подготовлено автоматически по данным карточки для ускорения рассмотрения.</p>
          </div>
          {canManage && <button className="btn btn-secondary" disabled={!!busy} onClick={() => void runAction('brief', () => post(`/api/internal/applications/${id}/brief`, {}))}>{busy === 'brief' ? 'Подготовка…' : 'Сформировать заключение'}</button>}
        </div>
        <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.55, fontSize: '0.9375rem' }}>{app.ai_brief_text || 'Заключение ещё не сформировано.'}</div>
      </section>

      <section className="card stack-md">
        <div className="card-head">
          <h2 className="section-h2">Решение</h2>
          <span className={`badge ${badgeClass(app.status)}`}>{app.status_label}</span>
        </div>
        <div className="form-grid-3">
          <div><label className="label" htmlFor="internal_comment">Комментарий / причина возврата</label><input id="internal_comment" className="input" value={comment} onChange={(e) => setComment(e.target.value)} /></div>
          <div><label className="label" htmlFor="internal_act_number">Номер акта (для реестра)</label><input id="internal_act_number" className="input" value={actNumber} onChange={(e) => setActNumber(e.target.value)} placeholder="Распоряжение № ..." /></div>
          <div><label className="label" htmlFor="internal_act_date">Дата акта</label><input id="internal_act_date" className="input tabular" type="date" value={actDate} onChange={(e) => setActDate(e.target.value)} /></div>
        </div>
        <div className="form-actions" style={{ justifyContent: 'flex-start' }}>
          {canManage && <button className="btn btn-secondary" disabled={!!busy} onClick={() => void setStatus('UNDER_REVIEW')}>Взять в работу</button>}
          {canManage && <button className="btn btn-secondary" disabled={!!busy} onClick={() => void setStatus('RETURNED')}>На доработку</button>}
          {canManage && app.flow === 'AWARD' && <button className="btn btn-secondary" disabled={!!busy} onClick={() => void setStatus('APPROVED_FOR_SED')}>Готово к выгрузке</button>}
          {canManage && app.flow === 'AWARD' && <button className="btn btn-primary" disabled={!!busy} onClick={() => void runAction('sed', () => post(`/api/internal/applications/${id}/sed-export`, {}))}>Сформировать пакет для СЭД</button>}
          {canManage && <button className="btn btn-primary" disabled={!!busy} onClick={() => void setStatus('ACT_SIGNED')}>Внести акт / завершить</button>}
          {canManage && app.flow === 'CONTEST' && <button className="btn btn-secondary" disabled={!!busy} onClick={() => void setStatus('ADMITTED')}>Допустить к конкурсу</button>}
          {canManage && app.flow === 'CONTEST' && <button className="btn btn-secondary" disabled={!!busy} onClick={() => void setStatus('JURY_SCORING')}>На оценку комиссии</button>}
          {canManage && app.flow === 'CONTEST' && <button className="btn btn-secondary" disabled={!!busy} onClick={() => void setStatus('PROTOCOL_READY')}>Протокол сформирован</button>}
        </div>
      </section>

      <section className="card stack-md">
        <div className="card-head"><h2 className="section-h2">История статусов</h2></div>
        <div className="table-scroll">
          <table className="data">
            <thead><tr><th>Когда</th><th>Статус</th><th>Комментарий</th></tr></thead>
            <tbody>
              {(app.status_history || []).map((h: any) => (
                <tr key={h.id}>
                  <td className="tabular">{formatDateRu(h.created_at)}</td>
                  <td>{h.to_status_label || h.to_status}</td>
                  <td>{h.comment || '—'}</td>
                </tr>
              ))}
              {(!app.status_history || app.status_history.length === 0) && <tr><td colSpan={3} className="muted">История пуста.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}

function MonitoringPage() {
  const [data, setData] = useState<any>(null);
  useEffect(() => { void get<any>('/api/internal/dashboard').then(setData).catch(() => {}); }, []);
  if (!data) return <div className="page-loading">Загрузка…</div>;

  const byStatus = data.by_status || [];
  const byEnterprise = data.by_enterprise || [];

  return (
    <section className="stack-lg">
      <div className="page-top">
        <div>
          <h1 className="page-h1">Мониторинг</h1>
          <p className="page-sub">Оперативная сводка по заявкам, статусам и предприятиям.</p>
        </div>
      </div>

      <div className="form-grid-3 tabular">
        <div className="card">
          <div style={{ fontSize: '0.8125rem', color: 'var(--fg-muted)' }}>Всего заявок</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, margin: '4px 0' }}>{data.total_applications ?? 0}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--fg-muted)' }}>по всем потокам</div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.8125rem', color: 'var(--fg-muted)' }}>На рассмотрении</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, margin: '4px 0' }}>{data.in_review ?? 0}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--fg-muted)' }}>требуют внимания</div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.8125rem', color: 'var(--fg-muted)' }}>В реестре</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, margin: '4px 0' }}>{data.awarded ?? 0}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--fg-muted)' }}>акты подписаны</div>
        </div>
      </div>

      <div className="card stack-md">
        <div className="card-head"><h2 className="section-h2">Воронка по статусам</h2></div>
        <div className="table-scroll">
          <table className="data">
            <thead><tr><th>Статус</th><th className="text-right">Количество</th></tr></thead>
            <tbody>
              {byStatus.map((s: any) => (
                <tr key={s.status}><td>{s.label || s.status}</td><td className="tabular text-right"><strong>{s.count}</strong></td></tr>
              ))}
              {byStatus.length === 0 && <tr><td colSpan={2} className="muted">Нет данных.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card stack-md">
        <div className="card-head"><h2 className="section-h2">По предприятиям</h2></div>
        <div className="table-scroll">
          <table className="data">
            <thead><tr><th>Предприятие</th><th className="text-right">Заявок</th></tr></thead>
            <tbody>
              {byEnterprise.map((e: any, i: number) => (
                <tr key={i}><td>{e.enterprise_name || '—'}</td><td className="tabular text-right"><strong>{e.count}</strong></td></tr>
              ))}
              {byEnterprise.length === 0 && <tr><td colSpan={2} className="muted">Нет данных.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function RegistryPage() {
  const [rows, setRows] = useState<any[]>([]);
  useEffect(() => { void get<any[]>('/api/internal/registry').then(setRows).catch(() => {}); }, []);
  return (
    <section className="stack-lg">
      <div className="page-top">
        <div>
          <h1 className="page-h1">Реестр награждённых</h1>
          <p className="page-sub">Подтверждённые записи по подписанным актам.</p>
        </div>
      </div>
      <div className="card">
        <div className="table-scroll">
          <table className="data">
            <thead><tr><th>Кандидат</th><th>Профессия</th><th>Организация</th><th>Награда</th><th>Акт</th><th>Дата</th></tr></thead>
            <tbody>
              {rows.map((r: any) => (
                <tr key={r.id}>
                  <td><strong>{r.specialist_name}</strong></td>
                  <td>{r.profession_title || '—'}</td>
                  <td>{r.enterprise_name || '—'}</td>
                  <td>{r.award_type_label || '—'}</td>
                  <td>{r.act_number || '—'}</td>
                  <td className="tabular">{formatDateRu(r.act_date)}</td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={6} style={{ padding: 36, textAlign: 'center', color: 'var(--fg-muted)' }}>Записей пока нет.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function EnterprisesPage() {
  const [rows, setRows] = useState<any[]>([]);
  useEffect(() => { void get<any[]>('/api/internal/enterprises').then(setRows).catch(() => {}); }, []);
  return (
    <section className="stack-lg">
      <div className="page-top">
        <div>
          <h1 className="page-h1">Предприятия и квоты</h1>
          <p className="page-sub">Организации-участники, численность и использование квот.</p>
        </div>
      </div>
      <div className="card">
        <div className="table-scroll">
          <table className="data">
            <thead><tr><th>Предприятие</th><th>ИНН</th><th className="text-right">Штат</th><th>Отрасль</th></tr></thead>
            <tbody>
              {rows.map((e: any) => (
                <tr key={e.id}>
                  <td><strong>{e.short_name || e.full_name}</strong><div style={{ fontSize: '0.75rem', color: 'var(--fg-muted)' }}>{e.full_name}</div></td>
                  <td className="tabular">{e.inn || '—'}</td>
                  <td className="tabular text-right">{e.headcount ?? '—'}</td>
                  <td>{e.industry || '—'}</td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={4} style={{ padding: 36, textAlign: 'center', color: 'var(--fg-muted)' }}>Нет данных.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function AnalyticsPage() {
  const [query, setQuery] = useState('Покажи сводку по заявкам и рискам');
  const [answer, setAnswer] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  async function run() {
    setBusy(true);
    try { setAnswer(await post<any>('/api/internal/analytics', { query })); }
    finally { setBusy(false); }
  }
  useEffect(() => { void run(); }, []);
  return (
    <section className="stack-lg">
      <div className="page-top">
        <div>
          <h1 className="page-h1">Аналитика</h1>
          <p className="page-sub">Сводка по данным системы (только чтение).</p>
        </div>
      </div>
      <div className="card stack-md">
        <div className="form-grid-2" style={{ alignItems: 'end' }}>
          <div>
            <label className="label" htmlFor="analytics-q">Запрос</label>
            <input id="analytics-q" className="input" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <div>
            <button className="btn btn-primary" disabled={busy} onClick={() => void run()}>{busy ? 'Формирование…' : 'Сформировать сводку'}</button>
          </div>
        </div>
        {answer && (
          <div className="notice notice-ok" style={{ whiteSpace: 'pre-wrap' }}>{answer.answer}</div>
        )}
      </div>
    </section>
  );
}
