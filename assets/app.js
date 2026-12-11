/* ==========================================================================
   Мастерство 48 — Единая система наград и профконкурсов МПИН Липецкой области
   Чистый пользовательский интерфейс без технического жаргона (весь ИИ- и БД-контур
   работает латентно «под капотом»)
   ========================================================================== */

(function () {
  "use strict";

  const ROLE_LABELS = {
    EXEC: "Руководитель МПИН",
    MPIN: "Отдел промышленности МПИН",
    HR_PLANT: "Кадровая служба предприятия",
    JURY: "Член комиссии / Эксперт СУЗа",
    UGS: "Управление госслужбы ЛО",
  };

  const PERM_LABELS = {
    create_app: "Рекомендации из рейтинга",
    verify_mpin: "Проверка заявок",
    form_tenure: "Редактирование стажа",
    form_jury: "Оценочный лист",
    manage_refs: "Предприятия и квоты",
    export_sed: "Выгрузка в СЭД «ДЕЛО»",
    approve_accounts: "Подключение кабинетов",
    manage_rights: "Управление правами",
  };

  let users = [
    {
      id: 1,
      login: "minister",
      pass: "min123",
      full_name: "Заместитель министра ПИН ЛО",
      role: "EXEC",
      plant_id: null,
      permissions: {
        create_app: true, verify_mpin: true, form_tenure: true, form_jury: true,
        manage_refs: true, export_sed: true, approve_accounts: true, manage_rights: true,
      },
    },
    {
      id: 2,
      login: "mpin",
      pass: "mpin123",
      full_name: "Воронова Ирина Павловна",
      role: "MPIN",
      plant_id: null,
      permissions: {
        create_app: true, verify_mpin: true, form_tenure: true, form_jury: false,
        manage_refs: true, export_sed: true, approve_accounts: true, manage_rights: false,
      },
    },
    {
      id: 4,
      login: "jury",
      pass: "jury123",
      full_name: "Платонов Игорь Сергеевич (Липецкий металлургический колледж)",
      role: "JURY",
      plant_id: null,
      permissions: {
        create_app: false, verify_mpin: false, form_tenure: false, form_jury: true,
        manage_refs: false, export_sed: false, approve_accounts: false, manage_rights: false,
      },
    },
    {
      id: 5,
      login: "ugs",
      pass: "ugs123",
      full_name: "Кузнецова Анна Андреевна (УпрГосслужбы ЛО)",
      role: "UGS",
      plant_id: null,
      permissions: {
        create_app: false, verify_mpin: true, form_tenure: false, form_jury: false,
        manage_refs: false, export_sed: true, approve_accounts: false, manage_rights: false,
      },
    },
  ];

  let currentUser = null;

  function can(perm) {
    if (!currentUser) return false;
    if (currentUser.role === "EXEC") return true;
    return Boolean(currentUser.permissions && currentUser.permissions[perm]);
  }

  let enterprises = [
    {
      id: 1,
      org_form: "ПАО",
      full_name: "ПАО «НЛМК»",
      inn: "4823006703",
      ogrn: "1024800823123",
      okved: "24.10 Металлургия",
      headcount_staff: 26400,
      annual_award_quota: 12,
      used_quota_current_year: 8,
      address: "г. Липецк, пл. Металлургов, 2",
      contact_person: "Смирнова О.В., дирекция по персоналу",
    },
    {
      id: 2,
      org_form: "АО",
      full_name: "АО «Энергия»",
      inn: "4821003512",
      ogrn: "1024800791014",
      okved: "27.20 Производство аккумуляторов",
      headcount_staff: 2150,
      annual_award_quota: 4,
      used_quota_current_year: 2,
      address: "г. Елец, п. Электрик, 1",
      contact_person: "Белова Н.С., отдел кадров",
    },
    {
      id: 3,
      org_form: "ООО",
      full_name: "ООО «Генборг» (ОЭЗ ППТ «Липецк»)",
      inn: "4802013190",
      ogrn: "1144827004819",
      okved: "27.11 Электродвигатели",
      headcount_staff: 640,
      annual_award_quota: 2,
      used_quota_current_year: 1,
      address: "Грязинский р-н, тер. ОЭЗ «Липецк»",
      contact_person: "Карпов Д.А., HR-отдел",
    },
    {
      id: 4,
      org_form: "ООО",
      full_name: "ООО «Лебедянский машиностроительный завод»",
      inn: "4811004890",
      ogrn: "1034800051120",
      okved: "28.12 Машиностроение",
      headcount_staff: 1280,
      annual_award_quota: 3,
      used_quota_current_year: 3,
      address: "г. Лебедянь, ул. Машиностроителей, 1",
      contact_person: "Фролова Е.М., начальник ОК",
    },
  ];

  let specialists = [
    {
      id: 101,
      enterprise_id: 1,
      full_name: "Соколов Виктор Андреевич",
      birth_date: "1981-04-14",
      profession: "Операторы станков с ЧПУ",
      grade: "6 разряд",
      is_mentor: true,
      apprentices_count: 9,
      industry_years: 21.1,
      plant_years: 14.1,
      theory_pts: 95,
      practice_pts: 98,
      portfolio_pts: 94,
      last_award_year: 2021,
      recommend_award: "Почётная грамота Губернатора Липецкой области",
    },
    {
      id: 102,
      enterprise_id: 2,
      full_name: "Ковалёва Елена Сергеевна",
      birth_date: "1978-09-22",
      profession: "Электрогазосварщики",
      grade: "6 разряд",
      is_mentor: true,
      apprentices_count: 14,
      industry_years: 22.5,
      plant_years: 19.0,
      theory_pts: 96,
      practice_pts: 97,
      portfolio_pts: 98,
      last_award_year: 2020,
      recommend_award: "Знак отличия «Почётный наставник»",
    },
    {
      id: 103,
      enterprise_id: 3,
      full_name: "Чернышёв Дмитрий Олегович",
      birth_date: "1985-11-03",
      profession: "Операторы станков с ЧПУ",
      grade: "6 разряд",
      is_mentor: true,
      apprentices_count: 6,
      industry_years: 15.4,
      plant_years: 8.5,
      theory_pts: 91,
      practice_pts: 93,
      portfolio_pts: 90,
      last_award_year: null,
      recommend_award: "Благодарственное письмо Правительства ЛО",
    },
    {
      id: 104,
      enterprise_id: 1,
      full_name: "Лукин Сергей Петрович",
      birth_date: "1983-02-18",
      profession: "Электрогазосварщики",
      grade: "6 разряд",
      is_mentor: true,
      apprentices_count: 7,
      industry_years: 16.0,
      plant_years: 16.0,
      theory_pts: 90,
      practice_pts: 92,
      portfolio_pts: 89,
      last_award_year: 2022,
      recommend_award: "Благодарность Губернатора Липецкой области",
    },
    {
      id: 105,
      enterprise_id: 4,
      full_name: "Морозов Артём Игоревич",
      birth_date: "1996-07-09",
      profession: "Токари-универсалы",
      grade: "4 разряд",
      is_mentor: false,
      apprentices_count: 1,
      industry_years: 6.4,
      plant_years: 4.1,
      theory_pts: 86,
      practice_pts: 88,
      portfolio_pts: 82,
      last_award_year: null,
      recommend_award: "Участник конкурса «Лучший по профессии»",
    },
  ];

  const STATUS_META = {
    DRAFT: { label: "Черновик", cls: "badge-neutral" },
    NEED_FIX: { label: "Требуется доработка", cls: "badge-err" },
    READY_MPIN: { label: "На проверке МПИН", cls: "badge-warn" },
    JURY_SCORING: { label: "Оценка комиссии", cls: "badge-info" },
    SENT_SED: { label: "Выгружено в СЭД «ДЕЛО»", cls: "badge-info" },
    AWARD_DONE: { label: "Акт подписан", cls: "badge-ok" },
    CONTEST_DONE: { label: "Протокол утверждён", cls: "badge-ok" },
  };

  let applications = [
    {
      id: "REQ-2026-0418",
      reg_no: "НГ-12/26",
      flow: "AWARD",
      enterprise_id: 1,
      specialist_id: 101,
      award_or_nomination: "Почётная грамота Губернатора Липецкой области",
      norm_industry_years: 15,
      submission_date: "2026-12-11",
      petition_number: "Исх. № НЛМК-48/1920 от 10.12.2026",
      merits_text: "Снизил технологический брак обработки валков на станках с ЧПУ на 18,4% за 2024–2026 гг. Автор 3 внедрённых рацпредложений (акт экономического эффекта цеха № 4). Подготовил 9 молодых операторов ЧПУ.",
      status: "READY_MPIN",
      sed_package_id: "",
      tenure_rows: [
        { seq: 1, period: "09.2005 – 05.2008", org: "ОАО «Липецкий станкозавод»", position: "Оператор станков с ПУ 3 разряда", kind: "Отраслевой", years: 2.7, page: "ТК, стр. 4", check_stamp: false },
        { seq: 2, period: "06.2008 – 10.2012", org: "ООО «ПромМашДеталь»", position: "Оператор станков с ЧПУ 4 разряда", kind: "Отраслевой", years: 4.3, page: "ТК, стр. 5", check_stamp: false },
        { seq: 3, period: "11.2012 – 08.2018", org: "ПАО «НЛМК», Ремонтно-механический цех № 4", position: "Оператор станков с ЧПУ 5 разряда", kind: "Текущий завод (отраслевой)", years: 5.8, page: "ТК, стр. 7", check_stamp: false },
        { seq: 4, period: "09.2018 – 12.2026", org: "ПАО «НЛМК», Цех станочной обработки", position: "Оператор станков с ЧПУ 6 разряда", kind: "Текущий завод (отраслевой)", years: 8.3, page: "ТК, стр. 9", check_stamp: false },
      ],
      jury_rows: [
        { seq: 1, stage: "Теоретический тест (допуски ЧПУ)", expert: "Платонов И.С. (ЛМК)", max_pts: 100, actual_pts: 95, weight: 0.3 },
        { seq: 2, stage: "Практическая обработка детали по чертежу", expert: "Комиссия МПИН и ЛГТУ", max_pts: 100, actual_pts: 98, weight: 0.5 },
        { seq: 3, stage: "Портфолио рацпредложений и наставничество", expert: "Отдел промышленности МПИН", max_pts: 100, actual_pts: 94, weight: 0.2 },
      ],
      files: [
        {
          id: "f1",
          name: "Трудовая_книжка_Соколов_ВА_12стр.pdf",
          kind: "Копия трудовой книжки",
          status: "Записи сверены (12 стр.)",
          preview: "КОПИЯ ТРУДОВОЙ КНИЖКИ (серия ТК-II № 4819204)\nВладелец: Соколов Виктор Андреевич, 14.04.1981 г.р.\n\nЗапись № 4 (стр. 4): 01.09.2005 — 15.05.2008 · ОАО «Липецкий станкозавод» · Оператор станков с ПУ 3 разряда.\nЗапись № 7 (стр. 5): 02.06.2008 — 19.10.2012 · ООО «ПромМашДеталь» · Оператор станков с ЧПУ 4 разряда.\nЗапись № 10 (стр. 7): 01.11.2012 — 31.08.2018 · ПАО «НЛМК», РМЦ-4 · Оператор станков с ЧПУ 5 разряда.\nЗапись № 14 (стр. 9): 01.09.2018 — по настоящее время · ПАО «НЛМК», ЦСО · Оператор станков с ЧПУ 6 разряда.\n\nКопия верна: отдел кадров ПАО «НЛМК», 10.12.2026.",
        },
        {
          id: "f2",
          name: "Ходатайство_ПАО_НЛМК_1920.pdf",
          kind: "Ходатайство предприятия",
          status: "Подписано руководителем",
          preview: "ПАО «НОВОЛИПЕЦКИЙ МЕТАЛЛУРГИЧЕСКИЙ КОМБИНАТ»\nИсх. № НЛМК-48/1920 от 10.12.2026\nВ Министерство промышленности, инвестиций и науки Липецкой области\n\nХОДАТАЙСТВО О НАГРАЖДЕНИИ\nПросим рассмотреть кандидатуру Соколова Виктора Андреевича, оператора станков с ЧПУ 6 разряда, к награждению Почётной грамотой Губернатора Липецкой области за многолетний добросовестный труд, снижение технологического брака на 18,4% и подготовку 9 молодых специалистов.",
        },
        {
          id: "f3",
          name: "Согласие_ПДн_Соколов.pdf",
          kind: "Согласие на обработку ПДн",
          status: "Подписано",
          preview: "СОГЛАСИЕ НА ОБРАБОТКУ ПЕРСОНАЛЬНЫХ ДАННЫХ\nЯ, Соколов Виктор Андреевич, даю согласие Министерству промышленности, инвестиций и науки Липецкой области на обработку моих персональных данных в целях рассмотрения наградных материалов.\nДата: 10.12.2026 · Подпись имеется.",
        },
      ],
      ai_brief: "",
    },
    {
      id: "REQ-2026-0417",
      reg_no: "ПН-12/26",
      flow: "AWARD",
      enterprise_id: 2,
      specialist_id: 102,
      award_or_nomination: "Знак отличия Липецкой области «Почётный наставник»",
      norm_industry_years: 15,
      submission_date: "2026-12-10",
      petition_number: "Исх. № ЭН-08/744 от 10.12.2026",
      merits_text: "Руководитель заводской школы аргонодуговой сварки АО «Энергия». Подготовила 14 выпускников Елецкого колледжа (удержание на заводе 93%), № 1 в областном рейтинге электрогазосварщиков.",
      status: "READY_MPIN",
      sed_package_id: "",
      tenure_rows: [
        { seq: 1, period: "06.2004 – 11.2007", org: "ОАО «Елецгидроагрегат»", position: "Электрогазосварщик 4 разряда", kind: "Отраслевой", years: 3.5, page: "ТК, стр. 3", check_stamp: true },
        { seq: 2, period: "12.2007 – 12.2026", org: "АО «Энергия» (г. Елец)", position: "Электрогазосварщик 6 разряда, мастер-наставник", kind: "Текущий завод (отраслевой)", years: 19.0, page: "СТД-СФР", check_stamp: false },
      ],
      jury_rows: [
        { seq: 1, stage: "Теория сварочного производства", expert: "Эксперт Елецкого колледжа", max_pts: 100, actual_pts: 96, weight: 0.3 },
        { seq: 2, stage: "Контрольный сварной шов (ВИК + УЗК)", expert: "Комиссия МПИН", max_pts: 100, actual_pts: 97, weight: 0.5 },
        { seq: 3, stage: "Результативность учеников на производстве", expert: "Отдел промышленности МПИН", max_pts: 100, actual_pts: 98, weight: 0.2 },
      ],
      files: [
        {
          id: "f4",
          name: "Трудовая_книжка_и_СТД_СФР_Ковалева_ЕС.pdf",
          kind: "Копия трудовой книжки и выписка СТД-СФР",
          status: "Требуется сверка печати на стр. 3",
          preview: "СВЕДЕНИЯ О ТРУДОВОЙ ДЕЯТЕЛЬНОСТИ (ТК + СТД-СФР)\nКандидат: Ковалёва Елена Сергеевна, 22.09.1978 г.р.\n\n1) 06.2004 – 11.2007 · ОАО «Елецгидроагрегат» · Электрогазосварщик 4 разряда (стр. 3 ТК — бледный оттиск круглой печати при увольнении, рекомендован визуальный осмотр).\n2) 12.2007 – наст. время · АО «Энергия» (г. Елец) · Электрогазосварщик 6 разряда, мастер-наставник (подтверждено выпиской СТД-СФР).",
        },
        {
          id: "f5",
          name: "Представление_АО_Энергия_744.pdf",
          kind: "Ходатайство предприятия",
          status: "Подписано руководителем",
          preview: "АКЦИОНЕРНОЕ ОБЩЕСТВО «ЭНЕРГИЯ» (г. Елец)\nИсх. № ЭН-08/744 от 10.12.2026\n\nПРЕДСТАВЛЕНИЕ\nНа награждение знаком отличия Липецкой области «Почётный наставник» Ковалёвой Елены Сергеевны, подготовившей 14 молодых электрогазосварщиков из числа выпускников СПО.",
        },
        {
          id: "f6",
          name: "Согласие_ПДн_Ковалева.pdf",
          kind: "Согласие на обработку ПДн",
          status: "Подписано",
          preview: "СОГЛАСИЕ НА ОБРАБОТКУ ПЕРСОНАЛЬНЫХ ДАННЫХ\nКовалёва Елена Сергеевна · Дата подписания: 09.12.2026.",
        },
      ],
      ai_brief: "",
    },
    {
      id: "REQ-2026-0415",
      reg_no: "ЛПП-12/26",
      flow: "CONTEST",
      enterprise_id: 3,
      specialist_id: 103,
      award_or_nomination: "Областной конкурс «Лучший по профессии» — Оператор ЧПУ",
      norm_industry_years: 3,
      submission_date: "2026-12-08",
      petition_number: "Заявка № ГБ-112 от 08.12.2026",
      merits_text: "Ведущий наладчик-оператор линии статоров электродвигателей в ОЭЗ ППТ «Липецк», освоил 4 новых типоразмера продукции.",
      status: "JURY_SCORING",
      sed_package_id: "",
      tenure_rows: [
        { seq: 1, period: "07.2011 – 05.2018", org: "ЗАО «ЛипецкМаш»", position: "Оператор ЧПУ 5 разряда", kind: "Отраслевой", years: 6.9, page: "ТК, стр. 4", check_stamp: false },
        { seq: 2, period: "06.2018 – 12.2026", org: "ООО «Генборг» (ОЭЗ «Липецк»)", position: "Оператор ЧПУ 6 разряда", kind: "Текущий завод (отраслевой)", years: 8.5, page: "СТД-СФР", check_stamp: false },
      ],
      jury_rows: [
        { seq: 1, stage: "Теоретический этап (программирование G-code)", expert: "Платонов И.С. (ЛМК)", max_pts: 100, actual_pts: 91, weight: 0.3 },
        { seq: 2, stage: "Практическое изготовление детали", expert: "Комиссия МПИН", max_pts: 100, actual_pts: 93, weight: 0.5 },
        { seq: 3, stage: "Производственное портфолио", expert: "Отдел промышленности МПИН", max_pts: 100, actual_pts: 90, weight: 0.2 },
      ],
      files: [
        {
          id: "f7",
          name: "СТД_СФР_Чернышев_ДО.pdf",
          kind: "Выписка СТД-СФР",
          status: "Проверено",
          preview: "ВЫПИСКА СТД-СФР\nЧернышёв Дмитрий Олегович · Отраслевой стаж 15,4 года.",
        },
        {
          id: "f8",
          name: "Анкета_конкурсанта_Чернышев.pdf",
          kind: "Заявка участника конкурса",
          status: "Проверено",
          preview: "ЗАЯВКА НА УЧАСТИЕ В ОБЛАСТНОМ КОНКУРСЕ «ЛУЧШИЙ ПО ПРОФЕССИИ»\nНоминация: Оператор станков с ЧПУ · ООО «Генборг».",
        },
      ],
      ai_brief: "",
    },
    {
      id: "REQ-2026-0412",
      reg_no: "НГ-11/26",
      flow: "AWARD",
      enterprise_id: 4,
      specialist_id: 105,
      award_or_nomination: "Почётная грамота Губернатора Липецкой области",
      norm_industry_years: 15,
      submission_date: "2026-12-06",
      petition_number: "Черновик ОК Лебедянского машзавода",
      merits_text: "Выполняет сменные нормы на токарно-винторезном участке механосборочного цеха.",
      status: "NEED_FIX",
      sed_package_id: "",
      tenure_rows: [
        { seq: 1, period: "08.2020 – 11.2022", org: "ООО «РемСтройМеталл»", position: "Токарь 3 разряда", kind: "Отраслевой", years: 2.3, page: "ТК, стр. 2", check_stamp: false },
        { seq: 2, period: "12.2022 – 12.2026", org: "ООО «Лебедянский машзавод»", position: "Токарь 4 разряда", kind: "Текущий завод (отраслевой)", years: 4.1, page: "ТК, стр. 3", check_stamp: false },
      ],
      jury_rows: [],
      files: [
        {
          id: "f9",
          name: "Трудовая_Морозов_АИ.pdf",
          kind: "Копия трудовой книжки",
          status: "Стаж 6,4 г. (норматив 15 лет)",
          preview: "КОПИЯ ТРУДОВОЙ КНИЖКИ\nМорозов Артём Игоревич · Подтверждённый стаж в отрасли: 6,4 года (требование для Почётной грамоты Губернатора ЛО — не менее 15 лет).",
        },
      ],
      ai_brief: "",
    },
  ];

  let awardRegistry = [
    {
      id: "ACT-2026-88",
      fio: "Тихонов Илья Максимович",
      enterprise: "ПАО «НЛМК»",
      profession: "Операторы станков с ЧПУ",
      award_type: "Знак отличия «Почётный наставник»",
      legal_act_number: "Распоряжение Губернатора ЛО № 412-р",
      legal_act_date: "24.11.2026",
    },
    {
      id: "ACT-2026-79",
      fio: "Сафонова Марина Викторовна",
      enterprise: "АО «Энергия»",
      profession: "Слесари КИПиА",
      award_type: "Благодарственное письмо Правительства Липецкой области",
      legal_act_number: "Постановление Правительства ЛО № 618",
      legal_act_date: "14.10.2026",
    },
    {
      id: "ACT-2026-64",
      fio: "Громов Алексей Николаевич",
      enterprise: "ООО «Генборг» (ОЭЗ ППТ «Липецк»)",
      profession: "Электрогазосварщики",
      award_type: "Юбилейная медаль «Во славу земли Липецкой»",
      legal_act_number: "Распоряжение Губернатора ЛО № 355-р",
      legal_act_date: "28.09.2026",
    },
  ];

  // Заявки на подключение личных кабинетов: на внешней плашке только ФИО и название организации
  let accountRegistrations = [
    {
      id: 31,
      full_name: "Захарова Наталья Юрьевна",
      login: "hr_svsokol",
      org: "АО «ЛМЗ „Свободный сокол“»",
      position: "Начальник отдела кадров",
      requested_role: "HR_PLANT",
      phone: "+7 (4742) 35-14-20",
      email: "zaharova@svsokol.ru",
      status: "PENDING",
    },
    {
      id: 30,
      full_name: "Мельников Сергей Владимирович",
      login: "exp_gtu",
      org: "ЛГТУ",
      position: "Доцент кафедры технологии машиностроения",
      requested_role: "JURY",
      phone: "+7 (4742) 32-80-11",
      email: "melnikov@stu.lipetsk.ru",
      status: "APPROVED",
    },
  ];

  // Подхватываем заявки и запросы на подключение кабинетов, отправленные из внешнего кабинета заявителя
  try {
    const extRegs = JSON.parse(window.localStorage.getItem("masterstvo48_shared_regs_v1") || "[]");
    extRegs.forEach((r) => {
      if (!accountRegistrations.some((x) => x.id === r.id)) {
        accountRegistrations.unshift(r);
      }
    });
    const extApps = JSON.parse(window.localStorage.getItem("masterstvo48_shared_apps_v1") || "[]");
    extApps.forEach((ea) => {
      if (!enterprises.some((e) => e.id === Number(ea.enterprise_id))) {
        enterprises.push({
          id: Number(ea.enterprise_id),
          org_form: "Организация",
          full_name: ea.enterprise_id === 5 ? "ГОБПОУ «Липецкий металлургический колледж»" : "Заявитель конкурса",
          inn: "4823008915",
          ogrn: "1024840839110",
          okved: "Профильная отрасль",
          headcount_staff: 145,
          annual_award_quota: 1,
          used_quota_current_year: 0,
          address: "г. Липецк",
          contact_person: "Представитель заявителя",
        });
      }
      let sp = specialists.find((s) => s.full_name === ea.fio);
      if (!sp) {
        const indY = (ea.tenure_rows || []).reduce((s, r) => s + (Number(r.years) || 0), 0);
        sp = {
          id: 200 + specialists.length,
          enterprise_id: Number(ea.enterprise_id) || 1,
          full_name: ea.fio || "Кандидат",
          birth_date: "1985-05-10",
          profession: ea.profession || "Рабочая профессия",
          grade: ea.grade || "5 разряд",
          is_mentor: false,
          apprentices_count: 0,
          industry_years: +indY.toFixed(1),
          plant_years: +indY.toFixed(1),
          theory_pts: 90,
          practice_pts: 92,
          portfolio_pts: 88,
          last_award_year: null,
          recommend_award: ea.award_or_nomination || "Региональная награда",
        };
        specialists.push(sp);
      }
      const normalized = {
        id: ea.id,
        reg_no: ea.reg_no || "НГ-26",
        flow: ea.flow || "AWARD",
        enterprise_id: Number(ea.enterprise_id) || 1,
        specialist_id: sp.id,
        award_or_nomination: ea.award_or_nomination,
        norm_industry_years: Number(ea.norm_industry_years) || 15,
        submission_date: ea.submission_date || "2026-12-11",
        petition_number: ea.petition_number || "Онлайн-подача",
        merits_text: ea.merits_text || "",
        status: ea.status || "READY_MPIN",
        sed_package_id: "",
        tenure_rows: (ea.tenure_rows || []).map((r, i) => ({
          seq: i + 1,
          period: r.period,
          org: r.org,
          position: r.position,
          kind: r.kind,
          years: r.years,
          page: r.page || "Трудовая / СТД",
          check_stamp: false,
        })),
        jury_rows: [],
        files: ea.files || [],
        ai_brief: "",
      };
      applications = applications.filter((a) => a.id !== normalized.id);
      applications.unshift(normalized);
    });
  } catch (_) {
    // Игнорируем ограничения хранилища
  }

  let route = { page: "login", appId: null, formKind: null };
  let editingAppMeta = false;
  let editingEnterpriseId = null;
  let openAccId = null;
  let activeDocPreview = null;
  let lastFocused = null;

  function getEnterprise(id) {
    return enterprises.find((e) => e.id === Number(id)) || enterprises[0];
  }

  function getSpecialist(id) {
    return specialists.find((s) => s.id === Number(id)) || specialists[0];
  }

  function calcAppTenure(app) {
    let total = 0;
    let ind = 0;
    let plant = 0;
    app.tenure_rows.forEach((r) => {
      const y = Number(r.years) || 0;
      total += y;
      if (r.kind.toLowerCase().includes("отрасл")) ind += y;
      if (r.kind.toLowerCase().includes("текущ")) plant += y;
    });
    return {
      total: +total.toFixed(1),
      industry: +ind.toFixed(1),
      plant: +plant.toFixed(1),
      needsStampCheck: app.tenure_rows.some((r) => r.check_stamp),
    };
  }

  function calcAppGate(app) {
    const ent = getEnterprise(app.enterprise_id);
    const sp = getSpecialist(app.specialist_id);
    const ten = calcAppTenure(app);
    const quotaRem = ent.annual_award_quota - ent.used_quota_current_year;
    const quotaOk = app.flow === "CONTEST" ? true : quotaRem > 0 || app.status === "AWARD_DONE" || app.status === "SENT_SED";
    const intervalOk = !sp.last_award_year || (2026 - sp.last_award_year) >= 3;
    const tenureOk = ten.industry >= app.norm_industry_years;
    return { quotaOk, quotaRem, intervalOk, tenureOk, allOk: quotaOk && intervalOk && tenureOk };
  }

  function calcRatingScore(sp) {
    const contestIdx = +(sp.theory_pts * 0.3 + sp.practice_pts * 0.5 + sp.portfolio_pts * 0.2).toFixed(1);
    const tenureIdx = Math.min(10, +(sp.industry_years * 0.45).toFixed(1));
    const mentorIdx = Math.min(10, +(sp.apprentices_count * 0.7).toFixed(1));
    const total = Math.min(100, +(contestIdx * 0.8 + tenureIdx + mentorIdx).toFixed(1));
    return { contestIdx, tenureIdx, mentorIdx, total };
  }

  // Латентная сборка краткого заключения без упоминания ИИ-стека в тексте
  function buildCandidateBrief(app) {
    if (app.ai_brief && app.ai_brief.trim()) return app.ai_brief;
    const ent = getEnterprise(app.enterprise_id);
    const sp = getSpecialist(app.specialist_id);
    const ten = calcAppTenure(app);
    const gate = calcAppGate(app);
    const rt = calcRatingScore(sp);

    const lines = [
      "1. Кандидат: " + sp.full_name + " (" + sp.profession + ", " + sp.grade + "), " + ent.full_name + ".",
      "2. Трудовой стаж: отраслевой — " + String(ten.industry).replace(".", ",") + " г. при норме не менее " + app.norm_industry_years + " лет (" + (gate.tenureOk ? "соответствует" : "не соответствует") + "), на текущем предприятии — " + String(ten.plant).replace(".", ",") + " г." + (ten.needsStampCheck ? " Рекомендована визуальная сверка печати на стр. 3 трудовой книжки." : ""),
      "3. Квота и периодичность: квота предприятия " + ent.used_quota_current_year + " из " + ent.annual_award_quota + " (" + (gate.quotaOk ? "доступно" : "исчерпана") + "); предыдущее награждение — " + (sp.last_award_year ? sp.last_award_year + " г. (интервал соблюдён)" : "ранее не награждался") + ".",
      "4. Профессиональный рейтинг: " + String(rt.total).replace(".", ",") + " из 100 (конкурсная оценка — " + String(rt.contestIdx).replace(".", ",") + ", подготовлено учеников — " + sp.apprentices_count + ").",
      "5. Производственные заслуги: " + app.merits_text,
    ];
    return lines.join("\n");
  }

  function toast(text) {
    const box = document.getElementById("toast-box");
    box.innerHTML = "";
    const d = document.createElement("div");
    d.className = "toast-msg";
    d.textContent = text;
    box.appendChild(d);
    setTimeout(() => {
      if (box.contains(d)) box.removeChild(d);
    }, 3200);
  }

  function downloadTextFile(filename, content) {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 500);
  }

  document.addEventListener("input", (e) => {
    const t = e.target;
    if (t && t.tagName === "TEXTAREA") {
      t.style.height = "auto";
      t.style.height = Math.max(84, t.scrollHeight) + "px";
    }
  });

  // ==========================================================================
  // ШАПКА И НАВИГАЦИЯ
  // ==========================================================================
  function syncShell() {
    const authLogin = document.getElementById("screen-login");
    const authReg = document.getElementById("screen-register");
    const appShell = document.getElementById("app-shell");

    if (!currentUser && route.page !== "register") {
      route.page = "login";
    }

    if (route.page === "login") {
      authLogin.hidden = false;
      authReg.hidden = true;
      appShell.hidden = true;
      return;
    }
    if (route.page === "register") {
      authLogin.hidden = true;
      authReg.hidden = false;
      appShell.hidden = true;
      return;
    }

    authLogin.hidden = true;
    authReg.hidden = true;
    appShell.hidden = false;

    document.getElementById("hdr-user-name").textContent = currentUser.full_name;
    document.getElementById("hdr-user-role").textContent = ROLE_LABELS[currentUser.role] || currentUser.role;

    document.getElementById("nav-enterprises").hidden = !can("manage_refs") && currentUser.role !== "HR_PLANT";
    document.getElementById("nav-rights").hidden = !can("manage_rights");

    const mpinQueueCount = applications.filter((a) => a.status === "READY_MPIN").length;
    document.getElementById("cnt-apps").textContent = String(mpinQueueCount);
    const pendingAccs = accountRegistrations.filter((r) => r.status === "PENDING").length;
    const cntRegEl = document.getElementById("cnt-reg");
    cntRegEl.textContent = String(pendingAccs);
    cntRegEl.hidden = pendingAccs === 0;

    const activeTop = route.page === "app-detail" || route.page === "app-form" ? "applications" : route.page;
    document.querySelectorAll("[data-nav]").forEach((btn) => {
      if (btn.getAttribute("data-nav") === activeTop) {
        btn.setAttribute("aria-current", "page");
      } else {
        btn.removeAttribute("aria-current");
      }
    });

    document.querySelectorAll("[data-page]").forEach((sec) => {
      sec.hidden = sec.getAttribute("data-page") !== route.page;
    });

    window.scrollTo(0, 0);

    if (route.page === "applications") renderApplicationsList();
    if (route.page === "app-detail") renderApplicationDetail();
    if (route.page === "app-form") renderSubFormPage();
    if (route.page === "ratings") renderRatingsPage();
    if (route.page === "enterprises") renderEnterprisesPage();
    if (route.page === "monitoring") renderMonitoringPage();
    if (route.page === "registry") renderRegistryAndAccountsPage();
    if (route.page === "rights") renderRightsPage();
  }

  function navigateTo(page, params) {
    editingAppMeta = false;
    route = Object.assign({ page: page, appId: null, formKind: null }, params || {});
    syncShell();
  }

  // ==========================================================================
  // 1. РЕЕСТР ЗАЯВОК И ПРЕДСТАВЛЕНИЙ
  // ==========================================================================
  function renderApplicationsList() {
    const q = document.getElementById("flt-app-search").value.trim().toLowerCase();
    const fltFlow = document.getElementById("flt-app-flow").value;
    const fltStatus = document.getElementById("flt-app-status").value;

    const list = applications.filter((a) => {
      if (currentUser.role === "HR_PLANT" && currentUser.plant_id && a.enterprise_id !== currentUser.plant_id) {
        return false;
      }
      if (fltFlow && a.flow !== fltFlow) return false;
      if (fltStatus && a.status !== fltStatus) return false;
      if (!q) return true;
      const ent = getEnterprise(a.enterprise_id);
      const sp = getSpecialist(a.specialist_id);
      return (
        a.id.toLowerCase().includes(q) ||
        a.reg_no.toLowerCase().includes(q) ||
        sp.full_name.toLowerCase().includes(q) ||
        ent.full_name.toLowerCase().includes(q) ||
        a.award_or_nomination.toLowerCase().includes(q)
      );
    });

    const tbody = document.getElementById("apps-tbody");
    const empty = document.getElementById("apps-empty");
    tbody.innerHTML = "";

    if (list.length === 0) {
      empty.hidden = false;
      return;
    }
    empty.hidden = true;

    list.forEach((a) => {
      const ent = getEnterprise(a.enterprise_id);
      const sp = getSpecialist(a.specialist_id);
      const ten = calcAppTenure(a);
      const gate = calcAppGate(a);
      const st = STATUS_META[a.status] || STATUS_META.DRAFT;
      const sectionsDone = [
        a.tenure_rows.length > 0,
        gate.allOk,
        a.flow === "AWARD" ? a.files.length >= 2 : a.jury_rows.length > 0,
      ].filter(Boolean).length;

      const tr = document.createElement("tr");
      tr.innerHTML =
        '<td class="tabular nowrap"><strong>' + a.id + '</strong><div style="font-size:0.75rem;color:var(--fg-muted);">' + a.reg_no + "</div></td>" +
        "<td>" + (a.flow === "AWARD" ? '<span class="badge badge-ai">Награда</span>' : '<span class="badge badge-info">Конкурс</span>') + "</td>" +
        "<td><strong>" + sp.full_name + '</strong><div style="font-size:0.75rem;color:var(--fg-muted);">' + sp.profession + " · " + sp.grade + "</div></td>" +
        "<td>" + ent.full_name + '<div class="tabular nowrap" style="font-size:0.75rem;color:var(--fg-muted);">Квота: ' + ent.used_quota_current_year + " / " + ent.annual_award_quota + "</div></td>" +
        "<td>" + a.award_or_nomination + "</td>" +
        '<td class="tabular nowrap">' +
          '<span style="' + (gate.tenureOk ? "" : "color:var(--danger-fg);font-weight:700;") + '">' +
          String(ten.industry).replace(".", ",") + " г.</span>" +
          '<div style="font-size:0.75rem;color:var(--fg-muted);">норма ≥ ' + a.norm_industry_years + " л.</div>" +
        "</td>" +
        '<td class="tabular text-center nowrap"><span class="badge ' + (sectionsDone === 3 ? "badge-ok" : "badge-warn") + '">' + sectionsDone + " / 3</span></td>" +
        '<td><span class="badge ' + st.cls + '">' + st.label + "</span></td>" +
        '<td class="text-right nowrap"><button type="button" class="link-btn" data-open-app="' + a.id + '">Открыть →</button></td>';
      tbody.appendChild(tr);
    });

    tbody.querySelectorAll("[data-open-app]").forEach((btn) => {
      btn.addEventListener("click", () => {
        navigateTo("app-detail", { appId: btn.getAttribute("data-open-app") });
      });
    });
  }

  // ==========================================================================
  // 2. СВОДНАЯ КАРТОЧКА ЗАЯВКИ
  // ==========================================================================
  function renderApplicationDetail() {
    const app = applications.find((x) => x.id === route.appId) || applications[0];
    if (!app) return;
    const ent = getEnterprise(app.enterprise_id);
    const sp = getSpecialist(app.specialist_id);
    const ten = calcAppTenure(app);
    const gate = calcAppGate(app);
    const rt = calcRatingScore(sp);
    const st = STATUS_META[app.status] || STATUS_META.DRAFT;

    document.getElementById("det-h1").textContent = "Заявка " + app.id + " — " + sp.full_name;
    document.getElementById("det-meta").textContent =
      "Рег. № " + app.reg_no + " · " +
      (app.flow === "AWARD" ? "Поток: Региональная награда" : "Поток: Конкурс «Лучший по профессии»") +
      " · Дата подачи: " + new Date(app.submission_date).toLocaleDateString("ru-RU");
    const stBadge = document.getElementById("det-status-badge");
    stBadge.className = "badge " + st.cls;
    stBadge.textContent = st.label;

    // Секция 1: Предприятие и специалист
    document.getElementById("det-ent-name").textContent = ent.full_name + " (ИНН " + ent.inn + ")";
    document.getElementById("det-ent-quota").innerHTML =
      ent.used_quota_current_year + " из " + ent.annual_award_quota + " в 2026 г. (штат " + ent.headcount_staff.toLocaleString("ru-RU") + " чел.) " +
      (gate.quotaOk ? '<span class="badge badge-ok">В пределах лимита</span>' : '<span class="badge badge-err">Квота исчерпана</span>');
    document.getElementById("det-sp-prof").textContent = sp.profession + " · " + sp.grade;
    document.getElementById("det-sp-rating").textContent =
      "Индекс " + String(rt.total).replace(".", ",") + " / 100 · Наставничество: " + sp.apprentices_count + " уч.";
    document.getElementById("det-sp-interval").innerHTML =
      (sp.last_award_year ? "Предыдущая награда в " + sp.last_award_year + " г. " : "Ранее рег. наград не имел ") +
      (gate.intervalOk ? '<span class="badge badge-ok">Соблюдён</span>' : '<span class="badge badge-err">Менее 3 лет</span>');
    document.getElementById("det-ent-addr").textContent = ent.address + " · " + ent.okved;

    // Секция 2: Параметры представления
    const canEditMeta = can("create_app") || can("verify_mpin");
    document.getElementById("btn-edit-app-meta").hidden = !canEditMeta || editingAppMeta;
    document.getElementById("det-meta-view").hidden = editingAppMeta;
    document.getElementById("det-meta-edit").hidden = !editingAppMeta;

    if (!editingAppMeta) {
      document.getElementById("det-v-award").textContent = app.award_or_nomination;
      document.getElementById("det-v-pet").textContent = app.petition_number;
      document.getElementById("det-v-norm").textContent = "Не менее " + app.norm_industry_years + " лет отраслевого стажа";
      document.getElementById("det-v-merits").textContent = app.merits_text;
    } else {
      document.getElementById("inp-e-award").value = app.award_or_nomination;
      document.getElementById("inp-e-pet").value = app.petition_number;
      document.getElementById("inp-e-norm").value = String(app.norm_industry_years);
      document.getElementById("inp-e-merits").value = app.merits_text;
    }

    // Доступность ссылок перехода к табличным формам в п. 1.1 и 1.2
    document.getElementById("btn-open-form-tenure").hidden = !can("form_tenure") && !can("verify_mpin");
    document.getElementById("btn-open-form-jury").hidden = !can("form_jury") && !can("verify_mpin");

    // 1.1 Таблица трудового стажа (без техстека в итоговой строке)
    const tbTenure = document.getElementById("prev-tenure-tbody");
    tbTenure.innerHTML = "";
    app.tenure_rows.forEach((r, idx) => {
      const tr = document.createElement("tr");
      tr.innerHTML =
        '<td class="tabular">' + (idx + 1) + "</td>" +
        '<td class="tabular nowrap">' + r.period + "</td>" +
        "<td>" + r.org + "</td>" +
        "<td>" + r.position + "</td>" +
        "<td>" + r.kind + (r.check_stamp ? ' <span class="badge badge-warn">Проверить печать</span>' : "") + "</td>" +
        '<td class="tabular text-right"><strong>' + String(r.years).replace(".", ",") + "</strong></td>" +
        '<td class="tabular nowrap">' + r.page + "</td>";
      tbTenure.appendChild(tr);
    });
    const sumTr = document.createElement("tr");
    sumTr.innerHTML =
      '<td colspan="5" style="background:var(--bg-subtle);font-weight:600;">Итого стаж: общий ' +
      String(ten.total).replace(".", ",") + " г. · на предприятии " + String(ten.plant).replace(".", ",") + " г. · отраслевой:</td>" +
      '<td class="tabular text-right nowrap" style="background:' + (gate.tenureOk ? "var(--ok-bg);color:var(--ok-fg);" : "var(--danger-bg);color:var(--danger-fg);") + 'font-weight:700;">' +
      String(ten.industry).replace(".", ",") + " г.</td>" +
      '<td class="nowrap" style="background:var(--bg-subtle);font-size:0.75rem;">норма ≥ ' + app.norm_industry_years + " л.</td>";
    tbTenure.appendChild(sumTr);

    // 1.2 Оценки комиссии
    const tbJury = document.getElementById("prev-jury-tbody");
    const juryEmpty = document.getElementById("prev-jury-empty");
    tbJury.innerHTML = "";
    if (!app.jury_rows.length) {
      juryEmpty.hidden = false;
      document.getElementById("prev-jury-wrap").hidden = true;
    } else {
      juryEmpty.hidden = true;
      document.getElementById("prev-jury-wrap").hidden = false;
      app.jury_rows.forEach((jr, idx) => {
        const tr = document.createElement("tr");
        tr.innerHTML =
          '<td class="tabular">' + (idx + 1) + "</td>" +
          "<td>" + jr.stage + "</td>" +
          "<td>" + jr.expert + "</td>" +
          '<td class="tabular text-right">' + Math.round(jr.weight * 100) + "%</td>" +
          '<td class="tabular text-right"><strong>' + jr.actual_pts + "</strong> / " + jr.max_pts + "</td>";
        tbJury.appendChild(tr);
      });
    }

    // 1.3 Кликабельные документы + просмотр по клику
    const filesUl = document.getElementById("det-files-list");
    filesUl.innerHTML = "";
    app.files.forEach((f) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "doc-row-link";
      btn.setAttribute("data-open-doc", f.id);
      btn.innerHTML =
        '<div><div class="doc-row-title">' + f.name + '</div><div style="font-size:0.75rem;color:var(--fg-muted);margin-top:2px;">' + f.kind + " · " + f.status + "</div></div>" +
        '<span style="font-size:0.8125rem;font-weight:600;color:var(--brand-600);white-space:nowrap;">Открыть →</span>';
      btn.addEventListener("click", () => openDocModal(f, btn));
      filesUl.appendChild(btn);
    });

    // Секция 4: Краткое заключение по кандидату
    const briefEl = document.getElementById("txt-ai-brief");
    briefEl.value = buildCandidateBrief(app);
    briefEl.readOnly = !can("verify_mpin");
    briefEl.style.height = "auto";
    briefEl.style.height = Math.max(132, briefEl.scrollHeight + 6) + "px";

    // Секция 5: Лаконичный блок решения и выгрузки
    const checkBadge = document.getElementById("det-export-check");
    if (gate.allOk) {
      checkBadge.className = "badge badge-ok";
      checkBadge.textContent = "Требования соблюдены";
    } else {
      checkBadge.className = "badge badge-err";
      checkBadge.style.whiteSpace = "normal";
      const reasons = [];
      if (!gate.quotaOk) reasons.push("превышена квота предприятия");
      if (!gate.tenureOk) reasons.push("стаж " + String(ten.industry).replace(".", ",") + " из " + app.norm_industry_years + " лет");
      if (!gate.intervalOk) reasons.push("интервал менее 3 лет");
      checkBadge.textContent = "Ограничение: " + reasons.join(", ");
    }

    document.getElementById("btn-send-to-mpin").hidden = !(app.status === "DRAFT" || app.status === "NEED_FIX");
    document.getElementById("btn-send-to-mpin").disabled = !gate.allOk;

    const canExport = can("export_sed") || can("verify_mpin");
    document.getElementById("btn-return-rework").hidden = !can("verify_mpin");
    document.getElementById("btn-export-sed").hidden = !canExport;
    document.getElementById("btn-export-sed").disabled = !gate.allOk;
    document.getElementById("btn-sign-act").hidden = !(canExport && app.status === "SENT_SED");
  }

  // Просмотр документа по клику из п. 1.3
  function openDocModal(fileObj, opener) {
    lastFocused = opener || document.activeElement;
    activeDocPreview = fileObj;
    document.getElementById("doc-mdl-title").textContent = fileObj.name;
    document.getElementById("doc-mdl-kind").textContent = fileObj.kind + " · " + fileObj.status;
    document.getElementById("doc-mdl-body").textContent =
      fileObj.preview || ("Прикреплённый документ: " + fileObj.name + "\nТип: " + fileObj.kind + "\nСтатус: " + fileObj.status);
    document.getElementById("modal-doc").hidden = false;
    document.querySelector("[data-close-doc]").focus();
  }

  function closeDocModal() {
    document.getElementById("modal-doc").hidden = true;
    activeDocPreview = null;
    if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
  }

  // ==========================================================================
  // 3. ВЛОЖЕННЫЕ ТАБЛИЧНЫЕ ФОРМЫ
  // ==========================================================================
  function renderSubFormPage() {
    const app = applications.find((x) => x.id === route.appId) || applications[0];
    if (!app) return;
    const sp = getSpecialist(app.specialist_id);
    const ent = getEnterprise(app.enterprise_id);
    const isTenure = route.formKind === "tenure";

    document.getElementById("subform-back").textContent = "← К карточке заявки " + app.id;
    document.getElementById("subform-h1").textContent = isTenure
      ? "Трудовой стаж кандидата"
      : "Оценочный лист конкурсной комиссии";
    document.getElementById("subform-sub").textContent =
      app.id + " · " + sp.full_name + " · " + ent.full_name + " · Норматив стажа: не менее " + app.norm_industry_years + " лет";

    document.getElementById("subform-tenure-box").hidden = !isTenure;
    document.getElementById("subform-jury-box").hidden = isTenure;

    if (isTenure) {
      const tbody = document.getElementById("form-tenure-tbody");
      tbody.innerHTML = "";
      app.tenure_rows.forEach((r, i) => {
        const tr = document.createElement("tr");
        tr.innerHTML =
          '<td class="tabular text-center">' + (i + 1) + "</td>" +
          '<td><input type="text" class="input tabular" data-t-idx="' + i + '" data-t-f="period" value="' + r.period + '"></td>' +
          '<td><input type="text" class="input" data-t-idx="' + i + '" data-t-f="org" value="' + r.org.replace(/"/g, "&quot;") + '"></td>' +
          '<td><input type="text" class="input" data-t-idx="' + i + '" data-t-f="position" value="' + r.position.replace(/"/g, "&quot;") + '"></td>' +
          '<td><select class="select" data-t-idx="' + i + '" data-t-f="kind">' +
            '<option value="Отраслевой"' + (r.kind === "Отраслевой" ? " selected" : "") + '>Отраслевой</option>' +
            '<option value="Текущий завод (отраслевой)"' + (r.kind === "Текущий завод (отраслевой)" ? " selected" : "") + '>Текущий завод (отраслевой)</option>' +
            '<option value="Непрофильный"' + (r.kind === "Непрофильный" ? " selected" : "") + '>Непрофильный</option>' +
          "</select></td>" +
          '<td><input type="number" step="0.1" min="0" max="60" class="input tabular text-right' + (r.check_stamp ? " is-invalid" : "") + '" data-t-idx="' + i + '" data-t-f="years" value="' + r.years + '"></td>' +
          '<td><input type="text" class="input is-lookup tabular" data-t-idx="' + i + '" data-t-f="page" value="' + r.page + '"></td>' +
          '<td class="text-center"><button type="button" class="link-btn danger" data-del-tenure="' + i + '" title="Удалить строку">✕</button></td>';
        tbody.appendChild(tr);
      });

      tbody.querySelectorAll("[data-t-idx]").forEach((el) => {
        el.addEventListener("input", () => {
          const idx = Number(el.getAttribute("data-t-idx"));
          const f = el.getAttribute("data-t-f");
          app.tenure_rows[idx][f] = f === "years" ? Number(el.value) || 0 : el.value;
          if (f === "years") app.tenure_rows[idx].check_stamp = false;
          updateTenureLiveSummary(app);
        });
      });

      tbody.querySelectorAll("[data-del-tenure]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.getAttribute("data-del-tenure"));
          app.tenure_rows.splice(idx, 1);
          renderSubFormPage();
        });
      });

      updateTenureLiveSummary(app);
    } else {
      const tbody = document.getElementById("form-jury-tbody");
      tbody.innerHTML = "";
      app.jury_rows.forEach((r, i) => {
        const isLow = r.actual_pts < 60;
        const tr = document.createElement("tr");
        tr.innerHTML =
          '<td class="tabular text-center">' + (i + 1) + "</td>" +
          '<td><input type="text" class="input" data-j-idx="' + i + '" data-j-f="stage" value="' + r.stage.replace(/"/g, "&quot;") + '"></td>' +
          '<td><input type="text" class="input" data-j-idx="' + i + '" data-j-f="expert" value="' + r.expert.replace(/"/g, "&quot;") + '"></td>' +
          '<td><input type="number" class="input is-lookup tabular text-right" readonly value="' + r.max_pts + '"></td>' +
          '<td><input type="number" step="0.05" min="0" max="1" class="input tabular text-right" data-j-idx="' + i + '" data-j-f="weight" value="' + r.weight + '"></td>' +
          '<td><input type="number" min="0" max="100" class="input tabular text-right' + (isLow ? " is-invalid" : "") + '" data-j-idx="' + i + '" data-j-f="actual_pts" value="' + r.actual_pts + '"></td>' +
          '<td class="text-center"><button type="button" class="link-btn danger" data-del-jury="' + i + '" title="Удалить этап">✕</button></td>';
        tbody.appendChild(tr);
      });

      tbody.querySelectorAll("[data-j-idx]").forEach((el) => {
        el.addEventListener("input", () => {
          const idx = Number(el.getAttribute("data-j-idx"));
          const f = el.getAttribute("data-j-f");
          app.jury_rows[idx][f] = f === "actual_pts" || f === "weight" ? Number(el.value) || 0 : el.value;
          updateJuryLiveSummary(app);
        });
      });

      tbody.querySelectorAll("[data-del-jury]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.getAttribute("data-del-jury"));
          app.jury_rows.splice(idx, 1);
          renderSubFormPage();
        });
      });

      updateJuryLiveSummary(app);
    }
  }

  function updateTenureLiveSummary(app) {
    const ten = calcAppTenure(app);
    const sp = getSpecialist(app.specialist_id);
    sp.industry_years = ten.industry;
    sp.plant_years = ten.plant;
    const ok = ten.industry >= app.norm_industry_years;
    document.getElementById("tenure-live-total").innerHTML =
      "Итого стаж: общий <strong>" + String(ten.total).replace(".", ",") +
      " г.</strong> · отраслевой <strong style='color:" + (ok ? "var(--ok-fg)" : "var(--danger-fg)") + "'>" +
      String(ten.industry).replace(".", ",") + " г.</strong> (норма ≥ " + app.norm_industry_years + " л.)";
  }

  function updateJuryLiveSummary(app) {
    const weighted = app.jury_rows.reduce((s, r) => s + (Number(r.actual_pts) || 0) * (Number(r.weight) || 0), 0);
    const sp = getSpecialist(app.specialist_id);
    if (app.jury_rows[0]) sp.theory_pts = app.jury_rows[0].actual_pts;
    if (app.jury_rows[1]) sp.practice_pts = app.jury_rows[1].actual_pts;
    if (app.jury_rows[2]) sp.portfolio_pts = app.jury_rows[2].actual_pts;
    document.getElementById("jury-live-total").innerHTML =
      "Итоговый конкурсный балл: <strong>" + weighted.toFixed(1).replace(".", ",") + " из 100</strong>";
  }

  // ==========================================================================
  // 4. СКВОЗНОЙ РЕЙТИНГ СПЕЦИАЛИСТОВ ПО КАЖДОЙ ПРОФЕССИИ
  // ==========================================================================
  function renderRatingsPage() {
    const profFilter = document.getElementById("flt-rating-prof").value;
    const rows = specialists
      .filter((s) => !profFilter || s.profession === profFilter)
      .map((s) => ({ sp: s, ent: getEnterprise(s.enterprise_id), sc: calcRatingScore(s) }))
      .sort((a, b) => b.sc.total - a.sc.total);

    document.getElementById("rating-count-lbl").textContent = "(" + rows.length + ")";
    const tbody = document.getElementById("ratings-tbody");
    tbody.innerHTML = "";

    rows.forEach((item, idx) => {
      const { sp, ent, sc } = item;
      const quotaRem = ent.annual_award_quota - ent.used_quota_current_year;
      const intervalOk = !sp.last_award_year || (2026 - sp.last_award_year) >= 3;
      const eligibleAward = sp.industry_years >= 15 && quotaRem > 0 && intervalOk;

      const tr = document.createElement("tr");
      tr.innerHTML =
        '<td class="tabular text-center"><strong>' + (idx + 1) + "</strong></td>" +
        "<td><strong>" + sp.full_name + '</strong><div style="font-size:0.75rem;color:var(--fg-muted);">' + sp.grade + (sp.is_mentor ? " · Наставник" : "") + "</div></td>" +
        "<td>" + ent.full_name + '<div class="tabular" style="font-size:0.75rem;color:var(--fg-muted);">Квота: ' + ent.used_quota_current_year + "/" + ent.annual_award_quota + "</div></td>" +
        "<td>" + sp.profession + "</td>" +
        '<td class="tabular text-right">' + String(sc.contestIdx).replace(".", ",") + ' <span style="font-size:0.75rem;color:var(--fg-muted);">(' + sp.theory_pts + "/" + sp.practice_pts + ")</span></td>" +
        '<td class="tabular text-right nowrap">' + String(sp.industry_years).replace(".", ",") + " г.</td>" +
        '<td class="tabular text-right">' + sp.apprentices_count + "</td>" +
        '<td class="tabular text-right"><strong>' + String(sc.total).replace(".", ",") + "</strong></td>" +
        "<td>" + (eligibleAward
          ? '<span class="badge badge-ok">Рекомендован</span><div style="font-size:0.75rem;color:var(--fg-secondary);margin-top:3px;">' + sp.recommend_award + "</div>"
          : '<span class="badge badge-neutral">Резерв (' + (quotaRem <= 0 ? "квота 0" : "стаж < 15 л.") + ")</span>") +
        "</td>" +
        '<td class="text-right nowrap">' +
          (eligibleAward && can("create_app")
            ? '<button type="button" class="link-btn" data-nom-sp="' + sp.id + '">На награду →</button>'
            : "—") +
        "</td>";
      tbody.appendChild(tr);
    });

    tbody.querySelectorAll("[data-nom-sp]").forEach((btn) => {
      btn.addEventListener("click", () => createAwardFromRating(Number(btn.getAttribute("data-nom-sp"))));
    });
  }

  function createAwardFromRating(spId) {
    const sp = getSpecialist(spId);
    const ent = getEnterprise(sp.enterprise_id);
    const sc = calcRatingScore(sp);
    const newId = "REQ-2026-0" + (419 + applications.length);
    const newApp = {
      id: newId,
      reg_no: "РТ-12/26",
      flow: "AWARD",
      enterprise_id: ent.id,
      specialist_id: sp.id,
      award_or_nomination: sp.recommend_award,
      norm_industry_years: 15,
      submission_date: "2026-12-11",
      petition_number: "Представление по итогам отраслевого рейтинга",
      merits_text: "Лидер рейтинга по профессии «" + sp.profession + "» (индекс " + String(sc.total).replace(".", ",") + "/100, подготовлено учеников: " + sp.apprentices_count + ").",
      status: "READY_MPIN",
      sed_package_id: "",
      tenure_rows: [
        { seq: 1, period: "По подтверждённым сведениям", org: ent.full_name, position: sp.profession + " (" + sp.grade + ")", kind: "Текущий завод (отраслевой)", years: sp.industry_years, page: "Трудовая / СТД", check_stamp: false },
      ],
      jury_rows: [
        { seq: 1, stage: "Теоретический этап конкурса", expert: "Комиссия МПИН", max_pts: 100, actual_pts: sp.theory_pts, weight: 0.3 },
        { seq: 2, stage: "Практический этап конкурса", expert: "Эксперты СУЗов", max_pts: 100, actual_pts: sp.practice_pts, weight: 0.5 },
        { seq: 3, stage: "Портфолио и наставничество", expert: "Отдел промышленности МПИН", max_pts: 100, actual_pts: sp.portfolio_pts, weight: 0.2 },
      ],
      files: [
        {
          id: "fn1",
          name: "Сведения_о_стаже_" + sp.id + ".pdf",
          kind: "Трудовой стаж специалиста",
          status: "Проверено",
          preview: "СВЕДЕНИЯ О ТРУДОВОМ СТАЖЕ\nСпециалист: " + sp.full_name + "\nПредприятие: " + ent.full_name + "\nОтраслевой стаж: " + String(sp.industry_years).replace(".", ",") + " г.",
        },
        {
          id: "fn2",
          name: "Согласие_ПДн_" + sp.id + ".pdf",
          kind: "Согласие на обработку ПДн",
          status: "Подписано",
          preview: "СОГЛАСИЕ НА ОБРАБОТКУ ПЕРСОНАЛЬНЫХ ДАННЫХ\n" + sp.full_name + " · Действующее согласие в профиле специалиста.",
        },
      ],
      ai_brief: "",
    };
    applications.unshift(newApp);
    toast("Создана карточка награды " + newId);
    navigateTo("app-detail", { appId: newId });
  }

  // ==========================================================================
  // 5. СПРАВОЧНИК ПРЕДПРИЯТИЙ И КВОТ
  // ==========================================================================
  function renderEnterprisesPage() {
    const tbody = document.getElementById("ent-tbody");
    document.getElementById("ent-count-lbl").textContent = "(" + enterprises.length + ")";
    tbody.innerHTML = "";

    enterprises.forEach((e) => {
      const rem = e.annual_award_quota - e.used_quota_current_year;
      const tr = document.createElement("tr");
      tr.innerHTML =
        '<td class="tabular">' + e.id + "</td>" +
        "<td><strong>" + e.full_name + '</strong><div style="font-size:0.75rem;color:var(--fg-muted);">' + e.address + "</div></td>" +
        '<td class="tabular">' + e.inn + "</td>" +
        "<td>" + e.okved + "</td>" +
        '<td class="tabular text-right">' + e.headcount_staff.toLocaleString("ru-RU") + "</td>" +
        '<td class="tabular text-center nowrap">' + e.used_quota_current_year + " / " + e.annual_award_quota + "</td>" +
        '<td class="text-center"><span class="badge ' + (rem > 0 ? "badge-ok" : "badge-err") + '">Доступно: ' + rem + "</span></td>" +
        "<td>" + e.contact_person + "</td>" +
        '<td class="text-right">' +
          (can("manage_refs") ? '<button type="button" class="link-btn" data-edit-ent="' + e.id + '">Изменить</button>' : "—") +
        "</td>";
      tbody.appendChild(tr);
    });

    tbody.querySelectorAll("[data-edit-ent]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ent = getEnterprise(btn.getAttribute("data-edit-ent"));
        editingEnterpriseId = ent.id;
        document.getElementById("ent-form-card").hidden = false;
        document.getElementById("ent-form-title").textContent = "Редактирование предприятия #" + ent.id;
        document.getElementById("inp-ent-name").value = ent.full_name;
        document.getElementById("inp-ent-orgform").value = ent.org_form;
        document.getElementById("inp-ent-inn").value = ent.inn;
        document.getElementById("inp-ent-okved").value = ent.okved;
        document.getElementById("inp-ent-staff").value = String(ent.headcount_staff);
        document.getElementById("inp-ent-quota").value = String(ent.annual_award_quota);
        document.getElementById("inp-ent-addr").value = ent.address;
        document.getElementById("inp-ent-contact").value = ent.contact_person;
      });
    });
  }

  // ==========================================================================
  // 6. МОНИТОРИНГ ПРОЦЕССА И КАДРОВАЯ АНАЛИТИКА
  // ==========================================================================
  function renderMonitoringPage() {
    document.getElementById("kpi-total-apps").textContent = String(425 + applications.length - 4);
  }

  // ==========================================================================
  // 7. РЕЕСТР АКТОВ И ЗАЯВКИ НА КАБИНЕТЫ (на внешке только ФИО и организация)
  // ==========================================================================
  function renderRegistryAndAccountsPage() {
    const q = document.getElementById("flt-act-search").value.trim().toLowerCase();
    const list = awardRegistry.filter(
      (r) =>
        !q ||
        r.fio.toLowerCase().includes(q) ||
        r.enterprise.toLowerCase().includes(q) ||
        r.award_type.toLowerCase().includes(q) ||
        r.legal_act_number.toLowerCase().includes(q)
    );
    const tbody = document.getElementById("acts-tbody");
    tbody.innerHTML = "";
    list.forEach((r) => {
      const tr = document.createElement("tr");
      tr.innerHTML =
        '<td class="tabular nowrap">' + r.id + "</td>" +
        "<td><strong>" + r.fio + "</strong></td>" +
        "<td>" + r.enterprise + "</td>" +
        "<td>" + r.profession + "</td>" +
        "<td>" + r.award_type + "</td>" +
        '<td class="tabular">' + r.legal_act_number + " от " + r.legal_act_date + "</td>" +
        '<td class="text-right nowrap"><button type="button" class="link-btn" data-dl-extract="' + r.id + '">Выписка ↓</button></td>';
      tbody.appendChild(tr);
    });

    tbody.querySelectorAll("[data-dl-extract]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const rec = awardRegistry.find((x) => x.id === btn.getAttribute("data-dl-extract"));
        if (!rec) return;
        const txt =
          "ВЫПИСКА ИЗ ПРАВОВОГО АКТА О НАГРАЖДЕНИИ\n" +
          "Министерство промышленности, инвестиций и науки Липецкой области\n" +
          "=================================================================\n" +
          "Реестровый номер: " + rec.id + "\n" +
          "Правовой акт:     " + rec.legal_act_number + " от " + rec.legal_act_date + "\n" +
          "Награждённый:     " + rec.fio + "\n" +
          "Предприятие:      " + rec.enterprise + "\n" +
          "Профессия:        " + rec.profession + "\n" +
          "Вид награды:      " + rec.award_type + "\n";
        downloadTextFile("Vypiska_" + rec.id + ".txt", txt);
        toast("Выписка по акту " + rec.id + " скачана");
      });
    });

    const accSec = document.getElementById("accounts-section");
    accSec.hidden = !can("approve_accounts");
    const accWrap = document.getElementById("accounts-list");
    accWrap.innerHTML = "";

    accountRegistrations.forEach((r) => {
      const isOpen = openAccId === r.id;
      const stCls = r.status === "PENDING" ? "badge-warn" : r.status === "APPROVED" ? "badge-ok" : "badge-err";
      const stLbl = r.status === "PENDING" ? "Ожидает подтверждения" : r.status === "APPROVED" ? "Одобрена" : "Отклонена";
      const card = document.createElement("div");
      card.className = "card";
      card.innerHTML =
        '<button type="button" class="acc-header" data-acc-toggle="' + r.id + '" aria-expanded="' + isOpen + '">' +
          "<div><strong>" + r.full_name + '</strong> <span style="color:var(--fg-muted);">· ' + r.org + "</span></div>" +
          '<div style="display:flex;align-items:center;gap:8px;"><span class="badge ' + stCls + '">' + stLbl + '</span><span style="font-size:0.75rem;color:var(--fg-muted);">' + (isOpen ? "▲" : "▼") + "</span></div>" +
        "</button>" +
        (isOpen
          ? '<div class="acc-body">' +
              '<dl class="dl-grid">' +
                "<div><dt>Организация</dt><dd>" + r.org + "</dd></div>" +
                "<div><dt>Должность</dt><dd>" + r.position + "</dd></div>" +
                "<div><dt>Логин и роль</dt><dd>" + r.login + " · " + (ROLE_LABELS[r.requested_role] || r.requested_role) + "</dd></div>" +
                "<div><dt>Контакты</dt><dd>" + r.phone + " · " + r.email + "</dd></div>" +
              "</dl>" +
              (r.status === "PENDING"
                ? '<div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap;">' +
                    '<button type="button" class="btn btn-primary" data-acc-approve="' + r.id + '">Одобрить и создать учётку</button>' +
                    '<button type="button" class="btn btn-secondary" data-acc-reject="' + r.id + '">Отклонить</button>' +
                  "</div>"
                : "") +
            "</div>"
          : "");
      accWrap.appendChild(card);
    });

    accWrap.querySelectorAll("[data-acc-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = Number(btn.getAttribute("data-acc-toggle"));
        openAccId = openAccId === id ? null : id;
        renderRegistryAndAccountsPage();
      });
    });

    accWrap.querySelectorAll("[data-acc-approve]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = accountRegistrations.find((x) => x.id === Number(btn.getAttribute("data-acc-approve")));
        if (!r) return;
        r.status = "APPROVED";
        users.push({
          id: users.length + 1,
          login: r.login,
          pass: "123456",
          full_name: r.full_name,
          role: r.requested_role,
          plant_id: 1,
          permissions: {
            create_app: r.requested_role === "HR_PLANT",
            verify_mpin: false,
            form_tenure: r.requested_role === "HR_PLANT",
            form_jury: r.requested_role === "JURY",
            manage_refs: false,
            export_sed: false,
            approve_accounts: false,
            manage_rights: false,
          },
        });
        toast("Учётная запись «" + r.login + "» одобрена");
        syncShell();
      });
    });

    accWrap.querySelectorAll("[data-acc-reject]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const r = accountRegistrations.find((x) => x.id === Number(btn.getAttribute("data-acc-reject")));
        if (r) r.status = "REJECTED";
        toast("Заявка отклонена");
        syncShell();
      });
    });
  }

  // ==========================================================================
  // 8. ПРАВА ПОЛЬЗОВАТЕЛЕЙ
  // ==========================================================================
  function renderRightsPage() {
    const permKeys = Object.keys(PERM_LABELS);
    const thead = document.getElementById("rights-thead-tr");
    thead.innerHTML =
      "<th>Пользователь</th><th>Роль</th>" +
      permKeys.map((k) => '<th class="text-center" style="font-size:0.75rem;font-weight:500;">' + PERM_LABELS[k] + "</th>").join("");

    const tbody = document.getElementById("rights-tbody");
    tbody.innerHTML = "";
    users.forEach((u) => {
      const tr = document.createElement("tr");
      tr.innerHTML =
        "<td><strong>" + u.full_name + '</strong><div style="font-size:0.75rem;color:var(--fg-muted);">' + u.login + "</div></td>" +
        "<td>" + (ROLE_LABELS[u.role] || u.role) + "</td>" +
        permKeys
          .map(
            (k) =>
              '<td class="text-center"><input type="checkbox" style="width:17px;height:17px;accent-color:var(--brand-600);cursor:pointer;" data-u-id="' +
              u.id +
              '" data-p-key="' +
              k +
              '"' +
              (u.permissions[k] ? " checked" : "") +
              ' aria-label="' +
              PERM_LABELS[k] +
              " для " +
              u.full_name +
              '"></td>'
          )
          .join("");
      tbody.appendChild(tr);
    });

    tbody.querySelectorAll("[data-u-id]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const u = users.find((x) => x.id === Number(cb.getAttribute("data-u-id")));
        const key = cb.getAttribute("data-p-key");
        if (u) {
          u.permissions[key] = cb.checked;
          toast("Обновлено право «" + PERM_LABELS[key] + "» для " + u.login);
        }
      });
    });
  }

  // ==========================================================================
  // МОДАЛЬНОЕ ОКНО: НОВАЯ ЗАЯВКА (чистое, без технических подписей)
  // ==========================================================================
  function openCreateModal(opener) {
    lastFocused = opener || document.activeElement;
    const selEnt = document.getElementById("mdl-ent");
    selEnt.innerHTML = enterprises
      .filter((e) => currentUser.role !== "HR_PLANT" || !currentUser.plant_id || e.id === currentUser.plant_id)
      .map((e) => '<option value="' + e.id + '">' + e.full_name + "</option>")
      .join("");
    populateModalSpecialists();
    document.getElementById("modal-create").hidden = false;
    document.getElementById("mdl-flow").focus();
  }

  function populateModalSpecialists() {
    const entId = Number(document.getElementById("mdl-ent").value);
    const list = specialists.filter((s) => s.enterprise_id === entId);
    const selSp = document.getElementById("mdl-sp");
    selSp.innerHTML = (list.length ? list : specialists)
      .map((s) => '<option value="' + s.id + '">' + s.full_name + " — " + s.profession + "</option>")
      .join("");
  }

  function closeCreateModal() {
    document.getElementById("modal-create").hidden = true;
    if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
  }

  // ==========================================================================
  // ИНИЦИАЛИЗАЦИЯ ВСЕХ ОБРАБОТЧИКОВ
  // ==========================================================================
  document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("brand-home").addEventListener("click", () => navigateTo("applications"));
    document.querySelectorAll("[data-nav]").forEach((btn) => {
      btn.addEventListener("click", () => navigateTo(btn.getAttribute("data-nav")));
    });

    document.getElementById("btn-logout").addEventListener("click", () => {
      currentUser = null;
      document.getElementById("inp-login").value = "";
      document.getElementById("inp-pass").value = "";
      navigateTo("login");
      document.getElementById("inp-login").focus();
    });

    document.querySelectorAll("[data-demo-login]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lg = btn.getAttribute("data-demo-login");
        const found = users.find((u) => u.login === lg);
        if (found) {
          currentUser = found;
          toast("Выполнен вход: " + found.full_name);
          navigateTo("applications");
        }
      });
    });

    document.getElementById("login-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const lg = document.getElementById("inp-login").value.trim();
      const pw = document.getElementById("inp-pass").value;
      const found = users.find((u) => u.login === lg && u.pass === pw);
      const errEl = document.getElementById("login-err");
      if (!found) {
        errEl.hidden = false;
        errEl.textContent = "Неверный логин или пароль. Выберите одну из тестовых учётных записей ниже.";
        return;
      }
      errEl.hidden = true;
      currentUser = found;
      navigateTo("applications");
    });

    document.getElementById("go-register").addEventListener("click", () => navigateTo("register"));
    document.getElementById("back-to-login").addEventListener("click", () => navigateTo("login"));

    document.getElementById("register-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const fio = [
        document.getElementById("reg-last").value.trim(),
        document.getElementById("reg-first").value.trim(),
        document.getElementById("reg-patr").value.trim(),
      ].filter(Boolean).join(" ");
      const login = document.getElementById("reg-login").value.trim();
      accountRegistrations.unshift({
        id: 32 + accountRegistrations.length,
        full_name: fio || login,
        login: login,
        org: document.getElementById("reg-org").value.trim(),
        position: document.getElementById("reg-pos").value.trim(),
        requested_role: document.getElementById("reg-role").value,
        phone: document.getElementById("reg-phone").value.trim() || "—",
        email: document.getElementById("reg-email").value.trim() || "—",
        status: "PENDING",
      });
      toast("Заявка на регистрацию отправлена в МПИН");
      navigateTo("login");
    });

    // Фильтры реестра заявок
    ["flt-app-search", "flt-app-flow", "flt-app-status"].forEach((id) => {
      document.getElementById(id).addEventListener("input", renderApplicationsList);
      document.getElementById(id).addEventListener("change", renderApplicationsList);
    });
    document.getElementById("btn-reset-app-flt").addEventListener("click", () => {
      document.getElementById("flt-app-search").value = "";
      document.getElementById("flt-app-flow").value = "";
      document.getElementById("flt-app-status").value = "";
      renderApplicationsList();
    });

    // Модалка Просмотр документа из п. 1.3
    document.querySelectorAll("[data-close-doc]").forEach((b) => b.addEventListener("click", closeDocModal));
    document.getElementById("modal-doc").addEventListener("click", (e) => {
      if (e.target.id === "modal-doc") closeDocModal();
    });
    document.getElementById("btn-dl-doc-modal").addEventListener("click", () => {
      if (!activeDocPreview) return;
      const base = activeDocPreview.name.replace(/\.[^.]+$/, "");
      downloadTextFile(base + ".txt", document.getElementById("doc-mdl-body").textContent);
      toast("Копия документа «" + activeDocPreview.name + "» скачана");
    });

    // Кнопка «+» в п. 1.3 Приложенные документы
    document.getElementById("inp-attach-doc").addEventListener("change", (e) => {
      const files = Array.from(e.target.files || []);
      const app = applications.find((x) => x.id === route.appId);
      if (!app || !files.length) return;
      files.forEach((f) => {
        app.files.push({
          id: "u" + Date.now() + Math.random().toString(16).slice(2, 6),
          name: f.name,
          kind: "Прикреплённый документ",
          status: "Загружен",
          preview: "ПРИКРЕПЛЁННЫЙ ДОКУМЕНТ\nИмя файла: " + f.name + "\nРазмер: " + Math.max(1, Math.round(f.size / 1024)) + " КБ\nЗагружен пользователем: " + currentUser.full_name,
        });
      });
      e.target.value = "";
      toast("Добавлено документов: " + files.length);
      renderApplicationDetail();
    });

    // Сводная карточка заявки
    document.getElementById("det-back-btn").addEventListener("click", () => navigateTo("applications"));
    document.getElementById("btn-edit-app-meta").addEventListener("click", () => {
      editingAppMeta = true;
      renderApplicationDetail();
    });
    document.getElementById("btn-cancel-app-meta").addEventListener("click", () => {
      editingAppMeta = false;
      renderApplicationDetail();
    });
    document.getElementById("btn-save-app-meta").addEventListener("click", () => {
      const app = applications.find((x) => x.id === route.appId);
      if (!app) return;
      app.award_or_nomination = document.getElementById("inp-e-award").value.trim();
      app.petition_number = document.getElementById("inp-e-pet").value.trim();
      app.norm_industry_years = Number(document.getElementById("inp-e-norm").value) || 15;
      app.merits_text = document.getElementById("inp-e-merits").value.trim();
      app.ai_brief = "";
      editingAppMeta = false;
      toast("Параметры сохранены");
      renderApplicationDetail();
    });

    // Переход в табличные формы из п. 1.1 и 1.2
    document.getElementById("btn-open-form-tenure").addEventListener("click", () => {
      navigateTo("app-form", { appId: route.appId, formKind: "tenure" });
    });
    document.getElementById("btn-open-form-jury").addEventListener("click", () => {
      navigateTo("app-form", { appId: route.appId, formKind: "jury" });
    });

    // Заключение по кандидату
    document.getElementById("btn-regen-brief").addEventListener("click", () => {
      const app = applications.find((x) => x.id === route.appId);
      if (!app) return;
      app.ai_brief = "";
      const briefEl = document.getElementById("txt-ai-brief");
      briefEl.value = buildCandidateBrief(app);
      briefEl.style.height = "auto";
      briefEl.style.height = Math.max(132, briefEl.scrollHeight + 6) + "px";
      toast("Заключение обновлено");
    });
    document.getElementById("btn-save-brief").addEventListener("click", () => {
      const app = applications.find((x) => x.id === route.appId);
      if (!app) return;
      app.ai_brief = document.getElementById("txt-ai-brief").value;
      toast("Заключение сохранено");
    });

    // Решение и выгрузка в СЭД «ДЕЛО»
    document.getElementById("btn-send-to-mpin").addEventListener("click", () => {
      const app = applications.find((x) => x.id === route.appId);
      if (!app) return;
      app.status = "READY_MPIN";
      toast("Заявка отправлена в МПИН");
      renderApplicationDetail();
    });
    document.getElementById("btn-return-rework").addEventListener("click", () => {
      const app = applications.find((x) => x.id === route.appId);
      if (!app) return;
      app.status = "NEED_FIX";
      toast("Заявка возвращена на доработку");
      renderApplicationDetail();
    });
    document.getElementById("btn-export-sed").addEventListener("click", () => {
      const app = applications.find((x) => x.id === route.appId);
      if (!app) return;
      const ent = getEnterprise(app.enterprise_id);
      const sp = getSpecialist(app.specialist_id);
      app.status = app.flow === "AWARD" ? "SENT_SED" : "CONTEST_DONE";
      app.sed_package_id = "SED-LO-" + Date.now().toString().slice(-5);
      const pkgText =
        "ПАКЕТ ДЛЯ СЭД «ДЕЛО» (" + app.sed_package_id + ")\n" +
        "===================================================================\n" +
        "Заявка:         " + app.id + " (" + app.reg_no + ")\n" +
        "Предприятие:    " + ent.full_name + " (ИНН " + ent.inn + ")\n" +
        "Кандидат:       " + sp.full_name + " (" + sp.profession + ", " + sp.grade + ")\n" +
        "Награда/Конкурс:" + app.award_or_nomination + "\n\n" +
        "ЗАКЛЮЧЕНИЕ:\n" + buildCandidateBrief(app) + "\n";
      downloadTextFile("Paket_SED_DELO_" + app.id + ".txt", pkgText);
      toast("Пакет выгружен для СЭД «ДЕЛО»");
      renderApplicationDetail();
    });
    document.getElementById("btn-sign-act").addEventListener("click", () => {
      const app = applications.find((x) => x.id === route.appId);
      if (!app) return;
      const ent = getEnterprise(app.enterprise_id);
      const sp = getSpecialist(app.specialist_id);
      app.status = "AWARD_DONE";
      awardRegistry.unshift({
        id: "ACT-2026-" + (90 + awardRegistry.length),
        fio: sp.full_name,
        enterprise: ent.full_name,
        profession: sp.profession,
        award_type: app.award_or_nomination,
        legal_act_number: "Распоряжение Губернатора ЛО № " + (450 + awardRegistry.length) + "-р",
        legal_act_date: "11.12.2026",
      });
      toast("Акт внесён в реестр награждённых");
      renderApplicationDetail();
    });

    // Подформы
    document.getElementById("subform-back").addEventListener("click", () => {
      navigateTo("app-detail", { appId: route.appId });
    });
    document.getElementById("btn-add-tenure-row").addEventListener("click", () => {
      const app = applications.find((x) => x.id === route.appId);
      if (!app) return;
      app.tenure_rows.push({
        seq: app.tenure_rows.length + 1,
        period: "01.2025 – 12.2026",
        org: getEnterprise(app.enterprise_id).full_name,
        position: "Специалист участка",
        kind: "Текущий завод (отраслевой)",
        years: 2.0,
        page: "ТК, доп.",
        check_stamp: false,
      });
      renderSubFormPage();
    });
    document.getElementById("btn-add-jury-row").addEventListener("click", () => {
      const app = applications.find((x) => x.id === route.appId);
      if (!app) return;
      app.jury_rows.push({
        seq: app.jury_rows.length + 1,
        stage: "Дополнительное практическое испытание",
        expert: currentUser.full_name,
        max_pts: 100,
        actual_pts: 92,
        weight: 0.1,
      });
      renderSubFormPage();
    });
    document.querySelectorAll("[data-save-subform]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const app = applications.find((x) => x.id === route.appId);
        if (app) {
          app.ai_brief = "";
          const gate = calcAppGate(app);
          if (app.status === "NEED_FIX" && gate.allOk) app.status = "READY_MPIN";
        }
        const now = new Date().toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
        document.querySelectorAll(".saved-ts").forEach((el) => {
          el.textContent = "Сохранено в " + now;
        });
        toast("Изменения сохранены");
      });
    });

    document.getElementById("flt-rating-prof").addEventListener("change", renderRatingsPage);

    // Справочник предприятий
    document.getElementById("btn-dl-ent-tpl").addEventListener("click", () => {
      downloadTextFile(
        "shablon_predpriyatiya_mpin.csv",
        "ОПФ;Наименование;ИНН;ОКВЭД;Численность_штата;Годовая_квота_наград;Адрес;Контактное_лицо\nПАО;ПАО «НЛМК»;4823006703;24.10 Металлургия;26400;12;г. Липецк;Смирнова О.В.\n"
      );
      toast("Шаблон CSV скачан");
    });
    document.getElementById("inp-import-ent").addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      e.target.value = "";
      const msg = document.getElementById("ent-import-msg");
      msg.hidden = false;
      msg.textContent = "Импорт файла «" + f.name + "» выполнен.";
      toast("Справочник обновлён");
    });
    document.getElementById("btn-show-add-ent").addEventListener("click", () => {
      editingEnterpriseId = null;
      document.getElementById("ent-form-card").hidden = false;
      document.getElementById("ent-form-title").textContent = "Новое предприятие";
      document.getElementById("ent-form").reset();
    });
    document.getElementById("btn-cancel-ent").addEventListener("click", () => {
      document.getElementById("ent-form-card").hidden = true;
    });
    document.getElementById("ent-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const staff = Number(document.getElementById("inp-ent-staff").value) || 500;
      const quota = Number(document.getElementById("inp-ent-quota").value) || Math.max(1, Math.round(staff / 1000) + 1);
      const payload = {
        org_form: document.getElementById("inp-ent-orgform").value,
        full_name: document.getElementById("inp-ent-name").value.trim(),
        inn: document.getElementById("inp-ent-inn").value.trim() || "4820000000",
        ogrn: "1024800000000",
        okved: document.getElementById("inp-ent-okved").value.trim() || "25.11 Металлоконструкции",
        headcount_staff: staff,
        annual_award_quota: quota,
        address: document.getElementById("inp-ent-addr").value.trim() || "Липецкая область",
        contact_person: document.getElementById("inp-ent-contact").value.trim() || "Отдел кадров",
      };
      if (editingEnterpriseId) {
        const target = getEnterprise(editingEnterpriseId);
        Object.assign(target, payload);
        toast("Карточка предприятия обновлена");
      } else {
        enterprises.push(Object.assign({ id: enterprises.length + 1, used_quota_current_year: 0 }, payload));
        toast("Предприятие добавлено");
      }
      document.getElementById("ent-form-card").hidden = true;
      renderEnterprisesPage();
    });

    // Мониторинг: обновление аналитического среза
    document.getElementById("btn-run-ai4").addEventListener("click", () => {
      toast("Сводка кадровых трендов обновлена");
    });

    // Поиск в реестре актов
    document.getElementById("flt-act-search").addEventListener("input", renderRegistryAndAccountsPage);

    // Виджет обратной связи
    const fab = document.getElementById("complaint-fab");
    const pop = document.getElementById("complaint-popover");
    fab.addEventListener("click", () => {
      pop.hidden = !pop.hidden;
      document.getElementById("cmp-sent").hidden = true;
      document.getElementById("cmp-form").hidden = false;
      if (!pop.hidden) document.getElementById("cmp-text").focus();
    });
    document.getElementById("cmp-close").addEventListener("click", () => { pop.hidden = true; });
    document.getElementById("cmp-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const txt = document.getElementById("cmp-text").value.trim();
      if (txt.length < 5) {
        document.getElementById("cmp-err").textContent = "Опишите обращение подробнее (минимум 5 символов)";
        return;
      }
      document.getElementById("cmp-err").textContent = "";
      document.getElementById("cmp-text").value = "";
      document.getElementById("cmp-form").hidden = true;
      document.getElementById("cmp-sent").hidden = false;
      toast("Обращение отправлено");
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (!document.getElementById("modal-doc").hidden) closeDocModal();
        if (!pop.hidden) pop.hidden = true;
      }
    });

    if ((window.location.hash || "").replace(/^#/, "") === "login") {
      route = { page: "login", appId: null, formKind: null };
    }
    syncShell();
  });
})();
