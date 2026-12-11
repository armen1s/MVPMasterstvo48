import React, { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../app/auth';
import { get, post, put } from '../../shared/lib/api';

type AppRow = any;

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
  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <div className="app-sidebar-head">
          <button type="button" className="brand-title" onClick={() => nav('/cabinet')} style={{background:'none',border:'none',padding:0,cursor:'pointer',textAlign:'left'}}>
            <div className="brand-title">Мастерство 48</div>
            <div className="brand-subtitle">Личный кабинет заявителя</div>
          </button>
        </div>
        <nav className="app-nav" aria-label="Разделы личного кабинета">
          <NavLink to="/cabinet" end className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>Мои заявки</NavLink>
          <NavLink to="/cabinet/new" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>Подать заявку</NavLink>
          <NavLink to="/cabinet/profile" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>Организация и квота</NavLink>
          <NavLink to="/cabinet/rating" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>Рейтинг профессий</NavLink>
          <Link to="/" className="nav-item" style={{textDecoration:'none'}}>← Портал</Link>
        </nav>
        <div className="app-sidebar-foot">
          <div className="user-name">{user?.full_name}</div>
          <div className="user-role">{user?.enterprise_name || user?.role_label}</div>
          <button type="button" className="btn btn-secondary btn-logout" onClick={() => { logout(); nav('/'); }}>Выйти</button>
        </div>
      </aside>
      <main className="app-main">{children}</main>
    </div>
  );
}

function MyApplications() {
  const [items, setItems] = useState<AppRow[]>([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => { void get<AppRow[]>('/api/cabinet/applications').then(setItems).finally(() => setLoading(false)); }, []);
  const filtered = items.filter((a) => !q || [a.public_number, a.specialist_name, a.award_type_label, a.contest_nomination_title].join(' ').toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="stack-lg">
      <div className="page-top">
        <div>
          <h1 className="page-h1">Заявки организации</h1>
          <p className="page-sub">Отслеживайте статус представлений и конкурсных заявок, поданных вашей организацией.</p>
        </div>
        <Link to="/cabinet/new" className="btn btn-primary">+ Подать заявку</Link>
      </div>
      <div className="card">
        <div className="card-head">
          <h2 className="section-h2">Список заявок</h2>
          <input className="input input-search" style={{maxWidth:320}} placeholder="Поиск по номеру или ФИО…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="table-scroll">
          <table className="data">
            <thead><tr><th>Номер</th><th>Кандидат</th><th>Поток / основание</th><th>Статус</th><th>Обновлено</th><th></th></tr></thead>
            <tbody>
              {loading && <tr><td colSpan={6} className="muted">Загрузка…</td></tr>}
              {!loading && filtered.map((a) => (
                <tr key={a.id}>
                  <td className="tabular"><strong>{a.public_number}</strong></td>
                  <td>{a.specialist_name || '—'}</td>
                  <td>{a.flow === 'AWARD' ? (a.award_type_label || 'Региональная награда') : (a.contest_nomination_title || 'Конкурс')}</td>
                  <td><Badge status={a.status} label={a.status_label} /></td>
                  <td className="tabular">{a.updated_at ? new Date(a.updated_at).toLocaleDateString('ru-RU') : '—'}</td>
                  <td><Link to={`/cabinet/applications/${a.id}`} className="link-btn">Открыть</Link></td>
                </tr>
              ))}
              {!loading && filtered.length === 0 && <tr><td colSpan={6} className="muted">Заявок пока нет.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function NewApplication() {
  const nav = useNavigate();
  const [nominations, setNominations] = useState<any[]>([]);
  const [specialists, setSpecialists] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [precheck, setPrecheck] = useState<any>(null);
  const [form, setForm] = useState<any>({
    flow: 'AWARD',
    award_type: 'GOVERNOR_GRATITUDE',
    contest_nomination_id: '',
    specialist_id: '',
    full_name: '',
    birth_date: '',
    profession: '',
    qualification_grade: 5,
    position_title: '',
    is_mentor: false,
    apprentices_count: 0,
    last_award_year: '',
    petition_number: '',
    petition_date: '',
    achievements_text: '',
    consent_pd: false,
    tenure_records: [{ organization_name: '', position_title: '', start_date: '', end_date: '', is_industry: true }],
  });

  useEffect(() => { void get<any[]>('/api/cabinet/nominations').then(setNominations).catch(() => {}); }, []);
  useEffect(() => { void get<any[]>('/api/cabinet/specialists').then(setSpecialists).catch(() => {}); }, []);

  function set(key: string, value: any) { setForm((p: any) => ({ ...p, [key]: value })); }
  function setTenure(i: number, key: string, value: any) {
    setForm((p: any) => { const t = [...p.tenure_records]; t[i] = { ...t[i], [key]: value }; return { ...p, tenure_records: t }; });
  }
  function addTenure() { setForm((p: any) => ({ ...p, tenure_records: [...p.tenure_records, { organization_name: '', position_title: '', start_date: '', end_date: '', is_industry: true }] })); }
  function removeTenure(i: number) { setForm((p: any) => ({ ...p, tenure_records: p.tenure_records.filter((_: any, idx: number) => idx !== i) })); }

  function prefillSpecialist(id: string) {
    set('specialist_id', id);
    const sp = specialists.find((s) => String(s.id) === String(id));
    if (!sp) return;
    setForm((p: any) => ({ ...p, specialist_id: id, full_name: sp.full_name || '', birth_date: sp.birth_date || '', profession: sp.profession || '', qualification_grade: sp.qualification_grade ?? 5, position_title: sp.position_title || '', is_mentor: !!sp.is_mentor, apprentices_count: sp.apprentices_count || 0, last_award_year: sp.last_award_year || '' }));
  }

  function payload() {
    return {
      ...form,
      specialist_id: form.specialist_id ? Number(form.specialist_id) : null,
      contest_nomination_id: form.flow === 'CONTEST' && form.contest_nomination_id ? Number(form.contest_nomination_id) : null,
      qualification_grade: form.qualification_grade === '' ? null : Number(form.qualification_grade),
      apprentices_count: Number(form.apprentices_count || 0),
      last_award_year: form.last_award_year ? Number(form.last_award_year) : null,
      petition_date: form.petition_date || null,
      birth_date: form.birth_date || null,
      tenure_records: form.tenure_records.filter((t: any) => t.organization_name && t.start_date).map((t: any) => ({ ...t, end_date: t.end_date || null })),
    };
  }

  async function saveDraft() {
    setBusy(true); setError('');
    try {
      const app = await post<any>('/api/cabinet/applications', payload());
      nav(`/cabinet/applications/${app.id}`);
    } catch (e) { setError(e instanceof Error ? e.message : 'Ошибка сохранения'); } finally { setBusy(false); }
  }

  async function submitNow() {
    setBusy(true); setError('');
    try {
      const app = await post<any>('/api/cabinet/applications', payload());
      const res = await post<any>(`/api/cabinet/applications/${app.id}/submit`, {});
      setPrecheck(res.precheck);
      if (res.precheck?.can_submit) nav(`/cabinet/applications/${app.id}`);
      else setError('Предпроверка не пройдена. Исправьте замечания и попробуйте снова.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Ошибка отправки'); } finally { setBusy(false); }
  }

  return (
    <div className="stack-lg">
      <div className="page-top">
        <div>
          <h1 className="page-h1">Онлайн-подача заявки</h1>
          <p className="page-sub">Заполните сведения о кандидате и прикрепите документы — проверка стажа и лимитов выполняется перед отправкой.</p>
        </div>
        <Link to="/cabinet" className="btn btn-secondary">← К списку</Link>
      </div>

      <div className="card stack-lg">
        <div className="form-grid-2">
          <div>
            <label className="label">Тип подачи</label>
            <select className="select" value={form.flow} onChange={(e) => set('flow', e.target.value)}>
              <option value="AWARD">Региональная награда</option>
              <option value="CONTEST">Конкурс «Лучший по профессии»</option>
            </select>
          </div>
          {form.flow === 'AWARD' ? (
            <div>
              <label className="label" htmlFor="award_type">Вид награды</label>
              <select id="award_type" className="select" value={form.award_type} onChange={(e) => set('award_type', e.target.value)}>
                <option value="GOVERNOR_GRATITUDE">Благодарность Губернатора Липецкой области</option>
                <option value="GOVERNOR_HONORARY">Почётная грамота Губернатора Липецкой области</option>
                <option value="GOVERNMENT_LETTER">Благодарственное письмо Правительства Липецкой области</option>
                <option value="HONORARY_MENTOR">Знак отличия «Почётный наставник»</option>
                <option value="GLORY_OF_LIPETSK">Почётный знак «Во славу земли Липецкой»</option>
                <option value="JUBILEE_MEDAL">Юбилейная медаль</option>
              </select>
            </div>
          ) : (
            <div>
              <label className="label" htmlFor="contest_nomination_id">Номинация конкурса</label>
              <select id="contest_nomination_id" className="select" value={form.contest_nomination_id} onChange={(e) => set('contest_nomination_id', e.target.value)}>
                <option value="">Выберите номинацию…</option>
                {nominations.map((n) => <option key={n.id} value={n.id}>{n.title}</option>)}
              </select>
            </div>
          )}
        </div>

        <div className="form-grid-2">
          <div>
            <label className="label" htmlFor="specialist_id">Заполнить из списка специалистов</label>
            <select id="specialist_id" className="select" value={form.specialist_id} onChange={(e) => prefillSpecialist(e.target.value)}>
              <option value="">Новый кандидат</option>
              {specialists.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="full_name">ФИО кандидата *</label>
            <input id="full_name" className="input" value={form.full_name} onChange={(e) => set('full_name', e.target.value)} required />
          </div>
        </div>

        <div className="form-grid-3">
          <div><label className="label" htmlFor="birth_date">Дата рождения</label><input id="birth_date" className="input tabular" type="date" value={form.birth_date} onChange={(e) => set('birth_date', e.target.value)} /></div>
          <div><label className="label" htmlFor="profession">Профессия</label><input id="profession" className="input" value={form.profession} onChange={(e) => set('profession', e.target.value)} placeholder="Например: Электрогазосварщик" /></div>
          <div><label className="label" htmlFor="qualification_grade">Разряд</label><input id="qualification_grade" className="input tabular" type="number" min={0} max={8} value={form.qualification_grade} onChange={(e) => set('qualification_grade', e.target.value)} /></div>
        </div>

        <div className="form-grid-3">
          <div><label className="label" htmlFor="position_title">Должность / участок</label><input id="position_title" className="input" value={form.position_title} onChange={(e) => set('position_title', e.target.value)} /></div>
          <div><label className="label" htmlFor="apprentices_count">Число подготовленных учеников</label><input id="apprentices_count" className="input tabular" type="number" min={0} value={form.apprentices_count} onChange={(e) => set('apprentices_count', e.target.value)} /></div>
          <div><label className="label" htmlFor="last_award_year">Год предыдущей награды (если был)</label><input id="last_award_year" className="input tabular" type="number" min={1980} max={2026} value={form.last_award_year} onChange={(e) => set('last_award_year', e.target.value)} /></div>
        </div>

        <label style={{display:'flex',gap:10,alignItems:'flex-start'}}>
          <input type="checkbox" checked={form.is_mentor} onChange={(e) => set('is_mentor', e.target.checked)} style={{marginTop:3}} />
          <span>Кандидат является наставником</span>
        </label>
      </div>

      <div className="card stack-md">
        <div className="card-head">
          <h2 className="section-h2">Периоды трудового стажа</h2>
          <button type="button" className="btn btn-secondary" onClick={addTenure}>+ Добавить период</button>
        </div>
        <div className="table-scroll">
          <table className="data">
            <thead><tr><th>Организация</th><th>Должность</th><th>Начало</th><th>Окончание</th><th>Отраслевой</th><th></th></tr></thead>
            <tbody>
              {form.tenure_records.map((r: any, i: number) => (
                <tr key={i}>
                  <td><input className="input" value={r.organization_name} onChange={(e) => setTenure(i,'organization_name',e.target.value)} /></td>
                  <td><input className="input" value={r.position_title} onChange={(e) => setTenure(i,'position_title',e.target.value)} /></td>
                  <td><input className="input tabular" type="date" value={r.start_date} onChange={(e) => setTenure(i,'start_date',e.target.value)} /></td>
                  <td><input className="input tabular" type="date" value={r.end_date} onChange={(e) => setTenure(i,'end_date',e.target.value)} /></td>
                  <td style={{textAlign:'center'}}><input type="checkbox" checked={r.is_industry} onChange={(e) => setTenure(i,'is_industry',e.target.checked)} /></td>
                  <td><button type="button" className="btn btn-secondary btn-small" onClick={() => removeTenure(i)}>Удалить</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card stack-md">
        <h2 className="section-h2">Документы и подтверждения</h2>
        <div className="form-grid-2">
          <div><label className="label" htmlFor="petition_number">Номер письма-ходатайства / заявки</label><input id="petition_number" className="input" value={form.petition_number} onChange={(e) => set('petition_number', e.target.value)} placeholder="Исх. № ..." /></div>
          <div><label className="label" htmlFor="petition_date">Дата ходатайства</label><input id="petition_date" className="input tabular" type="date" value={form.petition_date} onChange={(e) => set('petition_date', e.target.value)} /></div>
        </div>
        <div>
          <label className="label" htmlFor="achievements_text">Производственные достижения и показатели (за последние годы)</label>
          <textarea id="achievements_text" className="textarea" rows={4} value={form.achievements_text} onChange={(e) => set('achievements_text', e.target.value)} placeholder="Укажите измеримые результаты труда, снижение брака, освоенные виды продукции, число подготовленных учеников…" />
        </div>
        <label style={{display:'flex',gap:10,alignItems:'flex-start'}}>
          <input type="checkbox" checked={form.consent_pd} onChange={(e) => set('consent_pd', e.target.checked)} style={{marginTop:3}} />
          <span>Подтверждаю наличие согласия кандидата на обработку персональных данных.</span>
        </label>
      </div>

      {precheck && (
        <div className={`notice ${precheck.can_submit ? 'notice-ok' : 'notice-warn'}`}>
          <div style={{fontWeight:600, marginBottom:6}}>Результат предпроверки</div>
          <ul style={{margin:0, paddingLeft:18}}>
            {precheck.messages?.map((m: string, i: number) => <li key={i}>{m}</li>)}
          </ul>
        </div>
      )}
      {error && <div className="notice notice-err">{error}</div>}

      <div className="form-actions">
        <button type="button" className="btn btn-secondary" disabled={busy} onClick={saveDraft}>Сохранить черновик</button>
        <button type="button" className="btn btn-primary" disabled={busy} onClick={submitNow}>Проверить и отправить в МПИН</button>
      </div>
    </div>
  );
}

function ApplicationDetail() {
  const { id } = useParams();
  const [app, setApp] = useState<any>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      const data = await get<any>(`/api/cabinet/applications/${id}`);
      setApp(data);
    } catch (e) { setError(e instanceof Error ? e.message : 'Ошибка'); }
  }
  useEffect(() => { void load(); }, [id]);

  async function runPrecheck() {
    setBusy(true); setError('');
    try { await post(`/api/cabinet/applications/${id}/precheck`, {}); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Ошибка'); }
    finally { setBusy(false); }
  }
  async function submit() {
    setBusy(true); setError('');
    try { await post(`/api/cabinet/applications/${id}/submit`, {}); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Ошибка'); }
    finally { setBusy(false); }
  }

  if (error && !app) return <div className="notice notice-err">{error}</div>;
  if (!app) return <div className="page-loading">Загрузка…</div>;

  return (
    <div className="stack-lg">
      <div className="page-top">
        <div>
          <Link to="/cabinet" className="back-crumb">← К списку заявок</Link>
          <h1 className="page-h1">Заявка {app.public_number}</h1>
          <p className="page-sub">{app.flow === 'AWARD' ? (app.award_type_label || 'Региональная награда') : (app.contest_nomination_title || 'Конкурс «Лучший по профессии»')}</p>
        </div>
        <Badge status={app.status} label={app.status_label} />
      </div>

      {error && <div className="notice notice-err">{error}</div>}

      <div className="card stack-md">
        <div className="card-head"><h2 className="section-h2">Сведения о кандидате и заявке</h2></div>
        <dl className="dl-grid">
          <div><dt>Кандидат</dt><dd>{app.specialist_name || '—'}</dd></div>
          <div><dt>Организация</dt><dd>{app.enterprise_name || '—'}</dd></div>
          <div><dt>Профессия / разряд</dt><dd>{app.profession_title || '—'}{app.qualification_grade ? ` · ${app.qualification_grade} разряд` : ''}</dd></div>
          <div><dt>Должность</dt><dd>{app.position_title || '—'}</dd></div>
          <div><dt>Номер ходатайства</dt><dd>{app.petition_number || '—'}</dd></div>
          <div><dt>Отраслевой стаж (расчёт)</dt><dd className="tabular">{app.tenure_summary_years != null ? `${Number(app.tenure_summary_years).toFixed(2)} лет` : '—'}</dd></div>
          <div><dt>Проверка квоты</dt><dd>{app.quota_ok == null ? 'Не проверялась' : app.quota_ok ? 'Пройдена' : 'Не пройдена'}</dd></div>
          <div><dt>Проверка интервала</dt><dd>{app.interval_ok == null ? 'Не проверялась' : app.interval_ok ? 'Соблюдён' : 'Не соблюдён'}</dd></div>
          <div className="col-span-2"><dt>Достижения</dt><dd>{app.achievements_text || '—'}</dd></div>
          {app.rejection_reason && <div className="col-span-2"><dt>Комментарий</dt><dd>{app.rejection_reason}</dd></div>}
        </dl>
      </div>

      <div className="card stack-md">
        <div className="card-head"><h2 className="section-h2">Периоды стажа</h2></div>
        <div className="table-scroll">
          <table className="data">
            <thead><tr><th>Организация</th><th>Должность</th><th>Начало</th><th>Окончание</th><th>Отраслевой</th></tr></thead>
            <tbody>
              {(app.tenure_records || []).map((r: any) => (
                <tr key={r.id}><td>{r.organization_name}</td><td>{r.position_title || '—'}</td><td className="tabular">{r.start_date}</td><td className="tabular">{r.end_date || 'по н.в.'}</td><td>{r.is_industry ? 'Да' : 'Нет'}</td></tr>
              ))}
              {(!app.tenure_records || app.tenure_records.length === 0) && <tr><td colSpan={5} className="muted">Периоды не указаны.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card stack-md">
        <div className="card-head"><h2 className="section-h2">Ход рассмотрения</h2></div>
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

      {(app.status === 'DRAFT' || app.status === 'PRECHECK_FAILED' || app.status === 'RETURNED') && (
        <div className="card">
          <div className="form-actions">
            <button type="button" className="btn btn-secondary" disabled={busy} onClick={runPrecheck}>Проверить данные</button>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={submit}>Отправить в МПИН</button>
          </div>
        </div>
      )}
    </div>
  );
}

function ProfilePage() {
  const [data, setData] = useState<any>(null);
  useEffect(() => { void get<any>('/api/cabinet/profile').then(setData); }, []);
  if (!data) return <div className="page-loading">Загрузка…</div>;
  const e = data.enterprise;
  return (
    <div className="stack-lg">
      <div className="page-top">
        <div>
          <h1 className="page-h1">Организация и квота</h1>
          <p className="page-sub">Профиль организации и остаток годовой квоты на наградные представления.</p>
        </div>
      </div>
      {e ? (
        <div className="card stack-md">
          <dl className="dl-grid">
            <div><dt>Организация</dt><dd>{e.full_name}</dd></div>
            <div><dt>ИНН / ОГРН</dt><dd className="tabular">{e.inn || '—'} / {e.ogrn || '—'}</dd></div>
            <div><dt>ОКВЭД / отрасль</dt><dd>{e.okved || '—'}</dd></div>
            <div><dt>Штатная численность</dt><dd className="tabular">{e.headcount_staff}</dd></div>
            <div><dt>Годовая квота</dt><dd className="tabular">{e.annual_award_quota}</dd></div>
            <div><dt>Использовано / остаток</dt><dd className="tabular">{e.used_award_quota_current_year} / {e.remaining_quota}</dd></div>
            <div><dt>Адрес</dt><dd>{e.address || '—'}</dd></div>
            <div><dt>Контакт</dt><dd>{e.contact_person || '—'} {e.contact_phone ? `· ${e.contact_phone}` : ''}</dd></div>
          </dl>
        </div>
      ) : <div className="notice notice-warn">Организация не привязана к учётной записи.</div>}
    </div>
  );
}

function RatingPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [profession, setProfession] = useState('');
  useEffect(() => {
    const q = profession ? `?profession=${encodeURIComponent(profession)}` : '';
    void get<any[]>(`/api/cabinet/rating${q}`).then(setRows).catch(() => setRows([]));
  }, [profession]);
  const professions = useMemo(() => Array.from(new Set(rows.map((r) => r.profession))), [rows]);
  return (
    <div className="stack-lg">
      <div className="page-top">
        <div>
          <h1 className="page-h1">Рейтинг профессий</h1>
          <p className="page-sub">Отраслевой рейтинг специалистов региона по рабочим профессиям.</p>
        </div>
        <select className="select" style={{width:260}} value={profession} onChange={(e) => setProfession(e.target.value)}>
          <option value="">Все профессии</option>
          {professions.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      <div className="card">
        <div className="table-scroll">
          <table className="data">
            <thead><tr><th className="text-center" style={{width:80}}>Место</th><th>Специалист</th><th>Предприятие</th><th>Профессия</th><th>Стаж (лет)</th><th>Баллы</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={`${r.place}-${r.specialist_id}`}>
                  <td className="tabular text-center"><strong>{r.place}</strong></td>
                  <td><strong>{r.full_name}</strong>{r.is_mentor ? <span className="pill" style={{marginLeft:8}}>Наставник</span> : null}</td>
                  <td>{r.enterprise_name}</td>
                  <td>{r.profession}{r.grade_label ? ` · ${r.grade_label}` : ''}</td>
                  <td className="tabular">{r.industry_years}</td>
                  <td className="tabular">{r.total_score}</td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={6} className="muted">Нет данных.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function CabinetApp() {
  return (
    <Shell>
      <Routes>
        <Route index element={<MyApplications />} />
        <Route path="new" element={<NewApplication />} />
        <Route path="applications/:id" element={<ApplicationDetail />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="rating" element={<RatingPage />} />
      </Routes>
    </Shell>
  );
}
