import React, { useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../app/auth';
import { downloadFile, get, openFile, patch, post, put, upload } from '../../shared/lib/api';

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

function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number | null | undefined>>) {
  const esc = (v: any) => {
    const s = v == null ? '' : String(v);
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const bom = '\uFEFF';
  const body = [headers, ...rows].map((r) => r.map(esc).join(';')).join('\n');
  const blob = new Blob([bom + body], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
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
              <NavLink to="/internal" end className="nav-item" style={{ textDecoration: 'none' }}>
                Заявки
                <span className="nav-count tabular">{counts.apps}</span>
              </NavLink>
              <NavLink to="/internal/rating" className="nav-item" style={{ textDecoration: 'none' }}>Рейтинг профессий</NavLink>
              <NavLink to="/internal/enterprises" className="nav-item" style={{ textDecoration: 'none' }}>Предприятия</NavLink>
              <NavLink to="/internal/monitoring" className="nav-item" style={{ textDecoration: 'none' }}>Мониторинг</NavLink>
              <NavLink to="/internal/registry" className="nav-item" style={{ textDecoration: 'none' }}>Реестр актов</NavLink>
              <NavLink to="/internal/analytics" className="nav-item" style={{ textDecoration: 'none' }}>Аналитика</NavLink>
              <NavLink to="/internal/rights" className="nav-item" style={{ textDecoration: 'none' }}>Права доступа</NavLink>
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
          <Route path="rating" element={<RatingPage />} />
          <Route path="monitoring" element={<MonitoringPage />} />
          <Route path="registry" element={<RegistryPage />} />
          <Route path="enterprises" element={<EnterprisesPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="rights" element={<RightsPage />} />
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
                <th>Стаж</th>
                <th className="text-center">Полнота</th>
                <th>Статус</th>
                <th className="text-right">Открыть</th>
              </tr>
            </thead>
            <tbody>
              {items.map((a: any) => (
                <tr key={a.id}>
                  <td className="tabular"><strong>{a.public_number}</strong></td>
                  <td>{a.flow === 'AWARD' ? 'Региональная награда' : 'Конкурс'}</td>
                  <td>{a.specialist_name || '—'}</td>
                  <td>{a.enterprise_name || '—'}</td>
                  <td>{a.award_type_label || a.contest_nomination_title || '—'}</td>
                  <td className="tabular">{a.tenure_summary_years != null ? `${Number(a.tenure_summary_years).toFixed(2)} лет` : '—'}</td>
                  <td className="text-center">
                    {a.consent_pd ? <span className="badge badge-ok">есть</span> : <span className="badge badge-neutral">—</span>}
                  </td>
                  <td><span className={`badge ${badgeClass(a.status)}`}>{a.status_label}</span></td>
                  <td className="text-right"><Link to={`/internal/applications/${a.id}`} className="link-btn">Открыть</Link></td>
                </tr>
              ))}
              {!loading && items.length === 0 && (
                <tr><td colSpan={9} style={{ padding: 36, textAlign: 'center', color: 'var(--fg-muted)' }}>Заявки по заданным условиям фильтрации не найдены.</td></tr>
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
  const [actionNotice, setActionNotice] = useState('');

  async function load() {
    setError('');
    try { setApp(await get<any>(`/api/internal/applications/${id}`)); }
    catch (e) { setError(e instanceof Error ? e.message : 'Ошибка загрузки'); }
  }
  useEffect(() => { void load(); }, [id]);

  async function runAction(name: string, fn: () => Promise<any>) {
    setBusy(name); setError(''); setActionNotice('');
    try {
      const res = await fn();
      if (res && typeof res === 'object') {
        const messages = Array.isArray(res.messages) ? res.messages : Array.isArray(res?.extraction?.messages) ? res.extraction.messages : null;
        if (messages) setActionNotice(messages.join(' '));
        else if (res.message) setActionNotice(String(res.message));
        else if (res.ai_brief_text) setActionNotice('Заключение по кандидату сформировано.');
        else if (res.package_id || res.sed_package_id) setActionNotice('Пакет выгрузки для СЭД сформирован.');
      }
      await load();
    }
    catch (e) { setError(e instanceof Error ? e.message : 'Ошибка'); }
    finally { setBusy(''); }
  }

  async function setStatus(status: string) {
    await runAction(status, () => patch(`/api/internal/applications/${id}/status`, { status, comment: comment || null, act_number: actNumber || null, act_date: actDate || null }));
  }

  if (!app && !error) return <div className="page-loading">Загрузка…</div>;
  if (!app) return <div className="notice notice-err">{error}</div>;

  const canManage = user?.role !== 'JURY';
  const tenureTotal = (app.tenure_records || [])
    .filter((r: any) => r.is_industry)
    .reduce((s: number, r: any) => s + (Number(r.years) || 0), 0);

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
      {actionNotice && <div className="notice notice-ok">{actionNotice}</div>}

      <section className="card">
        <div className="card-head">
          <h2 className="section-h2">Предприятие и специалист</h2>
        </div>
        <dl className="dl-grid">
          <div><dt>Предприятие-заявитель</dt><dd>{app.enterprise_name || '—'}</dd></div>
          <div><dt>Годовая наградная квота</dt><dd className="tabular">{app.quota_info || 'Рассчитывается автоматически'}</dd></div>
          <div><dt>Базовая профессия и разряд</dt><dd>{app.profession_title || '—'}{app.qualification_grade ? ` · ${app.qualification_grade} разряд` : ''}{app.is_mentor ? ' · наставник' : ''}</dd></div>
          <div><dt>Сквозной рейтинг по профессии</dt><dd className="tabular">{app.rating_score != null ? Number(app.rating_score).toFixed(2) : '—'}</dd></div>
          <div><dt>Межмедальный интервал</dt><dd>{app.interval_ok == null ? 'Не проверялся' : app.interval_ok ? 'Соблюдён' : 'Не соблюдён'}</dd></div>
          <div><dt>Должность</dt><dd>{app.position_title || '—'}</dd></div>
        </dl>
      </section>

      <section className="card">
        <div className="card-head">
          <h2 className="section-h2">Параметры представления и заслуги</h2>
        </div>
        <dl className="dl-grid">
          <div><dt>Вид награды / Номинация конкурса</dt><dd>{app.award_type_label || app.contest_nomination_title || '—'}</dd></div>
          <div><dt>Реквизиты письма-ходатайства / заявки</dt><dd>{app.petition_number || '—'}</dd></div>
          <div className="col-span-2"><dt>Нормативное требование к стажу</dt><dd className="tabular">{app.required_tenure_years != null ? `Не менее ${app.required_tenure_years} лет` : '—'}</dd></div>
          <div className="col-span-2"><dt>Производственные показатели, рацпредложения и наставничество (за 3 года)</dt><dd>{app.achievements_text || '—'}</dd></div>
        </dl>
      </section>

      <section className="card stack-lg">
        <h2 className="section-h2">Сводка досье</h2>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 8 }}>
            <h3 className="section-h3" style={{ margin: 0 }}>1.1 Периоды стажа</h3>
            {canManage && <button type="button" className="link-btn" style={{ minHeight: 32, padding: '2px 6px' }} disabled={!!busy} onClick={() => void runAction('tenure', () => post(`/api/internal/applications/${id}/tenure/extract`, {}))}>{busy === 'tenure' ? 'Проверка…' : 'Проверить стаж'}</button>}
          </div>
          <div className="table-scroll">
            <table className="data">
              <thead>
                <tr>
                  <th>№</th>
                  <th>Период работы</th>
                  <th>Предприятие и цех</th>
                  <th>Должность / разряд</th>
                  <th>Вид стажа</th>
                  <th className="text-right">Лет</th>
                  <th>Основание</th>
                </tr>
              </thead>
              <tbody>
                {(app.tenure_records || []).map((r: any, i: number) => (
                  <tr key={r.id || i}>
                    <td className="tabular">{i + 1}</td>
                    <td className="tabular">{formatDateRu(r.start_date)} — {r.end_date ? formatDateRu(r.end_date) : 'по н.в.'}</td>
                    <td>{r.organization_name}</td>
                    <td>{r.position_title || '—'}</td>
                    <td>{r.is_industry ? 'Производственный' : 'Общий'}</td>
                    <td className="text-right tabular">{r.years != null ? Number(r.years).toFixed(2) : '—'}</td>
                    <td>{r.source === 'AGENT' ? 'извлечено' : 'вручную'}</td>
                  </tr>
                ))}
                {(!app.tenure_records || app.tenure_records.length === 0) && <tr><td colSpan={7} className="muted">Периоды не указаны.</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="tabular" style={{ marginTop: 8, fontSize: '0.84375rem', color: 'var(--fg-secondary)' }}>
            Подтверждённый отраслевой стаж: <strong>{tenureTotal.toFixed(2)} лет</strong>
          </div>
        </div>

        <div>
          <h3 className="section-h3" style={{ margin: '0 0 8px' }}>1.2 Оценки конкурсной комиссии</h3>
          <p style={{ margin: 0, fontStyle: 'italic', color: 'var(--fg-muted)' }}>
            {app.flow === 'CONTEST' ? 'Оценки вносятся по итогам конкурсных испытаний.' : 'Конкурсные оценки по данной карточке не вносились.'}
          </p>
        </div>

        <div>
          <h3 className="section-h3" style={{ margin: '0 0 8px' }}>1.3 Приложенные документы</h3>
          <div className="stack-md">
            {(app.files || []).length === 0 && <div className="muted">Документы не прикреплены.</div>}
            {(app.files || []).map((f: any) => (
              <div key={f.id} className="upload-slot">
                <div className="upload-slot-info">
                  <div style={{ fontWeight: 600 }}>{f.original_name}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--fg-muted)' }}>{f.doc_type_label || f.doc_type} · {formatDateRu(f.created_at)}</div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" className="link-btn" onClick={() => void openFile(`/api/internal/files/${f.id}`)}>Открыть</button>
                  <button type="button" className="link-btn" onClick={() => void downloadFile(`/api/internal/files/${f.id}`, f.original_name)}>Скачать</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="card stack-md">
        <div className="card-head" style={{ marginBottom: 0 }}>
          <h2 className="section-h2">Краткое заключение по кандидату</h2>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {canManage && <button type="button" className="btn btn-secondary" disabled={!!busy} onClick={() => void runAction('brief', () => post(`/api/internal/applications/${id}/brief`, {}))}>{busy === 'brief' ? 'Подготовка…' : 'Сформировать заключение'}</button>}
          </div>
        </div>
        {/* Keep this text for e2e/clarity */}
        <div className="muted" style={{ fontSize: '0.8125rem' }}>Сведения о кандидате и заявке сведены в краткое заключение для проверки.</div>
        <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.55, fontSize: '0.9375rem', padding: 12, border: '1px solid var(--border-table)', borderRadius: 'var(--radius-md)', background: 'var(--bg-subtle)' }}>
          {app.ai_brief_text || 'Заключение ещё не сформировано. Нажмите «Обновить».'}
        </div>
      </section>

      <section className="card" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <h2 className="section-h2">Решение</h2>
          <span className={`badge ${badgeClass(app.status)}`}>{app.status_label}</span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginLeft: 'auto' }}>
          <button type="button" className="btn btn-secondary" onClick={() => void openFile(`/api/internal/applications/${id}/extract`)}>Выписка (PDF)</button>
          {canManage && <button type="button" className="btn btn-secondary" disabled={!!busy} onClick={() => void setStatus('RETURNED')}>На доработку</button>}
          {canManage && app.flow === 'AWARD' && <button type="button" className="btn btn-primary" disabled={!!busy} onClick={() => void runAction('sed', () => post(`/api/internal/applications/${id}/sed-export`, {}))}>Выгрузить в СЭД «ДЕЛО»</button>}
          {canManage && <button type="button" className="btn btn-primary" disabled={!!busy} onClick={() => void setStatus('ACT_SIGNED')}>Внести акт в реестр</button>}
        </div>
      </section>

      <section className="card stack-md">
        <div className="card-head"><h2 className="section-h2">Действия и комментарий</h2></div>
        <div className="form-grid-3">
          <div><label className="label" htmlFor="internal_comment">Комментарий / причина возврата</label><input id="internal_comment" className="input" value={comment} onChange={(e) => setComment(e.target.value)} /></div>
          <div><label className="label" htmlFor="internal_act_number">Номер акта (для реестра)</label><input id="internal_act_number" className="input" value={actNumber} onChange={(e) => setActNumber(e.target.value)} placeholder="Распоряжение № ..." /></div>
          <div><label className="label" htmlFor="internal_act_date">Дата акта</label><input id="internal_act_date" className="input tabular" type="date" value={actDate} onChange={(e) => setActDate(e.target.value)} /></div>
        </div>
        <div className="form-actions" style={{ justifyContent: 'flex-start' }}>
          {canManage && <button type="button" className="btn btn-secondary" disabled={!!busy} onClick={() => void setStatus('UNDER_REVIEW')}>Взять в работу</button>}
          {canManage && app.flow === 'AWARD' && <button type="button" className="btn btn-secondary" disabled={!!busy} onClick={() => void setStatus('APPROVED_FOR_SED')}>Готово к выгрузке</button>}
          {canManage && app.flow === 'CONTEST' && <button type="button" className="btn btn-secondary" disabled={!!busy} onClick={() => void setStatus('ADMITTED')}>Допустить к конкурсу</button>}
          {canManage && app.flow === 'CONTEST' && <button type="button" className="btn btn-secondary" disabled={!!busy} onClick={() => void setStatus('JURY_SCORING')}>На оценку комиссии</button>}
          {canManage && app.flow === 'CONTEST' && <button type="button" className="btn btn-secondary" disabled={!!busy} onClick={() => void setStatus('PROTOCOL_READY')}>Протокол сформирован</button>}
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
  async function load() { try { setData(await get<any>('/api/internal/dashboard')); } catch {} }
  useEffect(() => { void load(); }, []);
  if (!data) return <div className="page-loading">Загрузка…</div>;

  const byStatus = Array.isArray(data.by_status) ? data.by_status : Object.entries(data.by_status || {}).map(([status, count]: any) => ({ status, label: (data.labels || {})[status] || status, count }));
  const byEnterprise = Array.isArray(data.by_enterprise) ? data.by_enterprise : [];
  const byAwardType = Array.isArray(data.by_award_type) ? data.by_award_type : [];
  const quotaPlan = Array.isArray(data.quota_plan) ? data.quota_plan : [];

  return (
    <section className="stack-lg">
      <div className="page-top">
        <div>
          <h1 className="page-h1">Мониторинг</h1>
          <p className="page-sub">Оперативная сводка по заявкам, статусам и предприятиям.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary" onClick={() => void load()}>Сформировать свод</button>
          <button type="button" className="btn btn-secondary" onClick={() => window.print()}>Печатная форма</button>
          <button type="button" className="btn btn-secondary" onClick={() => {
            const rows = byEnterprise.map((e: any) => [e.enterprise_name || '—', e.count]);
            downloadCsv('monitoring-masterstvo48.csv', ['Предприятие', 'Заявок'], rows);
          }}>Скачать отчёт</button>
        </div>
      </div>

      <div className="form-grid-3 tabular" style={{ gridTemplateColumns: 'repeat(5, minmax(0, 1fr))' }}>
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
          <div style={{ fontSize: '0.8125rem', color: 'var(--fg-muted)' }}>В СЭД</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, margin: '4px 0' }}>{data.in_sed ?? 0}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--fg-muted)' }}>выгрузка / согласование</div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.8125rem', color: 'var(--fg-muted)' }}>Актов подписано</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, margin: '4px 0' }}>{data.signed ?? data.awarded ?? 0}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--fg-muted)' }}>внесено в реестр</div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.8125rem', color: 'var(--fg-muted)' }}>Возвраты / уточнения</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, margin: '4px 0' }}>{data.returned ?? 0}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--fg-muted)' }}>ожидают реакции заявителя</div>
        </div>
      </div>

      <div className="form-grid-2">
        <div className="card stack-md">
          <div className="card-head"><h2 className="section-h2">По статусам</h2></div>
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
          <div className="card-head"><h2 className="section-h2">По типам наград</h2></div>
          <div className="table-scroll">
            <table className="data">
              <thead><tr><th>Награда</th><th className="text-right">Заявок</th></tr></thead>
              <tbody>
                {byAwardType.map((t: any) => (
                  <tr key={t.award_type}><td>{t.label || t.award_type}</td><td className="tabular text-right"><strong>{t.count}</strong></td></tr>
                ))}
                {byAwardType.length === 0 && <tr><td colSpan={2} className="muted">Нет данных.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card stack-md">
        <div className="card-head"><h2 className="section-h2">Свод по предприятиям</h2></div>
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

      <div className="card stack-md">
        <div className="card-head"><h2 className="section-h2">План по квотам наград по численности</h2></div>
        <div className="table-scroll">
          <table className="data">
            <thead><tr><th>Предприятие</th><th className="text-right">Штат</th><th className="text-right">Квота</th><th className="text-right">Использовано</th><th className="text-right">Остаток</th></tr></thead>
            <tbody>
              {quotaPlan.map((q: any, i: number) => (
                <tr key={i}>
                  <td>{q.enterprise_name || '—'}</td>
                  <td className="tabular text-right">{q.headcount_staff ?? '—'}</td>
                  <td className="tabular text-right">{q.annual_award_quota ?? '—'}</td>
                  <td className="tabular text-right">{q.used_award_quota_current_year ?? '—'}</td>
                  <td className="tabular text-right"><strong>{q.remaining_quota ?? '—'}</strong></td>
                </tr>
              ))}
              {quotaPlan.length === 0 && <tr><td colSpan={5} className="muted">Нет данных.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function RegistryPage() {
  const { user } = useAuth();
  const [rows, setRows] = useState<any[]>([]);
  const [links, setLinks] = useState<any[]>([]);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState<number | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const canManage = user?.role === 'MPIN_HEAD' || user?.role === 'MPIN_SPECIALIST';

  async function load() {
    const [r, l] = await Promise.all([
      get<any[]>('/api/internal/registry').catch(() => []),
      get<any[]>('/api/internal/account-links').catch(() => []),
    ]);
    setRows(r); setLinks(l);
  }
  useEffect(() => { void load(); }, []);

  const filtered = rows.filter((r: any) => {
    const hay = [r.public_number, r.specialist_name, r.enterprise_name, r.award_type_label, r.act_number].join(' ').toLowerCase();
    return !q || hay.includes(q.toLowerCase());
  });

  async function setLinkStatus(id: number, status: 'APPROVED' | 'REJECTED') {
    setBusy(id); setError(''); setNotice('');
    try {
      await patch(`/api/internal/account-links/${id}`, { status });
      setNotice(status === 'APPROVED' ? 'Запрос на привязку подтверждён.' : 'Запрос на привязку отклонён.');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка');
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="stack-lg">
      <div className="page-top">
        <div>
          <h1 className="page-h1">Реестр награждённых</h1>
          <p className="page-sub">Поиск по специалисту, предприятию, году и типу награды. Выписки доступны по принятому акту.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary" onClick={() => downloadCsv('reestr-nagrad-masterstvo48.csv', ['Номер заявки','Специалист','Предприятие','Награда','Номер акта','Дата акта','Год'], filtered.map((r: any) => [r.public_number, r.specialist_name, r.enterprise_name, r.award_type_label, r.act_number, r.act_date, r.award_year]))}>Скачать CSV реестра</button>
        </div>
      </div>

      {error && <div className="notice notice-err">{error}</div>}
      {notice && <div className="notice notice-ok">{notice}</div>}

      <div className="card">
        <div className="toolbar-row">
          <div className="toolbar-filters">
            <input className="input input-search" placeholder="Поиск по ФИО, предприятию, номеру акта…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Поиск по реестру" />
          </div>
        </div>
        <div className="table-scroll">
          <table className="data">
            <thead><tr><th>Номер заявки</th><th>Специалист</th><th>Предприятие</th><th>Награда</th><th>Акт</th><th>Дата</th></tr></thead>
            <tbody>
              {filtered.map((r: any) => (
                <tr key={r.id}>
                  <td className="tabular"><strong>{r.public_number}</strong></td>
                  <td>{r.specialist_name || '—'}</td>
                  <td>{r.enterprise_name || '—'}</td>
                  <td>{r.award_type_label || '—'}</td>
                  <td className="tabular">{r.act_number || '—'}</td>
                  <td className="tabular">{formatDateRu(r.act_date)}</td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td colSpan={6} style={{ padding: 36, textAlign: 'center', color: 'var(--fg-muted)' }}>Записи не найдены.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <section className="card">
        <div className="card-head">
          <h2 className="section-h2">Привязка учётных записей</h2>
        </div>
        <div className="table-scroll">
          <table className="data">
            <thead><tr><th>Пользователь</th><th>Организация</th><th>Контакт</th><th>Статус</th><th className="text-right">Действие</th></tr></thead>
            <tbody>
              {links.map((l: any) => (
                <tr key={l.id}>
                  <td><strong>{l.full_name}</strong><div style={{ fontSize: '0.75rem', color: 'var(--fg-muted)' }}>{l.login || '—'}</div></td>
                  <td>{l.enterprise_name || '—'}</td>
                  <td>{l.email || '—'}</td>
                  <td><span className={`badge ${l.status === 'APPROVED' ? 'badge-ok' : l.status === 'REJECTED' ? 'badge-danger' : 'badge-warn'}`}>{l.status === 'APPROVED' ? 'Подтверждено' : l.status === 'REJECTED' ? 'Отклонено' : 'Ожидает'}</span></td>
                  <td className="text-right">
                    {canManage && l.status === 'PENDING' ? (
                      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                        <button type="button" className="btn btn-secondary" disabled={busy === l.id} onClick={() => void setLinkStatus(l.id, 'REJECTED')}>Отклонить</button>
                        <button type="button" className="btn btn-primary" disabled={busy === l.id} onClick={() => void setLinkStatus(l.id, 'APPROVED')}>Подтвердить</button>
                      </div>
                    ) : <span className="muted">—</span>}
                  </td>
                </tr>
              ))}
              {links.length === 0 && <tr><td colSpan={5} style={{ padding: 16, color: 'var(--fg-muted)' }}>Запросов на привязку нет.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}

function EnterprisesPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [editing, setEditing] = useState<any | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function load() { setRows(await get<any[]>('/api/internal/enterprises').catch(() => [])); }
  useEffect(() => { void load(); }, []);

  async function doImport(file: File | null) {
    if (!file) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const res = await upload<any>('/api/internal/enterprises/import', file);
      setNotice(`Импорт завершён: создано ${res.created ?? 0}, обновлено ${res.updated ?? 0}, пропущено ${res.skipped ?? 0}.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка импорта');
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!editing) return;
    setBusy(true); setError('');
    try {
      const payload = {
        short_name: editing.short_name,
        full_name: editing.full_name,
        inn: editing.inn,
        ogrn: editing.ogrn,
        okved: editing.okved,
        headcount_staff: Number(editing.headcount_staff || 0),
        annual_award_quota: Number(editing.annual_award_quota || 0),
        used_award_quota_current_year: Number(editing.used_award_quota_current_year || 0),
        contact_person: editing.contact_person,
        contact_email: editing.contact_email,
        contact_phone: editing.contact_phone,
        address: editing.address,
      };
      if (editing.id) {
        await put(`/api/internal/enterprises/${editing.id}`, payload);
      } else {
        await post('/api/internal/enterprises', payload);
      }
      setEditing(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка сохранения');
    } finally { setBusy(false); }
  }

  return (
    <section className="stack-lg">
      <div className="page-top">
        <div>
          <h1 className="page-h1">Предприятия и наградные квоты</h1>
          <p className="page-sub">База предприятий-участников, лимиты наград и контроль использования квот.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <label className="btn btn-secondary" style={{ cursor: busy ? 'wait' : 'pointer' }}>
            Импорт CSV/XLSX
            <input type="file" accept=".csv,.xlsx" hidden onChange={(e) => { const f = e.target.files?.[0] ?? null; void doImport(f); e.currentTarget.value = ''; }} />
          </label>
          <button type="button" className="btn btn-primary" onClick={() => setEditing({ org_type: 'enterprise', full_name: '', short_name: '', inn: '', ogrn: '', okved: '', address: '', contact_person: '', contact_email: '', contact_phone: '', headcount_staff: 0, annual_award_quota: 0, used_award_quota_current_year: 0 })}>Добавить предприятие</button>
          <button type="button" className="btn btn-secondary" onClick={() => downloadCsv('predpriyatiya-masterstvo48.csv', ['Предприятие','ИНН','Штат','Годовая квота','Использовано','Остаток'], rows.map((r: any) => [r.short_name || r.full_name, r.inn, r.headcount_staff, r.annual_award_quota, r.used_award_quota_current_year, r.remaining_quota]))}>Скачать список</button>
        </div>
      </div>

      {error && <div className="notice notice-err">{error}</div>}
      {notice && <div className="notice notice-ok">{notice}</div>}

      {editing && (
        <section className="card stack-md">
          <div className="card-head">
            <h2 className="section-h2">Карточка предприятия</h2>
          </div>
          <div className="form-grid-3">
            <div className="col-span-2"><label className="label">Полное наименование</label><input className="input" value={editing.full_name || ''} onChange={(e) => setEditing({ ...editing, full_name: e.target.value })} /></div>
            <div><label className="label">Краткое наименование</label><input className="input" value={editing.short_name || ''} onChange={(e) => setEditing({ ...editing, short_name: e.target.value })} /></div>
            <div><label className="label">ИНН</label><input className="input tabular" value={editing.inn || ''} onChange={(e) => setEditing({ ...editing, inn: e.target.value })} /></div>
            <div><label className="label">ОКВЭД / отрасль</label><input className="input" value={editing.okved || ''} onChange={(e) => setEditing({ ...editing, okved: e.target.value })} /></div>
            <div><label className="label">Штатная численность</label><input className="input tabular" type="number" min={0} value={editing.headcount_staff ?? 0} onChange={(e) => setEditing({ ...editing, headcount_staff: e.target.value })} /></div>
            <div><label className="label">Годовая квота</label><input className="input tabular" type="number" min={0} value={editing.annual_award_quota ?? 0} onChange={(e) => setEditing({ ...editing, annual_award_quota: e.target.value })} /></div>
            <div><label className="label">Использовано в текущем году</label><input className="input tabular" type="number" min={0} value={editing.used_award_quota_current_year ?? 0} onChange={(e) => setEditing({ ...editing, used_award_quota_current_year: e.target.value })} /></div>
            <div><label className="label">Контактное лицо</label><input className="input" value={editing.contact_person || ''} onChange={(e) => setEditing({ ...editing, contact_person: e.target.value })} /></div>
            <div className="col-span-2"><label className="label">Адрес</label><input className="input" value={editing.address || ''} onChange={(e) => setEditing({ ...editing, address: e.target.value })} /></div>
            <div><label className="label">Телефон</label><input className="input" value={editing.contact_phone || ''} onChange={(e) => setEditing({ ...editing, contact_phone: e.target.value })} /></div>
            <div><label className="label">E-mail</label><input className="input" value={editing.contact_email || ''} onChange={(e) => setEditing({ ...editing, contact_email: e.target.value })} /></div>
          </div>
          <div className="form-actions" style={{ justifyContent: 'flex-start' }}>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void save()}>{busy ? 'Сохранение…' : 'Сохранить'}</button>
            <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>Отмена</button>
          </div>
        </section>
      )}

      <div className="card">
        <div className="card-head">
          <h2 className="section-h2">Зарегистрированные предприятия</h2>
        </div>
        <div className="table-scroll">
          <table className="data">
            <thead><tr><th>Предприятие</th><th>ИНН</th><th className="text-right">Штат</th><th className="text-right">Годовая квота</th><th className="text-right">Использовано</th><th className="text-right">Остаток</th><th className="text-right">Действие</th></tr></thead>
            <tbody>
              {rows.map((e: any) => (
                <tr key={e.id}>
                  <td><strong>{e.short_name || e.full_name}</strong><div style={{ fontSize: '0.75rem', color: 'var(--fg-muted)' }}>{e.full_name}</div></td>
                  <td className="tabular">{e.inn || '—'}</td>
                  <td className="tabular text-right">{e.headcount_staff ?? '—'}</td>
                  <td className="tabular text-right">{e.annual_award_quota ?? '—'}</td>
                  <td className="tabular text-right">{e.used_award_quota_current_year ?? '—'}</td>
                  <td className="tabular text-right">{e.remaining_quota ?? '—'}</td>
                  <td className="text-right"><button type="button" className="link-btn" onClick={() => setEditing({ ...e })}>Изменить</button></td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={7} style={{ padding: 36, textAlign: 'center', color: 'var(--fg-muted)' }}>Нет данных.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function AnalyticsPage() {
  const [answer, setAnswer] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  async function run() {
    setBusy(true);
    try { setAnswer(await get<any>('/api/internal/analytics')); }
    finally { setBusy(false); }
  }
  useEffect(() => { void run(); }, []);

  const reportText = answer
    ? [
        answer.headline || '',
        '',
        `Специалистов: ${answer.total_specialists ?? 0}`,
        `Предприятий: ${answer.total_enterprises ?? 0}`,
        `Заявок всего: ${answer.applications_total ?? 0}`,
        `Награды в работе: ${answer.awards_pipeline ?? 0}`,
        `Конкурсы в работе: ${answer.contests_pipeline ?? 0}`,
        '',
        'Рекомендации:',
        ...(answer.recommendations || []).map((r: string, i: number) => `${i + 1}. ${r}`),
      ].join('\n')
    : '';

  return (
    <section className="stack-lg">
      <div className="page-top">
        <div>
          <h1 className="page-h1">Аналитика, динамика и кадровый прогноз</h1>
          <p className="page-sub">Сводные показатели по заявкам, рейтингам и предприятиям. Сводка формируется по данным системы (только чтение).</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => void run()}>{busy ? 'Формирование…' : 'Сформировать сводку'}</button>
          <button type="button" className="btn btn-secondary" disabled={!answer} onClick={() => {
            const blob = new Blob([reportText], { type: 'text/plain;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a'); a.href = url; a.download = 'analitika-masterstvo48.txt'; a.click(); URL.revokeObjectURL(url);
          }}>Скачать отчёт</button>
        </div>
      </div>

      {answer && (
        <>
          <div className="form-grid-3 tabular" style={{ gridTemplateColumns: 'repeat(5, minmax(0, 1fr))' }}>
            <div className="card"><div style={{ fontSize: '0.8125rem', color: 'var(--fg-muted)' }}>Специалисты</div><div style={{ fontSize: '1.5rem', fontWeight: 700, margin: '4px 0' }}>{answer.total_specialists ?? 0}</div></div>
            <div className="card"><div style={{ fontSize: '0.8125rem', color: 'var(--fg-muted)' }}>Предприятия</div><div style={{ fontSize: '1.5rem', fontWeight: 700, margin: '4px 0' }}>{answer.total_enterprises ?? 0}</div></div>
            <div className="card"><div style={{ fontSize: '0.8125rem', color: 'var(--fg-muted)' }}>Заявок всего</div><div style={{ fontSize: '1.5rem', fontWeight: 700, margin: '4px 0' }}>{answer.applications_total ?? 0}</div></div>
            <div className="card"><div style={{ fontSize: '0.8125rem', color: 'var(--fg-muted)' }}>Награды в работе</div><div style={{ fontSize: '1.5rem', fontWeight: 700, margin: '4px 0' }}>{answer.awards_pipeline ?? 0}</div></div>
            <div className="card"><div style={{ fontSize: '0.8125rem', color: 'var(--fg-muted)' }}>Конкурсы в работе</div><div style={{ fontSize: '1.5rem', fontWeight: 700, margin: '4px 0' }}>{answer.contests_pipeline ?? 0}</div></div>
          </div>

          <div className="card stack-md">
            <div className="card-head"><h2 className="section-h2">Аналитическая сводка</h2></div>
            <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.55, fontSize: '0.9375rem', padding: 14, border: '1px solid var(--border-table)', borderRadius: 'var(--radius-md)', background: 'var(--bg-subtle)' }}>
              {answer.headline}
            </div>
            {(answer.recommendations || []).length > 0 && (
              <div>
                <div style={{ fontWeight: 600, marginBottom: 8 }}>Рекомендации</div>
                <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--fg-secondary)' }}>
                  {(answer.recommendations || []).map((r: string, i: number) => <li key={i} style={{ marginBottom: 6 }}>{r}</li>)}
                </ul>
              </div>
            )}
          </div>

          <div className="form-grid-2">
            <div className="card stack-md">
              <div className="card-head"><h2 className="section-h2">Рейтинг предприятий по активности</h2></div>
              <div className="table-scroll">
                <table className="data">
                  <thead><tr><th>Предприятие</th><th className="text-right">Заявок</th></tr></thead>
                  <tbody>
                    {(answer.enterprise_activity || []).map((e: any, i: number) => (
                      <tr key={i}><td>{e.enterprise || '—'}</td><td className="tabular text-right"><strong>{e.applications ?? 0}</strong></td></tr>
                    ))}
                    {(!answer.enterprise_activity || answer.enterprise_activity.length === 0) && <tr><td colSpan={2} className="muted">Нет данных.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card stack-md">
              <div className="card-head"><h2 className="section-h2">Профессии в системе</h2></div>
              <div className="table-scroll">
                <table className="data">
                  <thead><tr><th>Профессия</th><th className="text-right">Специалистов</th></tr></thead>
                  <tbody>
                    {(answer.top_professions || []).map((p: any, i: number) => (
                      <tr key={i}><td>{p.profession || '—'}</td><td className="tabular text-right"><strong>{p.specialists ?? 0}</strong></td></tr>
                    ))}
                    {(!answer.top_professions || answer.top_professions.length === 0) && <tr><td colSpan={2} className="muted">Нет данных.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

function RatingPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [profession, setProfession] = useState('');
  useEffect(() => {
    const q = profession ? `?profession=${encodeURIComponent(profession)}` : '';
    void get<any[]>(`/api/public/rating${q}`).then(setRows).catch(() => setRows([]));
  }, [profession]);
  const professions = Array.from(new Set(rows.map((r) => r.profession))).filter(Boolean);

  return (
    <section className="stack-lg">
      <div className="page-top">
        <div>
          <h1 className="page-h1">Сквозной рейтинг по каждой профессии</h1>
          <p className="page-sub">Итоговый балл формируется по результатам конкурсов, отраслевого стажа и наставничества.</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <label className="label" htmlFor="int-rating-prof" style={{ margin: 0 }}>Профессия:</label>
          <select id="int-rating-prof" className="select" style={{ width: 260 }} value={profession} onChange={(e) => setProfession(e.target.value)}>
            <option value="">Все рабочие профессии</option>
            {professions.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>
      <div className="card">
        <div className="table-scroll">
          <table className="data">
            <thead>
              <tr>
                <th className="text-center">Место</th>
                <th>Специалист</th>
                <th>Предприятие</th>
                <th>Профессия</th>
                <th className="text-right">Стаж</th>
                <th className="text-right">Ученики</th>
                <th className="text-right">Индекс</th>
                <th>Рекомендация</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={`${r.place}-${r.full_name}`}>
                  <td className="tabular text-center"><strong>{r.place}</strong></td>
                  <td><strong>{r.full_name}</strong>{r.is_mentor ? <div style={{ fontSize: '0.75rem', color: 'var(--brand-600)' }}>наставник</div> : null}</td>
                  <td>{r.enterprise_name}</td>
                  <td>{r.profession}{r.grade_label ? ` · ${r.grade_label}` : ''}</td>
                  <td className="text-right tabular">{r.industry_years != null ? Number(r.industry_years).toFixed(2) : '—'}</td>
                  <td className="text-right tabular">{r.apprentices_count ?? '—'}</td>
                  <td className="text-right tabular"><strong>{r.total_score != null ? Number(r.total_score).toFixed(2) : '—'}</strong></td>
                  <td><span className={`badge ${r.total_score >= 50 ? 'badge-ok' : r.total_score >= 35 ? 'badge-warn' : 'badge-neutral'}`}>{r.total_score >= 50 ? 'Высокий резерв' : r.total_score >= 35 ? 'Средний резерв' : 'Низкий резерв'}</span></td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={8} style={{ padding: 16, color: 'var(--fg-muted)' }}>Данные рейтинга пока не загружены.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function RightsPage() {
  const { user } = useAuth();
  const [integrations, setIntegrations] = useState<any[]>([]);
  const [savingKey, setSavingKey] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const canManage = user?.role === 'MPIN_HEAD' || user?.role === 'MPIN_SPECIALIST';

  async function load() {
    try { setIntegrations(await get<any[]>('/api/internal/integrations')); } catch { setIntegrations([]); }
  }
  useEffect(() => { void load(); }, []);

  async function saveIntegration(row: any) {
    setSavingKey(row.key); setError(''); setNotice('');
    try {
      await put(`/api/internal/integrations/${row.key}`, row);
      setNotice(`Настройки «${row.name}» сохранены.`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка сохранения');
    } finally { setSavingKey(''); }
  }

  const rows = [
    { action: 'Просмотр публичного портала и рейтинга', roles: { gov: true, mpin_spec: true, mpin_head: true, jury: true, ugs: true, org: true, public: true } },
    { action: 'Подача заявки / черновик / дозагрузка документов', roles: { gov: false, mpin_spec: false, mpin_head: false, jury: false, ugs: false, org: true, public: false } },
    { action: 'Просмотр заявок своей организации', roles: { gov: false, mpin_spec: false, mpin_head: false, jury: false, ugs: false, org: true, public: false } },
    { action: 'Просмотр всех заявок (внутренний контур)', roles: { gov: true, mpin_spec: true, mpin_head: true, jury: true, ugs: true, org: false, public: false } },
    { action: 'Проверка стажа / формирование заключения / смена статуса', roles: { gov: false, mpin_spec: true, mpin_head: true, jury: false, ugs: false, org: false, public: false } },
    { action: 'Выгрузка пакета в СЭД / формирование выписки', roles: { gov: false, mpin_spec: true, mpin_head: true, jury: false, ugs: false, org: false, public: false } },
    { action: 'Внесение акта в реестр', roles: { gov: false, mpin_spec: true, mpin_head: true, jury: false, ugs: false, org: false, public: false } },
    { action: 'Оценка конкурсантов (жюри)', roles: { gov: false, mpin_spec: false, mpin_head: false, jury: true, ugs: false, org: false, public: false } },
    { action: 'Управление предприятиями и квотами', roles: { gov: false, mpin_spec: true, mpin_head: true, jury: false, ugs: false, org: false, public: false } },
    { action: 'Импорт предприятий (CSV/XLSX)', roles: { gov: false, mpin_spec: true, mpin_head: true, jury: false, ugs: false, org: false, public: false } },
    { action: 'Аналитика и мониторинг (только чтение)', roles: { gov: true, mpin_spec: true, mpin_head: true, jury: true, ugs: true, org: false, public: false } },
  ];
  const cols: Array<{ key: keyof (typeof rows)[number]['roles']; label: string }> = [
    { key: 'public', label: 'Публичный пользователь' },
    { key: 'org', label: 'Представитель организации' },
    { key: 'mpin_spec', label: 'Специалист МПИН' },
    { key: 'mpin_head', label: 'Руководитель МПИН' },
    { key: 'jury', label: 'Член комиссии' },
    { key: 'ugs', label: 'Специалист Упр. госслужбы' },
    { key: 'gov', label: 'Зам. губернатора' },
  ];
  const mark = (v: boolean) => v ? <span className="badge badge-ok">Да</span> : <span className="badge badge-neutral">Нет</span>;

  return (
    <section className="stack-lg">
      <div className="page-top">
        <div>
          <h1 className="page-h1">Права доступа и подключения</h1>
          <p className="page-sub">Матрица ролей и настройки интеграций. Подключения сохраняются и используются при включении внешних источников.</p>
        </div>
      </div>

      {error && <div className="notice notice-err">{error}</div>}
      {notice && <div className="notice notice-ok">{notice}</div>}

      <div className="card">
        <div className="card-head"><h2 className="section-h2">Матрица ролей</h2></div>
        <div className="table-scroll">
          <table className="data">
            <thead>
              <tr>
                <th>Действие</th>
                {cols.map((c) => <th key={c.key} className="text-center">{c.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.action}>
                  <td>{r.action}</td>
                  {cols.map((c) => <td key={c.key} className="text-center">{mark(r.roles[c.key])}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card stack-md">
        <div className="card-head"><h2 className="section-h2">Подключения к внешним источникам</h2></div>
        <div className="table-scroll">
          <table className="data">
            <thead><tr><th>Система</th><th>Статус</th><th>Endpoint / адрес</th><th>Тип авторизации</th><th className="text-right">Действие</th></tr></thead>
            <tbody>
              {integrations.map((it: any, idx: number) => (
                <tr key={it.key}>
                  <td><strong>{it.name}</strong><div style={{ fontSize: '0.75rem', color: 'var(--fg-muted)' }}>{it.key}</div></td>
                  <td>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <input type="checkbox" checked={!!it.enabled} disabled={!canManage} onChange={(e) => { const next = [...integrations]; next[idx] = { ...it, enabled: e.target.checked }; setIntegrations(next); }} />
                      <span className={`badge ${it.enabled ? 'badge-ok' : 'badge-neutral'}`}>{it.enabled ? 'Включено' : 'Выключено'}</span>
                    </label>
                  </td>
                  <td style={{ minWidth: 220 }}><input className="input" value={it.endpoint_url || ''} disabled={!canManage} placeholder="https://..." onChange={(e) => { const next = [...integrations]; next[idx] = { ...it, endpoint_url: e.target.value }; setIntegrations(next); }} /></td>
                  <td style={{ minWidth: 160 }}>
                    <select className="select" value={it.auth_type || ''} disabled={!canManage} onChange={(e) => { const next = [...integrations]; next[idx] = { ...it, auth_type: e.target.value }; setIntegrations(next); }}>
                      <option value="">Не задано</option>
                      <option value="api_key">API key</option>
                      <option value="bearer">Bearer token</option>
                      <option value="mtls">mTLS</option>
                      <option value="basic">Basic</option>
                    </select>
                  </td>
                  <td className="text-right"><button type="button" className="btn btn-secondary" disabled={!canManage || savingKey === it.key} onClick={() => void saveIntegration(it)}>{savingKey === it.key ? 'Сохранение…' : 'Сохранить'}</button></td>
                </tr>
              ))}
              {integrations.length === 0 && <tr><td colSpan={5} className="muted">Настройки подключений недоступны для текущей роли.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card stack-md">
        <div className="card-head"><h2 className="section-h2">Принципы</h2></div>
        <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--fg-secondary)' }}>
          <li style={{ marginBottom: 6 }}>Внешний заявитель видит только данные своей организации.</li>
          <li style={{ marginBottom: 6 }}>Изменение статуса заявки, выгрузка в СЭД и работа с квотами доступны только уполномоченным ролям МПИН.</li>
          <li style={{ marginBottom: 6 }}>Аналитика в кабинете доступна в режиме чтения агрегированных данных.</li>
          <li style={{ marginBottom: 6 }}>Все значимые действия фиксируются в истории статусов/журнале действий.</li>
        </ul>
      </div>
    </section>
  );
}
