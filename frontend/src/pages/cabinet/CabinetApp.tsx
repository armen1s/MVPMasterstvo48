import React, { useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../app/auth';
import { downloadFile, get, openFile, post, postDownload, upload } from '../../shared/lib/api';

type AppRow = {
  id: number;
  public_number: string;
  flow: string;
  status: string;
  status_label: string;
  specialist_name?: string | null;
  award_type_label?: string | null;
  contest_nomination_title?: string | null;
  updated_at?: string | null;
  submitted_at?: string | null;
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

function badgeClass(status: string) {
  return STATUS_BADGE[status] || 'badge-neutral';
}

function formatDateRu(v?: string | null) {
  if (!v) return '—';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return v;
  return d.toLocaleDateString('ru-RU');
}

export function CabinetApp() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [counts, setCounts] = useState<{ apps: number }>({ apps: 0 });

  useEffect(() => {
    void get<AppRow[]>('/api/cabinet/applications').then((rows) => setCounts({ apps: rows.length })).catch(() => {});
  }, []);

  return (
    <div id="ext-shell">
      <header className="app-header">
        <div className="app-header-inner">
          <div className="header-left">
            <button type="button" className="brand-title" onClick={() => nav('/cabinet')}>
              <span className="brand-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2l2.4 5.4L20 8.2l-4.1 3.9 1.1 5.7L12 15l-5 2.8 1.1-5.7L4 8.2l5.6-.8L12 2z" />
                </svg>
              </span>
              <span>Мастерство 48</span>
            </button>

            <nav className="app-nav" aria-label="Разделы личного кабинета">
              <Link to="/" className="nav-item" style={{ textDecoration: 'none' }}>← Портал</Link>
              <NavLink to="/cabinet" end className="nav-item" style={{ textDecoration: 'none' }}>
                Мои заявки
                <span className="nav-count tabular">{counts.apps}</span>
              </NavLink>
              <NavLink to="/cabinet/new" className="nav-item" style={{ textDecoration: 'none' }}>Подать заявку</NavLink>
              <NavLink to="/cabinet/profile" className="nav-item" style={{ textDecoration: 'none' }}>Организация и квота</NavLink>
              <NavLink to="/cabinet/rating" className="nav-item" style={{ textDecoration: 'none' }}>Рейтинг профессий</NavLink>
            </nav>
          </div>

          <div className="header-right">
            <div className="user-meta">
              <div className="user-name">{user?.full_name}</div>
              <div className="user-role">{user?.enterprise_name || user?.role_label || 'Заявитель'}</div>
            </div>
            <button type="button" className="btn btn-secondary btn-logout" onClick={() => { logout(); nav('/login'); }}>Выйти</button>
          </div>
        </div>
      </header>

      <main id="ext-main" className="app-main">
        <Routes>
          <Route index element={<MyApplications onCount={(n) => setCounts({ apps: n })} />} />
          <Route path="new" element={<NewApplication />} />
          <Route path="applications/:id" element={<ApplicationDetail />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="rating" element={<CabinetRating />} />
        </Routes>
      </main>
    </div>
  );
}

function MyApplications({ onCount }: { onCount: (n: number) => void }) {
  const [items, setItems] = useState<AppRow[]>([]);
  const [q, setQ] = useState('');
  const [flow, setFlow] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void get<AppRow[]>('/api/cabinet/applications')
      .then((rows) => { setItems(rows); onCount(rows.length); })
      .finally(() => setLoading(false));
  }, [onCount]);

  const filtered = items.filter((a) => {
    const hay = [a.public_number, a.specialist_name, a.award_type_label, a.contest_nomination_title].join(' ').toLowerCase();
    if (q && !hay.includes(q.toLowerCase())) return false;
    if (flow && a.flow !== flow) return false;
    if (status && a.status !== status) return false;
    return true;
  });

  const active = items.filter((a) => ['SUBMITTED', 'UNDER_REVIEW', 'APPROVED_FOR_SED', 'SENT_TO_SED', 'ADMITTED', 'JURY_SCORING', 'PROTOCOL_READY'].includes(a.status)).length;
  const done = items.filter((a) => ['ACT_SIGNED', 'REGISTERED'].includes(a.status)).length;

  return (
    <section className="stack-lg">
      <div className="page-top">
        <div>
          <h1 className="page-h1">Заявки организации</h1>
          <p className="page-sub">
            Подача представлений на региональные награды, заявок на конкурс «Лучший по профессии» и получение выписок.
          </p>
        </div>
        <Link to="/cabinet/new" className="btn btn-primary">+ Подать заявку</Link>
      </div>

      <div className="form-grid-3 tabular">
        <div className="card">
          <div style={{ fontSize: '0.8125rem', color: 'var(--fg-muted)' }}>Всего заявок</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, margin: '4px 0' }}>{items.length}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--fg-muted)' }}>Все заявки организации</div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.8125rem', color: 'var(--fg-muted)' }}>На рассмотрении и в работе</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, margin: '4px 0' }}>{active}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--fg-muted)' }}>Отслеживание этапов в реальном времени</div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.8125rem', color: 'var(--fg-muted)' }}>Подписано актов и протоколов</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, margin: '4px 0' }}>{done}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--fg-muted)' }}>Выписки доступны для скачивания</div>
        </div>
      </div>

      <div className="card">
        <div className="toolbar-row">
          <div className="toolbar-filters">
            <input
              type="search"
              className="input input-search"
              placeholder="Поиск по ФИО или номеру…"
              aria-label="Поиск своих заявок"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <select className="select" style={{ maxWidth: 230 }} aria-label="Фильтр по потоку" value={flow} onChange={(e) => setFlow(e.target.value)}>
              <option value="">Все потоки</option>
              <option value="AWARD">Региональные награды</option>
              <option value="CONTEST">Конкурс «Лучший по профессии»</option>
            </select>
            <select className="select" style={{ maxWidth: 220 }} aria-label="Фильтр по статусу" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">Все статусы</option>
              <option value="DRAFT">Черновик</option>
              <option value="SUBMITTED">Отправлено</option>
              <option value="UNDER_REVIEW">На проверке МПИН</option>
              <option value="RETURNED">Требуется доработка</option>
              <option value="APPROVED_FOR_SED">Готово к выгрузке</option>
              <option value="SENT_TO_SED">В СЭД</option>
              <option value="ACT_SIGNED">Акт подписан</option>
              <option value="REGISTERED">В реестре</option>
            </select>
          </div>
        </div>

        <div className="table-scroll">
          <table className="data">
            <thead>
              <tr>
                <th>Номер заявки</th>
                <th>Вид награды</th>
                <th>Специалист</th>
                <th>Статус</th>
                <th>Отправлено</th>
                <th className="text-right">Действие</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => {
                const action = (a.status === 'RETURNED' || a.status === 'NEEDS_INFO') ? 'Доработать'
                  : (a.status === 'ACT_SIGNED' || a.status === 'REGISTERED') ? 'Выписка'
                  : 'Открыть';
                return (
                <tr key={a.id}>
                  <td className="tabular"><strong>{a.public_number}</strong></td>
                  <td>{a.award_type_label || a.contest_nomination_title || (a.flow === 'AWARD' ? 'Региональная награда' : 'Конкурс')}</td>
                  <td>{a.specialist_name || '—'}</td>
                  <td><span className={`badge ${badgeClass(a.status)}`}>{a.status_label}</span></td>
                  <td className="tabular">{a.submitted_at ? formatDateRu(a.submitted_at) : (a.status === 'DRAFT' ? '—' : formatDateRu(a.updated_at))}</td>
                  <td className="text-right"><Link to={`/cabinet/applications/${a.id}`} className="link-btn">{action}</Link></td>
                </tr>
                );
              })}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ padding: '36px 16px', textAlign: 'center', color: 'var(--fg-muted)' }}>
                    Заявки не найдены.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function NewApplication() {
  const nav = useNavigate();
  const [searchParams] = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [precheck, setPrecheck] = useState<any>(null);
  const [specialists, setSpecialists] = useState<any[]>([]);
  const [files, setFiles] = useState<{ workbook: File | null; petition: File | null; consent_pd: File | null }>({ workbook: null, petition: null, consent_pd: null });

  const [form, setForm] = useState<any>({
    flow: 'AWARD',
    specialist_id: '',
    full_name: '',
    birth_date: '',
    profession: '',
    qualification_grade: '',
    position_title: '',
    is_mentor: false,
    apprentices_count: 0,
    last_award_year: '',
    award_type: 'GOVERNOR_GRATITUDE',
    contest_nomination_id: '',
    petition_number: '',
    petition_date: '',
    achievements_text: '',
    consent_pd: false,
    tenure_records: [
      { organization_name: '', position_title: '', start_date: '', end_date: '', is_industry: true },
    ],
  });

  useEffect(() => {
    void get<any[]>('/api/cabinet/specialists')
      .then((rows) => {
        setSpecialists(rows);
        const wanted = searchParams.get('specialist_id');
        if (wanted) {
          const sp = rows.find((s) => String(s.id) === String(wanted));
          if (sp) {
            setForm((p: any) => ({
              ...p,
              specialist_id: String(sp.id),
              full_name: sp.full_name || '',
              birth_date: sp.birth_date || '',
              profession: sp.profession || '',
              qualification_grade: sp.qualification_grade ?? '',
              position_title: sp.position_title || '',
              is_mentor: !!sp.is_mentor,
              apprentices_count: sp.apprentices_count || 0,
              last_award_year: sp.last_award_year || '',
            }));
          }
        }
      })
      .catch(() => {});
  }, []);

  function set(key: string, value: any) { setForm((p: any) => ({ ...p, [key]: value })); }
  function setTenure(i: number, key: string, value: any) {
    setForm((p: any) => { const t = [...p.tenure_records]; t[i] = { ...t[i], [key]: value }; return { ...p, tenure_records: t }; });
  }
  function addTenure() { setForm((p: any) => ({ ...p, tenure_records: [...p.tenure_records, { organization_name: '', position_title: '', start_date: '', end_date: '', is_industry: true }] })); }
  function removeTenure(i: number) { setForm((p: any) => ({ ...p, tenure_records: p.tenure_records.filter((_: any, idx: number) => idx !== i) })); }

  function prefillSpecialist(id: string) {
    const sp = specialists.find((s) => String(s.id) === String(id));
    if (!sp) { set('specialist_id', id); return; }
    setForm((p: any) => ({ ...p, specialist_id: id, full_name: sp.full_name || '', birth_date: sp.birth_date || '', profession: sp.profession || '', qualification_grade: sp.qualification_grade ?? '', position_title: sp.position_title || '', is_mentor: !!sp.is_mentor, apprentices_count: sp.apprentices_count || 0, last_award_year: sp.last_award_year || '' }));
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
      tenure_records: form.tenure_records
        .filter((t: any) => t.organization_name && t.start_date)
        .map((t: any) => ({ ...t, end_date: t.end_date || null })),
    };
  }

  async function uploadSelected(appId: number) {
    const entries: Array<[keyof typeof files, File | null]> = [
      ['workbook', files.workbook],
      ['petition', files.petition],
      ['consent_pd', files.consent_pd],
    ];
    for (const [docType, file] of entries) {
      if (file) await upload(`/api/cabinet/applications/${appId}/files?doc_type=${encodeURIComponent(docType)}`, file);
    }
  }

  async function saveDraft() {
    setBusy(true); setError('');
    try {
      const app = await post<any>('/api/cabinet/applications', payload());
      await uploadSelected(app.id);
      nav(`/cabinet/applications/${app.id}`);
    } catch (e) { setError(e instanceof Error ? e.message : 'Ошибка сохранения'); } finally { setBusy(false); }
  }

  async function submitNow() {
    setBusy(true); setError('');
    try {
      const app = await post<any>('/api/cabinet/applications', payload());
      await uploadSelected(app.id);
      const res = await post<any>(`/api/cabinet/applications/${app.id}/submit`, {});
      setPrecheck(res.precheck);
      if (res.precheck?.can_submit) nav(`/cabinet/applications/${app.id}`);
      else {
        setError('Предпроверка не пройдена. Исправьте замечания и попробуйте снова.');
        nav(`/cabinet/applications/${app.id}`);
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Ошибка отправки'); } finally { setBusy(false); }
  }

  return (
    <section className="stack-lg">
      <div className="page-top">
        <div>
          <button type="button" className="back-crumb" onClick={() => nav('/cabinet')}>← К списку моих заявок</button>
          <h1 className="page-h1">Онлайн-подача заявки</h1>
          <p className="page-sub">Заполните сведения о кандидате и прикрепите документы — проверка стажа и лимитов выполняется автоматически до отправки.</p>
        </div>
      </div>

      <div className="stack-lg">
        {/* 1. Направление подачи */}
        <section className="card stack-md">
          <h2 className="section-h2">1. Направление подачи</h2>
          <div className="form-grid-2">
            <div>
              <label className="label" htmlFor="sub-flow">Поток подачи *</label>
              <select id="sub-flow" className="select" value={form.flow} onChange={(e) => set('flow', e.target.value)}>
                <option value="AWARD">Региональная награда</option>
                <option value="CONTEST">Областной конкурс «Лучший по профессии»</option>
              </select>
            </div>

            {form.flow === 'AWARD' ? (
              <div>
                <label className="label" htmlFor="sub-award-kind">Вид награды / поощрения *</label>
                <select id="sub-award-kind" className="select" value={form.award_type} onChange={(e) => set('award_type', e.target.value)}>
                  <option value="GOVERNOR_HONORARY">Почётная грамота Губернатора Липецкой области (стаж ≥ 15 лет)</option>
                  <option value="HONORARY_MENTOR">Знак отличия «Почётный наставник» (стаж ≥ 15 лет)</option>
                  <option value="GOVERNOR_GRATITUDE">Благодарность Губернатора Липецкой области (стаж ≥ 10 лет)</option>
                  <option value="GOVERNMENT_LETTER">Благодарственное письмо Правительства ЛО (стаж ≥ 5 лет)</option>
                  <option value="GLORY_OF_LIPETSK">Юбилейная медаль «Во славу земли Липецкой» (стаж ≥ 15 лет)</option>
                </select>
              </div>
            ) : (
              <div>
                <label className="label" htmlFor="sub-nomination">Конкурсная номинация *</label>
                <select id="sub-nomination" className="select" value={form.contest_nomination_id} onChange={(e) => set('contest_nomination_id', e.target.value)}>
                  <option value="">Выберите номинацию…</option>
                  <option value="1">Операторы станков с ЧПУ</option>
                  <option value="2">Электрогазосварщики</option>
                  <option value="3">Токари-универсалы</option>
                  <option value="4">Слесари КИПиА</option>
                </select>
              </div>
            )}

            <div>
              <label className="label" htmlFor="sub-petition">Реквизиты письма-ходатайства организации *</label>
              <input id="sub-petition" className="input" type="text" placeholder="Исх. № НЛМК-48/1945 от 11.12.2026" value={form.petition_number} onChange={(e) => set('petition_number', e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="sub-petition-date">Дата ходатайства</label>
              <input id="sub-petition-date" className="input tabular" type="date" value={form.petition_date} onChange={(e) => set('petition_date', e.target.value)} />
            </div>
          </div>
        </section>

        {/* 2. Сведения о кандидате */}
        <section className="card stack-md">
          <div className="card-head" style={{ marginBottom: 0 }}>
            <h2 className="section-h2">2. Сведения о кандидате</h2>
            <div style={{ minWidth: 260 }}>
              <select className="select" aria-label="Заполнить из списка сотрудников" value={form.specialist_id} onChange={(e) => prefillSpecialist(e.target.value)}>
                <option value="">Новый кандидат — заполнить вручную</option>
                {specialists.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
              </select>
            </div>
          </div>

          <div className="form-grid-3">
            <div className="col-span-2">
              <label className="label" htmlFor="sub-fio">Фамилия, имя, отчество кандидата *</label>
              <input id="sub-fio" className="input" type="text" required placeholder="Лукин Сергей Петрович" value={form.full_name} onChange={(e) => set('full_name', e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="sub-birth">Дата рождения</label>
              <input id="sub-birth" className="input tabular" type="date" value={form.birth_date} onChange={(e) => set('birth_date', e.target.value)} />
            </div>
          </div>

          <div className="form-grid-3">
            <div>
              <label className="label" htmlFor="sub-prof">Рабочая профессия *</label>
              <input id="sub-prof" className="input" type="text" placeholder="Например: Электрогазосварщик" value={form.profession} onChange={(e) => set('profession', e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="sub-grade">Квалификационный разряд / курс</label>
              <input id="sub-grade" className="input" type="number" min={0} max={8} value={form.qualification_grade} onChange={(e) => set('qualification_grade', e.target.value)} placeholder="6" />
            </div>
            <div>
              <label className="label" htmlFor="sub-pos">Цех / подразделение и должность *</label>
              <input id="sub-pos" className="input" type="text" placeholder="Котельно-монтажный цех, электрогазосварщик" value={form.position_title} onChange={(e) => set('position_title', e.target.value)} />
            </div>
          </div>

          <div className="form-grid-2">
            <div>
              <label className="label" htmlFor="sub-apprentices">Подготовлено молодых специалистов (учеников)</label>
              <input id="sub-apprentices" className="input tabular" type="number" min={0} max={200} value={form.apprentices_count} onChange={(e) => set('apprentices_count', e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="sub-last-award">Год предыдущей региональной награды (если была)</label>
              <input id="sub-last-award" className="input tabular" type="number" min={1980} max={2026} placeholder="Не награждался" value={form.last_award_year} onChange={(e) => set('last_award_year', e.target.value)} />
            </div>
          </div>
        </section>

        {/* 3. Документы и трудовой стаж */}
        <section className="card stack-md">
          <h2 className="section-h2">3. Документы и трудовой стаж</h2>

          <div className="stack-md">
            {[
              { key: 'workbook', title: 'Копия трудовой книжки или выписка СТД-СФР *', hint: 'PDF, JPG или PNG — периоды стажа заполняются в таблицу ниже' },
              { key: 'petition', title: 'Письмо-ходатайство руководителя организации *', hint: 'Скан подписанного представления или конкурсной анкеты' },
              { key: 'consent_pd', title: 'Согласие кандидата на обработку персональных данных *', hint: 'Подписанное согласие кандидата' },
            ].map((doc) => {
              const file = (files as any)[doc.key] as File | null;
              return (
                <div key={doc.key} className="upload-slot">
                  <div className="upload-slot-info">
                    <div style={{ fontWeight: 600 }}>{doc.title}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--fg-muted)' }}>{file ? file.name : doc.hint}</div>
                  </div>
                  <label className="btn btn-secondary" style={{ minHeight: 36, padding: '4px 12px', cursor: 'pointer' }}>
                    {file ? 'Заменить' : 'Прикрепить'}
                    <input type="file" hidden onChange={(e) => { const f = e.target.files?.[0] ?? null; setFiles((prev: any) => ({ ...prev, [doc.key]: f })); }} />
                  </label>
                </div>
              );
            })}
          </div>

          <div style={{ marginTop: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 8, flexWrap: 'wrap' }}>
              <h3 className="section-h3" style={{ margin: 0 }}>Периоды трудовой деятельности</h3>
              <button type="button" className="btn btn-secondary" style={{ minHeight: 36, padding: '4px 12px' }} onClick={addTenure}>+ Добавить период</button>
            </div>
            <div className="table-scroll">
              <table className="data compact">
                <thead>
                  <tr>
                    <th style={{ width: 44 }}>№</th>
                    <th style={{ minWidth: 145 }}>Дата начала</th>
                    <th style={{ minWidth: 210 }}>Организация и цех</th>
                    <th style={{ minWidth: 190 }}>Должность / разряд</th>
                    <th style={{ minWidth: 145 }}>Дата окончания</th>
                    <th style={{ width: 110 }} className="text-center">Отраслевой</th>
                    <th style={{ width: 44 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {form.tenure_records.map((r: any, i: number) => (
                    <tr key={i}>
                      <td className="tabular">{i + 1}</td>
                      <td><input className="input tabular" type="date" aria-label={`Дата начала периода ${i + 1}`} value={r.start_date} onChange={(e) => setTenure(i, 'start_date', e.target.value)} /></td>
                      <td><input className="input" aria-label={`Организация периода ${i + 1}`} value={r.organization_name} onChange={(e) => setTenure(i, 'organization_name', e.target.value)} placeholder="ПАО «НЛМК»" /></td>
                      <td><input className="input" aria-label={`Должность периода ${i + 1}`} value={r.position_title} onChange={(e) => setTenure(i, 'position_title', e.target.value)} placeholder="Электрогазосварщик" /></td>
                      <td><input className="input tabular" type="date" aria-label={`Дата окончания периода ${i + 1}`} value={r.end_date} onChange={(e) => setTenure(i, 'end_date', e.target.value)} /></td>
                      <td className="text-center"><input type="checkbox" checked={r.is_industry} onChange={(e) => setTenure(i, 'is_industry', e.target.checked)} aria-label={`Отраслевой стаж период ${i + 1}`} /></td>
                      <td><button type="button" className="btn-plus-icon btn-icon-danger" title="Удалить период" aria-label="Удалить период" onClick={() => removeTenure(i)}>×</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="tabular" style={{ marginTop: 8, fontSize: '0.84375rem', color: 'var(--fg-secondary)' }}>
              Укажите периоды работы для автоматического расчёта отраслевого стажа.
            </div>
          </div>
        </section>

        {/* 4. Производственные результаты */}
        <section className="card stack-md">
          <h2 className="section-h2">4. Производственные результаты за последние 3 года</h2>
          <div>
            <label className="label" htmlFor="sub-merits">Конкретные показатели, рационализаторские предложения, наставничество *</label>
            <textarea id="sub-merits" className="textarea" rows={4} required placeholder="Укажите измеримые результаты труда, снижение брака, освоенные виды продукции, число подготовленных учеников…" value={form.achievements_text} onChange={(e) => set('achievements_text', e.target.value)} />
          </div>
          <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer', fontSize: '0.84375rem', color: 'var(--fg-secondary)' }}>
            <input id="sub-confirm-cb" type="checkbox" checked={form.consent_pd} onChange={(e) => set('consent_pd', e.target.checked)} style={{ width: 18, height: 18, marginTop: 2, accentColor: 'var(--brand-600)', flexShrink: 0 }} />
            <span>Подтверждаю достоверность представленных сведений, соответствие копий подлинникам кадровых документов и наличие письменного согласия кандидата на обработку персональных данных.</span>
          </label>
        </section>

        {precheck && (
          <div className={`notice ${precheck.can_submit ? 'notice-ok' : 'notice-warn'}`}>
            <div style={{ fontWeight: 600, marginBottom: 6 }}>Результат предпроверки</div>
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              {precheck.messages?.map((m: string, i: number) => <li key={i}>{m}</li>)}
            </ul>
          </div>
        )}
        {error && <div className="notice notice-err">{error}</div>}

        {/* Действия */}
        <section className="card" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h2 className="section-h2">Отправка</h2>
            <span className="badge badge-neutral">Черновик сохраняется в кабинете</span>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginLeft: 'auto' }}>
            <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => void postDownload('/api/cabinet/applications/preview-pdf', payload(), 'predstavlenie-predprosmotr.pdf').catch((e) => setError(e instanceof Error ? e.message : 'Ошибка формирования PDF'))}>Скачать PDF</button>
            <button type="button" className="btn btn-secondary" disabled={busy} onClick={saveDraft}>Сохранить черновик</button>
            <button type="button" className="btn btn-primary" disabled={busy} onClick={submitNow}>{busy ? 'Отправка…' : 'Отправить в МПИН'}</button>
          </div>
        </section>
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
  const [message, setMessage] = useState('');

  async function load() {
    setError('');
    try {
      setApp(await get<any>(`/api/cabinet/applications/${id}`));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка загрузки');
    }
  }

  useEffect(() => { void load(); }, [id]);

  async function runPrecheck() {
    setBusy('check'); setError(''); setMessage('');
    try {
      const result = await post<any>(`/api/cabinet/applications/${id}/precheck`, {});
      setMessage(result.can_submit ? 'Предпроверка пройдена: комплект данных достаточен для отправки.' : `Предпроверка выявила замечания: ${result.errors.join('; ')}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка предпроверки');
    } finally { setBusy(''); }
  }

  async function submit() {
    setBusy('submit'); setError(''); setMessage('');
    try {
      await post(`/api/cabinet/applications/${id}/submit`, {});
      await load();
      setMessage('Заявка отправлена в МПИН.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка отправки');
    } finally { setBusy(''); }
  }

  async function uploadExtra(file: File | null) {
    if (!file) return;
    setBusy('upload'); setError('');
    try {
      await upload(`/api/cabinet/applications/${id}/files?doc_type=other`, file);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка загрузки файла');
    } finally { setBusy(''); }
  }

  async function downloadExtract() {
    if (!app) return;
    setBusy('extract'); setError('');
    try {
      await downloadFile(`/api/cabinet/applications/${app.id}/extract`, `${app.public_number}-vypiska.pdf`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось сформировать выписку');
    } finally {
      setBusy('');
    }
  }

  if (!app && !error) return <div className="page-loading">Загрузка…</div>;
  if (!app) return <div className="notice notice-err">{error || 'Заявка не найдена'}</div>;

  const steps = [
    { key: 'DRAFT', label: 'Черновик' },
    { key: 'SUBMITTED', label: 'Отправлена' },
    { key: 'UNDER_REVIEW', label: 'Проверка МПИН' },
    { key: 'APPROVED_FOR_SED', label: 'Согласование / СЭД' },
    { key: 'ACT_SIGNED', label: 'Решение / акт' },
  ];
  const order = ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'NEEDS_INFO', 'RETURNED', 'APPROVED_FOR_SED', 'SENT_TO_SED', 'ACT_SIGNED', 'REGISTERED', 'NOT_APPROVED'];
  const currentIdx = Math.max(0, order.indexOf(app.status));
  const stepState = (stepKey: string) => {
    if (app.status === 'RETURNED' && stepKey === 'UNDER_REVIEW') return 'danger';
    if (app.status === 'NOT_APPROVED' && stepKey === 'ACT_SIGNED') return 'danger';
    const stepIdx = order.indexOf(stepKey);
    if (stepIdx < currentIdx || (app.status === 'REGISTERED' && stepKey === 'ACT_SIGNED') || (app.status === 'ACT_SIGNED' && stepKey === 'ACT_SIGNED')) return 'done';
    if (stepIdx === currentIdx || (app.status === 'NEEDS_INFO' && stepKey === 'UNDER_REVIEW') || (app.status === 'SENT_TO_SED' && stepKey === 'APPROVED_FOR_SED')) return 'active';
    return '';
  };
  const canEdit = ['DRAFT', 'RETURNED', 'NEEDS_INFO'].includes(app.status);
  const canSubmit = ['DRAFT', 'RETURNED', 'SUBMITTED', 'NEEDS_INFO'].includes(app.status);

  return (
    <section className="stack-lg">
      <div className="page-top">
        <div>
          <button type="button" className="back-crumb" onClick={() => nav('/cabinet/applications')}>← К списку моих заявок</button>
          <h1 className="page-h1">Заявка {app.public_number}</h1>
          <p className="page-sub">{app.award_type_label || app.contest_nomination_title || 'Заявка'} · {app.specialist_name || ''}</p>
        </div>
        <span className={`badge ${badgeClass(app.status)}`}>{app.status_label}</span>
      </div>

      <div className="step-track" aria-label="Этапы прохождения заявки">
        {steps.map((s, i) => (
          <div key={s.key} className={`step ${stepState(s.key)}`.trim()}>
            <span className="step-num">{i + 1}</span>
            <span>{s.label}</span>
          </div>
        ))}
      </div>

      {app.status === 'RETURNED' && (
        <div className="notice notice-err">
          <strong>Возвращено на доработку.</strong> {app.last_return_comment || 'Проверьте комментарий проверяющего и уточните данные заявки.'}
        </div>
      )}
      {app.status === 'NEEDS_INFO' && (
        <div className="notice notice-warn">
          <strong>Запрошены уточнения.</strong> {app.last_return_comment || 'Проверьте комплект документов и дополните сведения.'}
        </div>
      )}
      {error && <div className="notice notice-err">{error}</div>}
      {message && <div className="notice notice-ok">{message}</div>}

      <section className="card">
        <div className="card-head">
          <h2 className="section-h2">Сведения о кандидате и представлении</h2>
          {canEdit && <button type="button" className="btn btn-secondary" onClick={() => nav('/cabinet/new')}>Исправить в форме подачи</button>}
        </div>
        <dl className="dl-grid">
          <div><dt>Кандидат</dt><dd>{app.specialist_name || '—'}</dd></div>
          <div><dt>Организация-заявитель</dt><dd>{app.enterprise_name || '—'}</dd></div>
          <div><dt>Профессия и разряд</dt><dd>{[app.profession_title, app.qualification_grade ? `${app.qualification_grade} разряд` : null, app.is_mentor ? 'наставник' : null].filter(Boolean).join(' · ') || '—'}</dd></div>
          <div><dt>Награда / Номинация</dt><dd>{app.award_type_label || app.contest_nomination_title || '—'}</dd></div>
          <div><dt>Письмо-ходатайство / Основание</dt><dd>{app.petition_number || '—'}{app.petition_date ? ` от ${formatDateRu(app.petition_date)}` : ''}</dd></div>
          <div><dt>Подтверждённый отраслевой стаж</dt><dd className="tabular">{app.tenure_summary_years != null ? `${Number(app.tenure_summary_years).toFixed(2)} лет` : '—'}</dd></div>
          <div className="col-span-2"><dt>Производственные показатели и заслуги</dt><dd>{app.achievements_text || '—'}</dd></div>
        </dl>
      </section>

      <section className="card stack-lg">
        <div>
          <h2 className="section-h2" style={{ marginBottom: 10 }}>Периоды трудового стажа</h2>
          <div className="table-scroll">
            <table className="data">
              <thead>
                <tr>
                  <th>№</th>
                  <th>Период</th>
                  <th>Организация и подразделение</th>
                  <th>Должность / разряд</th>
                  <th>Вид стажа</th>
                  <th className="text-right">Лет</th>
                </tr>
              </thead>
              <tbody>
                {(app.tenure_records || []).map((r: any, i: number) => (
                  <tr key={r.id || i}>
                    <td className="tabular">{i + 1}</td>
                    <td className="tabular">{formatDateRu(r.start_date)} — {r.end_date ? formatDateRu(r.end_date) : 'по н.в.'}</td>
                    <td>{r.organization_name}</td>
                    <td>{r.position_title || '—'}</td>
                    <td>{r.is_industry ? 'Профильный / отраслевой' : 'Иной'}</td>
                    <td className="text-right tabular">{r.years != null ? Number(r.years).toFixed(2) : '—'}</td>
                  </tr>
                ))}
                {(!app.tenure_records || app.tenure_records.length === 0) && <tr><td colSpan={6} className="muted">Периоды стажа не указаны.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 8 }}>
            <h3 className="section-h3" style={{ margin: 0 }}>Приложенные документы</h3>
            <label className="btn-plus-icon" title="Доприкрепить документ" aria-label="Доприкрепить документ" style={{ cursor: busy ? 'wait' : 'pointer' }}>
              +
              <input type="file" hidden onChange={(e) => { const f = e.target.files?.[0] ?? null; void uploadExtra(f); e.currentTarget.value = ''; }} />
            </label>
          </div>
          <div className="stack-md">
            {(app.files || []).length === 0 && <div className="muted">Документы не прикреплены.</div>}
            {(app.files || []).map((f: any) => (
              <div key={f.id} className="upload-slot">
                <div className="upload-slot-info">
                  <div style={{ fontWeight: 600 }}>{f.original_name}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--fg-muted)' }}>{f.doc_type_label || f.doc_type || 'Документ'} · {formatDateRu(f.created_at)}</div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" className="link-btn" onClick={() => void openFile(`/api/cabinet/files/${f.id}`)}>Открыть</button>
                  <button type="button" className="link-btn" onClick={() => void downloadFile(`/api/cabinet/files/${f.id}`, f.original_name)}>Скачать</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="card" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
        <div style={{ fontSize: '0.875rem', color: 'var(--fg-secondary)' }}>
          {app.status === 'REGISTERED' || app.status === 'ACT_SIGNED'
            ? 'Решение по заявке принято. Можно скачать выписку по карточке.'
            : app.status === 'RETURNED' || app.status === 'NEEDS_INFO'
              ? 'Заявка возвращена на доработку. Уточните сведения и отправьте повторно.'
              : 'Статус заявки обновляется автоматически при обработке в МПИН.'}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginLeft: 'auto' }}>
          {canSubmit && <button type="button" className="btn btn-secondary" disabled={busy === 'check'} onClick={runPrecheck}>{busy === 'check' ? 'Проверка…' : 'Проверить комплект'}</button>}
          {canSubmit && <button type="button" className="btn btn-primary" disabled={busy === 'submit'} onClick={submit}>{busy === 'submit' ? 'Отправка…' : 'Отправить в МПИН'}</button>}
          {(app.status === 'REGISTERED' || app.status === 'ACT_SIGNED' || app.status === 'APPROVED_FOR_SED' || app.status === 'SENT_TO_SED') && (
            <>
              <button type="button" className="btn btn-secondary" disabled={busy === 'extract'} onClick={() => void openFile(`/api/cabinet/applications/${app.id}/extract`)}>Просмотреть выписку</button>
              <button type="button" className="btn btn-primary" disabled={busy === 'extract'} onClick={() => void downloadExtract()}>{busy === 'extract' ? 'Формирование…' : 'Скачать выписку (PDF)'}</button>
            </>
          )}
        </div>
      </section>
    </section>
  );
}

function ProfilePage() {
  const [profile, setProfile] = useState<any>(null);
  const [specialists, setSpecialists] = useState<any[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    void get<any>('/api/cabinet/profile').then(setProfile).catch((e) => setError(e instanceof Error ? e.message : 'Ошибка'));
    void get<any[]>('/api/cabinet/specialists').then(setSpecialists).catch(() => {});
  }, []);

  if (error) return <div className="notice notice-err">{error}</div>;
  if (!profile) return <div className="page-loading">Загрузка…</div>;

  const e = profile.enterprise || {};
  const year = new Date().getFullYear();
  return (
    <section className="stack-lg">
      <div className="page-top">
        <div>
          <h1 className="page-h1">Профиль организации и наградная квота</h1>
          <p className="page-sub">Реквизиты организации, расчёт годового лимита региональных наград и список специалистов.</p>
        </div>
      </div>

      <section className="card">
        <div className="card-head">
          <h2 className="section-h2">Реквизиты организации</h2>
        </div>
        <dl className="dl-grid">
          <div><dt>Полное наименование</dt><dd>{e.full_name || e.short_name || '—'}</dd></div>
          <div><dt>ИНН / ОГРН</dt><dd className="tabular">{[e.inn, e.ogrn].filter(Boolean).join(' / ') || '—'}</dd></div>
          <div><dt>Отрасль ОКВЭД</dt><dd>{e.okved || '—'}</dd></div>
          <div><dt>Адрес площадки</dt><dd>{e.address || '—'}</dd></div>
          <div><dt>Штатная численность</dt><dd className="tabular">{e.headcount_staff ?? '—'}</dd></div>
          <div><dt>Годовая квота региональных наград ({year})</dt><dd className="tabular">{e.annual_award_quota ?? '—'}</dd></div>
          <div className="col-span-2"><dt>Ответственный представитель кадровой службы</dt><dd>{[e.contact_person, e.contact_phone, e.contact_email].filter(Boolean).join(' · ') || '—'}</dd></div>
        </dl>
      </section>

      <div className="form-grid-3 tabular">
        <div className="card">
          <div style={{ fontSize: '0.8125rem', color: 'var(--fg-muted)' }}>Штат</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, margin: '4px 0' }}>{e.headcount_staff ?? '—'}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--fg-muted)' }}>человек</div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.8125rem', color: 'var(--fg-muted)' }}>Использовано / лимит</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, margin: '4px 0' }}>{e.used_award_quota_current_year ?? 0} / {e.annual_award_quota ?? '—'}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--fg-muted)' }}>наград в {year} году</div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.8125rem', color: 'var(--fg-muted)' }}>Остаток квоты</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, margin: '4px 0' }}>{e.remaining_quota ?? '—'}</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--fg-muted)' }}>доступно для подачи</div>
        </div>
      </div>

      <section className="card">
        <div className="card-head">
          <h2 className="section-h2">Специалисты и наставники организации</h2>
        </div>
        <div className="table-scroll">
          <table className="data">
            <thead>
              <tr>
                <th>Специалист</th>
                <th>Профессия и разряд</th>
                <th className="text-right">Отраслевой стаж</th>
                <th className="text-right">Ученики</th>
                <th>Предыдущая награда</th>
                <th className="text-right">Действие</th>
              </tr>
            </thead>
            <tbody>
              {specialists.map((s: any) => (
                <tr key={s.id}>
                  <td><strong>{s.full_name}</strong>{s.is_mentor ? <div style={{ fontSize: '0.75rem', color: 'var(--brand-600)' }}>наставник</div> : null}</td>
                  <td>{s.profession || '—'}{s.qualification_grade ? ` · ${s.qualification_grade} разряд` : ''}</td>
                  <td className="text-right tabular">{s.industry_tenure_years != null ? `${Number(s.industry_tenure_years).toFixed(2)} лет` : '—'}</td>
                  <td className="text-right tabular">{s.apprentices_count ?? 0}</td>
                  <td>{s.last_award_year ? `${s.last_award_year} г.` : '—'}</td>
                  <td className="text-right"><Link to={`/cabinet/new?specialist_id=${s.id}`} className="link-btn">Подача</Link></td>
                </tr>
              ))}
              {specialists.length === 0 && <tr><td colSpan={6} style={{ padding: 16, color: 'var(--fg-muted)' }}>Список специалистов пока пуст.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}

function CabinetRating() {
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
          <h1 className="page-h1">Рейтинг профессий</h1>
          <p className="page-sub">Отраслевой рейтинг специалистов региона по рабочим профессиям.</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <label className="label" htmlFor="cab-rating-prof" style={{ margin: 0 }}>Профессия:</label>
          <select id="cab-rating-prof" className="select" style={{ width: 260 }} value={profession} onChange={(e) => setProfession(e.target.value)}>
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
                <th className="text-center" style={{ width: 80 }}>Место</th>
                <th>Специалист</th>
                <th>Предприятие</th>
                <th>Профессия и разряд</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={`${r.place}-${r.full_name}`}>
                  <td className="tabular text-center"><strong>{r.place}</strong></td>
                  <td><strong>{r.full_name}</strong></td>
                  <td>{r.enterprise_name}</td>
                  <td>{r.profession}{r.grade_label ? ` · ${r.grade_label}` : ''}{r.is_mentor ? ' · Наставник' : ''}</td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={4} style={{ padding: 16, color: 'var(--fg-muted)' }}>Данные рейтинга пока не загружены.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
