import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { get } from '../../shared/lib/api';

type Contest = {
  id: number;
  title: string;
  venue: string;
  deadline_label: string;
  participant_categories: string;
  status: string;
  status_label: string;
  is_open: boolean;
};

type RatingRow = {
  place: number;
  full_name: string;
  enterprise_name: string;
  profession: string;
  qualification_grade?: number | null;
  grade_label?: string | null;
  is_mentor: boolean;
};

const docs = [
  {
    id: 'nd1',
    title: 'Порядок представления к региональным наградам и поощрениям работников промышленности',
    sub: 'Нормативы отраслевого стажа, расчёт годовых квот предприятий и перечень документов',
    content:
      '1. Субъекты подачи: кадровые службы промышленных предприятий Липецкой области (юридические лица).\n2. Требования к отраслевому стажу:\n   — Почётная грамота Губернатора ЛО, знак отличия «Почётный наставник», знак «Во славу земли Липецкой»: не менее 15 лет;\n   — Благодарность Губернатора ЛО: не менее 10 лет;\n   — Благодарственное письмо Правительства ЛО: не менее 5 лет.\n3. Периодичность: не ранее чем через 3 года после предыдущего регионального поощрения.\n4. Обязательный электронный комплект: письмо-ходатайство руководителя, копия трудовой книжки (или выписка СТД-СФР), согласие на обработку персональных данных.',
  },
  {
    id: 'nd2',
    title: 'Положение об организации областных публичных конкурсов «Лучший по профессии»',
    sub: 'Категории участников, порядок проведения теоретического и практического этапов, премирование',
    content:
      '1. Организатор: Министерство промышленности, инвестиций и науки Липецкой области.\n2. Участники: работники предприятий, ИП, самозанятые и студенты выпускных курсов СПО.\n3. Оценка: теория (30%), практика (50%), портфолио/наставничество (20%).\n4. Победители и призёры награждаются дипломами, премиями и включаются в отраслевой рейтинг специалистов региона.',
  },
  {
    id: 'nd3',
    title: 'Типовая форма согласия кандидата на обработку персональных данных',
    sub: 'Бланк для прикрепления в личном кабинете заявителя',
    content:
      'СОГЛАСИЕ НА ОБРАБОТКУ ПЕРСОНАЛЬНЫХ ДАННЫХ\n\nЯ, ___________________________, даю согласие Министерству промышленности, инвестиций и науки Липецкой области на обработку моих персональных данных в целях рассмотрения наградных материалов / участия в областном конкурсе «Лучший по профессии» и ведения реестра награждённых.\n\nДата: «___» _____________ 2026 г.        Подпись: _______________',
  },
];

export function PublicPortal() {
  const [contests, setContests] = useState<Contest[]>([]);
  const [rating, setRating] = useState<RatingRow[]>([]);
  const [profession, setProfession] = useState('');
  const [contestFilter, setContestFilter] = useState('');
  const [statusQuery, setStatusQuery] = useState('');
  const [statusResult, setStatusResult] = useState<{ kind: 'ok' | 'warn' | 'err'; text: string; link?: string } | null>(null);
  const [activeDoc, setActiveDoc] = useState<typeof docs[number] | null>(null);

  useEffect(() => {
    void get<Contest[]>('/api/public/contests').then(setContests).catch(() => setContests([]));
  }, []);
  useEffect(() => {
    const q = profession ? `?profession=${encodeURIComponent(profession)}` : '';
    void get<RatingRow[]>(`/api/public/rating${q}`).then(setRating).catch(() => setRating([]));
  }, [profession]);

  const professions = useMemo(() => {
    const set = new Set<string>();
    rating.forEach((r) => set.add(r.profession));
    return Array.from(set);
  }, [rating]);

  const filteredContests = contests.filter((c) => !contestFilter || c.status === contestFilter);

  async function onCheckStatus(e: React.FormEvent) {
    e.preventDefault();
    const q = statusQuery.trim();
    if (!q) {
      setStatusResult({ kind: 'warn', text: 'Введите номер заявки.' });
      return;
    }
    try {
      const r = await get<{ public_number: string; status_label: string }>(`/api/public/status/${encodeURIComponent(q)}`);
      setStatusResult({ kind: 'ok', text: `${r.public_number}: ${r.status_label}`, link: '/login' });
    } catch {
      setStatusResult({ kind: 'err', text: 'Заявка с указанным номером не найдена.' });
    }
  }

  function downloadDoc(doc: typeof docs[number]) {
    const blob = new Blob([doc.content], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${doc.id}.txt`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <>
      <a className="skip-link" href="#portal-main">Перейти к содержанию</a>
      <header className="site-header">
        <div className="site-header-inner">
          <a href="#top" className="site-brand" id="top">
            <span className="brand-icon" aria-hidden="true">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2l2.4 5.4L20 8.2l-4.1 3.9 1.1 5.7L12 15l-5 2.8 1.1-5.7L4 8.2l5.6-.8L12 2z"/></svg>
            </span>
            <span className="site-brand-text">
              <strong>Мастерство 48</strong>
              <span>МПИН Липецкой области</span>
            </span>
          </a>
          <nav className="site-nav" aria-label="Навигация по порталу">
            <a href="#directions" className="site-nav-link">Направления</a>
            <a href="#contests" className="site-nav-link">Конкурсы</a>
            <a href="#rating" className="site-nav-link">Рейтинг мастеров</a>
            <a href="#order" className="site-nav-link">Как подать</a>
            <a href="#docs" className="site-nav-link">Документы</a>
            <a href="#check-status" className="site-nav-link">Статус заявки</a>
          </nav>
          <div className="site-actions">
            <Link to="/register" className="btn btn-secondary">Подключить кабинет</Link>
            <Link to="/login" className="btn btn-primary">Войти в кабинет →</Link>
          </div>
        </div>
      </header>

      <main id="portal-main" className="site-main">
        <section aria-labelledby="portal-h1" className="hero-grid">
          <div className="hero-main">
            <div>
              <div className="hero-kicker">Министерство промышленности, инвестиций и науки Липецкой области</div>
              <h1 id="portal-h1" className="hero-h1">Профессиональные конкурсы, отраслевой рейтинг и региональные награды</h1>
              <p className="hero-lead">Официальный портал для промышленных предприятий, колледжей СПО и специалистов региона. Здесь можно подать представление к региональной награде, зарегистрировать участника конкурса «Лучший по профессии» и отследить рассмотрение документов в личном кабинете.</p>
            </div>
            <div className="hero-points" aria-label="Что доступно на портале">
              <div className="hero-point"><span className="hero-point-dot" aria-hidden="true"></span><span>Онлайн-подача без бумажной пересылки документов</span></div>
              <div className="hero-point"><span className="hero-point-dot" aria-hidden="true"></span><span>Проверка стажа, квоты предприятия и сроков до отправки заявки</span></div>
              <div className="hero-point"><span className="hero-point-dot" aria-hidden="true"></span><span>Статус рассмотрения и готовая выписка — в личном кабинете заявителя</span></div>
            </div>
            <div className="stack-md">
              <div className="hero-cta-row">
                <Link to="/login" className="btn btn-primary">Подать заявку онлайн →</Link>
                <a href="#contests" className="btn btn-secondary">Смотреть номинации</a>
              </div>
              <div className="hero-stats tabular">
                <div><div className="hero-stat-val">46 предприятий</div><div className="hero-stat-lbl">Подключены к подаче представлений</div></div>
                <div><div className="hero-stat-val">9 колледжей СПО</div><div className="hero-stat-lbl">Площадки и участники профконкурсов</div></div>
                <div><div className="hero-stat-val">До 14 дней</div><div className="hero-stat-lbl">Ориентир рассмотрения комплекта документов</div></div>
              </div>
            </div>
          </div>

          <aside className="hero-side" id="check-status" aria-label="Проверка статуса и вход в кабинет">
            <div className="stack-md">
              <div className="hero-side-top">
                <div>
                  <div className="label" style={{marginBottom: 4}}>Приёмная кампания 2026</div>
                  <h2 className="section-h2" style={{margin: 0}}>Проверить статус заявки</h2>
                </div>
                <span className="badge badge-ok">Приём открыт</span>
              </div>
              <p style={{margin:0,fontSize:'0.8125rem',color:'var(--fg-muted)'}}>Введите регистрационный номер — портал покажет этап рассмотрения и ссылку для входа в личный кабинет.</p>
              <form onSubmit={onCheckStatus} style={{display:'flex',gap:8,flexWrap:'wrap'}}>
                <input className="input tabular" style={{flex:1,minWidth:170}} placeholder="Например: REQ-2026-0418" aria-label="Номер заявки" value={statusQuery} onChange={(e) => setStatusQuery(e.target.value)} />
                <button type="submit" className="btn btn-secondary">Проверить</button>
              </form>
              {statusResult && (
                <div className={`notice ${statusResult.kind === 'ok' ? 'notice-ok' : statusResult.kind === 'warn' ? 'notice-warn' : 'notice-err'}`} style={{fontSize:'0.8125rem'}}>
                  <div>{statusResult.text}</div>
                  {statusResult.link && <div style={{marginTop:4}}><Link to={statusResult.link} style={{color:'inherit',fontWeight:600}}>Войти в личный кабинет →</Link></div>}
                </div>
              )}
            </div>
            <div className="hero-side-divider"></div>
            <div className="stack-md">
              <div>
                <h3 className="section-h3" style={{margin:0}}>Вход в личный кабинет</h3>
                <p style={{margin:'4px 0 0',fontSize:'0.8125rem',color:'var(--fg-muted)'}}>Выберите тип заявителя — откроется страница авторизации.</p>
              </div>
              <div style={{display:'flex',flexDirection:'column',gap:6}}>
                <Link to="/login?role=hr_plant" className="doc-row-link" style={{textDecoration:'none',padding:'8px 12px'}}>
                  <span><span style={{display:'block',fontWeight:500}}>Кадровая служба предприятия</span><span style={{display:'block',fontSize:'0.75rem',color:'var(--fg-muted)',marginTop:1}}>Наградные представления и выдвижение участников</span></span>
                  <span style={{fontSize:'0.8125rem',fontWeight:600,color:'var(--brand-600)',whiteSpace:'nowrap'}}>Войти →</span>
                </Link>
                <Link to="/login?role=spo" className="doc-row-link" style={{textDecoration:'none',padding:'8px 12px'}}>
                  <span><span style={{display:'block',fontWeight:500}}>Колледж / техникум СПО</span><span style={{display:'block',fontSize:'0.75rem',color:'var(--fg-muted)',marginTop:1}}>Заявки студентов и площадки конкурсов</span></span>
                  <span style={{fontSize:'0.8125rem',fontWeight:600,color:'var(--brand-600)',whiteSpace:'nowrap'}}>Войти →</span>
                </Link>
                <Link to="/login?role=self" className="doc-row-link" style={{textDecoration:'none',padding:'8px 12px'}}>
                  <span><span style={{display:'block',fontWeight:500}}>ИП и самозанятые специалисты</span><span style={{display:'block',fontSize:'0.75rem',color:'var(--fg-muted)',marginTop:1}}>Участие в конкурсах профессионального мастерства</span></span>
                  <span style={{fontSize:'0.8125rem',fontWeight:600,color:'var(--brand-600)',whiteSpace:'nowrap'}}>Войти →</span>
                </Link>
              </div>
              <Link to="/register" className="link-btn" style={{paddingLeft:0,textDecoration:'none'}}>Подключить организацию или участника →</Link>
            </div>
          </aside>
        </section>

        <section id="directions" className="section-block stack-md">
          <div>
            <h2 className="page-h1" style={{fontSize:'1.35rem'}}>Направления работы портала</h2>
            <p className="page-sub">Выберите траекторию подачи в зависимости от статуса заявителя.</p>
          </div>
          <div className="dir-grid">
            <article className="card dir-card">
              <div className="stack-md">
                <h3 className="section-h2">Региональные награды и поощрения</h3>
                <p style={{margin:0,color:'var(--fg-secondary)'}}>Приём ходатайств и наградных материалов от кадровых служб промышленных предприятий области с автоматическим расчётом годовой квоты и стажа.</p>
                <ul className="dir-list">
                  <li>Почётная грамота и Благодарность Губернатора Липецкой области</li>
                  <li>Благодарственное письмо Правительства Липецкой области</li>
                  <li>Знак отличия «Почётный наставник»</li>
                  <li>Почётный знак «Во славу земли Липецкой» и юбилейные медали</li>
                </ul>
              </div>
              <div style={{display:'flex',gap:10,flexWrap:'wrap',paddingTop:8}}>
                <Link to="/login" className="btn btn-primary">Подать представление →</Link>
                <a href="#docs" className="btn btn-secondary">Требования к стажу</a>
              </div>
            </article>
            <article className="card dir-card">
              <div className="stack-md">
                <h3 className="section-h2">Областные конкурсы «Лучший по профессии»</h3>
                <p style={{margin:0,color:'var(--fg-secondary)'}}>Публичные региональные соревнования профессионального мастерства по ведущим рабочим специальностям металлургии и машиностроения.</p>
                <ul className="dir-list">
                  <li>Выдвижение мастеров от предприятий, студентов СПО, ИП и самозанятых</li>
                  <li>Теоретический тест и практическое задание на производственных площадках</li>
                  <li>Денежные премии победителям и призёрам областного этапа</li>
                  <li>Включение результатов в отраслевой рейтинг специалистов региона</li>
                </ul>
              </div>
              <div style={{display:'flex',gap:10,flexWrap:'wrap',paddingTop:8}}>
                <Link to="/login" className="btn btn-primary">Подать заявку на конкурс →</Link>
                <a href="#contests" className="btn btn-secondary">График номинаций</a>
              </div>
            </article>
          </div>
        </section>

        <section id="contests" className="section-block stack-md">
          <div className="page-top">
            <div>
              <h2 className="page-h1" style={{fontSize:'1.35rem'}}>Номинации конкурса «Лучший по профессии»</h2>
              <p className="page-sub">Актуальный график приёма заявок и площадки проведения практических испытаний.</p>
            </div>
            <select className="select" style={{width:230}} aria-label="Фильтр номинаций по статусу" value={contestFilter} onChange={(e) => setContestFilter(e.target.value)}>
              <option value="">Все номинации</option>
              <option value="OPEN">Приём заявок открыт</option>
              <option value="JURY">Идёт оценка комиссии</option>
            </select>
          </div>
          <div className="card">
            <div className="table-scroll">
              <table className="data">
                <thead><tr><th>Рабочая профессия / номинация</th><th>Площадка проведения</th><th>Допускаемые участники</th><th>Приём заявок</th><th>Статус</th><th>Участие</th></tr></thead>
                <tbody>
                  {filteredContests.map((c) => (
                    <tr key={c.id}>
                      <td><strong>{c.title}</strong></td>
                      <td>{c.venue}</td>
                      <td>{c.participant_categories}</td>
                      <td className="tabular nowrap">{c.deadline_label}</td>
                      <td><span className={`badge ${c.is_open ? 'badge-ok' : 'badge-info'}`}>{c.status_label}</span></td>
                      <td className="nowrap">{c.is_open ? <Link to="/login" className="link-btn" style={{textDecoration:'none',paddingLeft:0}}>Подать заявку →</Link> : <span style={{color:'var(--fg-muted)',fontSize:'0.8125rem'}}>Приём закрыт</span>}</td>
                    </tr>
                  ))}
                  {filteredContests.length === 0 && <tr><td colSpan={6} className="muted">Номинации не найдены.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section id="rating" className="section-block stack-md">
          <div className="page-top">
            <div>
              <h2 className="page-h1" style={{fontSize:'1.35rem'}}>Отраслевой рейтинг специалистов региона</h2>
              <p className="page-sub">Открытая витрина лучших мастеров и наставников промышленных предприятий Липецкой области.</p>
            </div>
            <div style={{display:'flex',alignItems:'center',gap:8,flexWrap:'wrap'}}>
              <label htmlFor="flt-prof" style={{fontSize:'0.84375rem',fontWeight:600,color:'var(--fg-secondary)'}}>Профессия:</label>
              <select id="flt-prof" className="select" style={{width:250}} value={profession} onChange={(e) => setProfession(e.target.value)}>
                <option value="">Все рабочие профессии</option>
                {professions.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>
          <div className="card">
            <div className="table-scroll">
              <table className="data">
                <thead><tr><th className="text-center" style={{width:80}}>Место</th><th>Специалист</th><th>Предприятие</th><th>Профессия и разряд</th></tr></thead>
                <tbody>
                  {rating.map((r) => (
                    <tr key={`${r.place}-${r.full_name}`}>
                      <td className="tabular text-center"><strong>{r.place}</strong></td>
                      <td><strong>{r.full_name}</strong></td>
                      <td>{r.enterprise_name}</td>
                      <td>{r.profession}{r.grade_label ? ` · ${r.grade_label}` : ''}{r.is_mentor ? ' · Наставник' : ''}</td>
                    </tr>
                  ))}
                  {rating.length === 0 && <tr><td colSpan={4} className="muted">Данные рейтинга пока не загружены.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section id="order" className="section-block stack-md">
          <div>
            <h2 className="page-h1" style={{fontSize:'1.35rem'}}>Порядок подачи документов через личный кабинет</h2>
            <p className="page-sub">Весь цикл — от заполнения представления до получения выписки из правового акта — проходит без бумажной пересылки.</p>
          </div>
          <div className="process-grid">
            {[
              ['1', 'Подключение кабинета', 'Кадровая служба предприятия, колледж СПО или самозанятый мастер направляет заявку на регистрацию кабинета и получает доступ.'],
              ['2', 'Заполнение и документы', 'В форме указываются достижения кандидата и прикрепляются копия трудовой книжки (или выписка СТД-СФР), ходатайство и согласие на обработку ПДн.'],
              ['3', 'Проверка до отправки', 'Кабинет сразу сверяет отраслевой стаж, соблюдение 3-летнего интервала между наградами и остаток годовой квоты предприятия.'],
              ['4', 'Рассмотрение и выписка', 'Статус прохождения отображается в личном кабинете; после подписания правового акта или протокола комиссии выписка доступна для скачивания.'],
            ].map(([n, title, text]) => (
              <div className="card" key={n}>
                <div className="process-step-num tabular">{n}</div>
                <h3 className="section-h3">{title}</h3>
                <p style={{margin:0,color:'var(--fg-muted)',fontSize:'0.84375rem'}}>{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="docs" className="section-block stack-md">
          <div>
            <h2 className="page-h1" style={{fontSize:'1.35rem'}}>Нормативные положения и типовые формы</h2>
            <p className="page-sub">Нажмите на документ для просмотра основных требований или скачивания бланка.</p>
          </div>
          <div className="card stack-md">
            {docs.map((d) => (
              <button key={d.id} type="button" className="doc-row-link" onClick={() => setActiveDoc(d)}>
                <div><div className="doc-row-title">{d.title}</div><div style={{fontSize:'0.75rem',color:'var(--fg-muted)',marginTop:2}}>{d.sub}</div></div>
                <span style={{fontSize:'0.8125rem',fontWeight:600,color:'var(--brand-600)',whiteSpace:'nowrap'}}>Открыть →</span>
              </button>
            ))}
          </div>
          <div className="card" style={{display:'flex',flexWrap:'wrap',alignItems:'center',justifyContent:'space-between',gap:16}}>
            <div>
              <h3 className="section-h2">Готовы направить представление или конкурсную заявку?</h3>
              <p style={{margin:'4px 0 0',color:'var(--fg-muted)',fontSize:'0.875rem'}}>Авторизуйтесь в личном кабинете организации или подключите нового участника.</p>
            </div>
            <div style={{display:'flex',gap:10,flexWrap:'wrap'}}>
              <Link to="/register" className="btn btn-secondary">Подключить организацию</Link>
              <Link to="/login" className="btn btn-primary">Войти в личный кабинет →</Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="site-footer-inner">
          <div>
            <strong style={{color:'var(--fg-primary)'}}>Министерство промышленности, инвестиций и науки Липецкой области</strong>
            <div>г. Липецк, пл. Плеханова, 1 · Отдел промышленности и инноваций · +7 (4742) 22-87-10</div>
          </div>
          <div className="site-footer-links">
            <Link to="/login">Личный кабинет заявителя</Link>
            <Link to="/register">Подключение кабинета</Link>
            <Link to="/login/internal">Служебный вход</Link>
          </div>
        </div>
      </footer>

      {activeDoc && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="doc-title" onClick={(e) => { if (e.target === e.currentTarget) setActiveDoc(null); }}>
          <div className="modal-box stack-md">
            <div className="card-head" style={{marginBottom:0}}>
              <div>
                <h2 id="doc-title" className="section-h2">{activeDoc.title}</h2>
                <div style={{fontSize:'0.75rem',color:'var(--fg-muted)',marginTop:2}}>{activeDoc.sub}</div>
              </div>
              <button type="button" className="btn btn-secondary" onClick={() => setActiveDoc(null)}>Закрыть</button>
            </div>
            <div style={{padding:16,border:'1px solid var(--border-table)',borderRadius:'var(--radius-md)',background:'var(--bg-subtle)',fontSize:'0.84375rem',lineHeight:1.55,whiteSpace:'pre-wrap'}}>{activeDoc.content}</div>
            <div style={{display:'flex',justifyContent:'flex-end',gap:8}}>
              <button type="button" className="btn btn-primary" onClick={() => downloadDoc(activeDoc)}>Скачать документ</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
