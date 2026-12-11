/* ==========================================================================
   Мастерство 48 — Логика внешнего личного кабинета заявителя
   Контур предприятий, колледжей СПО, ИП и самозанятых специалистов
   Синхронизация поданных заявок с внутренним контуром МПИН через localStorage
   ========================================================================== */

(function () {
  "use strict";

  const LS_APPS_KEY = "masterstvo48_shared_apps_v1";
  const LS_REGS_KEY = "masterstvo48_shared_regs_v1";

  function loadSharedList(key) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : [];
    } catch (_) {
      return [];
    }
  }

  function saveSharedItem(key, item) {
    try {
      const arr = loadSharedList(key).filter((x) => x.id !== item.id);
      arr.unshift(item);
      window.localStorage.setItem(key, JSON.stringify(arr));
    } catch (_) {
      // Игнорируем ограничения приватного режима
    }
  }

  const applicantUsers = [
    {
      id: 1,
      login: "hr_nlmk",
      pass: "hr123",
      full_name: "Смирнова Ольга Викторовна",
      role_title: "ПАО «НЛМК» · Кадровая служба",
      kind: "PLANT",
      enterprise_id: 1,
    },
    {
      id: 2,
      login: "hr_lmz",
      pass: "lmz123",
      full_name: "Фролова Елена Михайловна",
      role_title: "ООО «Лебедянский машзавод» · Отдел кадров",
      kind: "PLANT",
      enterprise_id: 4,
    },
    {
      id: 3,
      login: "spo_lmk",
      pass: "spo123",
      full_name: "Григорьева Анна Сергеевна",
      role_title: "Липецкий металлургический колледж · СПО",
      kind: "SPO",
      enterprise_id: 5,
    },
    {
      id: 4,
      login: "master_ip",
      pass: "ip123",
      full_name: "Дорохов Максим Викторович",
      role_title: "ИП Дорохов М.В. · Участник конкурса",
      kind: "SELF",
      enterprise_id: 6,
    },
  ];

  let currentUser = null;

  const organizations = [
    {
      id: 1,
      full_name: "ПАО «НЛМК»",
      inn: "4823006703",
      ogrn: "1024800823123",
      okved: "24.10 Металлургия",
      headcount_staff: 26400,
      annual_award_quota: 12,
      used_quota_current_year: 8,
      address: "г. Липецк, пл. Металлургов, 2",
      contact_person: "Смирнова Ольга Викторовна · +7 (4742) 44-12-08",
    },
    {
      id: 2,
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
      full_name: "ООО «Лебедянский машиностроительный завод»",
      inn: "4811004890",
      ogrn: "1034800051120",
      okved: "28.12 Машиностроение",
      headcount_staff: 1280,
      annual_award_quota: 3,
      used_quota_current_year: 3,
      address: "г. Лебедянь, ул. Машиностроителей, 1",
      contact_person: "Фролова Елена Михайловна · +7 (47466) 5-21-40",
    },
    {
      id: 5,
      full_name: "ГОБПОУ «Липецкий металлургический колледж»",
      inn: "4823008915",
      ogrn: "1024840839110",
      okved: "85.21 Профессиональное образование",
      headcount_staff: 145,
      annual_award_quota: 0,
      used_quota_current_year: 0,
      address: "г. Липецк, ул. Фрунзе, 91",
      contact_person: "Григорьева Анна Сергеевна · учебно-производственный отдел",
    },
    {
      id: 6,
      full_name: "ИП Дорохов Максим Викторович",
      inn: "482609418210",
      ogrn: "321482700014820",
      okved: "25.62 Механическая обработка и сварка металлов",
      headcount_staff: 1,
      annual_award_quota: 0,
      used_quota_current_year: 0,
      address: "г. Липецк, Универсальный проезд, 14",
      contact_person: "Дорохов Максим Викторович · +7 (904) 682-19-44",
    },
  ];

  const specialists = [
    {
      id: 101,
      enterprise_id: 1,
      full_name: "Соколов Виктор Андреевич",
      birth_date: "1981-04-14",
      profession: "Операторы станков с ЧПУ",
      grade: "6 разряд",
      position: "Цех станочной обработки, оператор станков с ЧПУ",
      is_mentor: true,
      apprentices_count: 9,
      industry_years: 21.1,
      plant_years: 14.1,
      contest_pts: 96.3,
      rating_total: 92.8,
      last_award_year: 2021,
      recommend_award: "Почётная грамота Губернатора Липецкой области",
      tenure_rows: [
        { period: "09.2005 – 05.2008", org: "ОАО «Липецкий станкозавод»", position: "Оператор станков с ПУ 3 разряда", kind: "Отраслевой", years: 2.7 },
        { period: "06.2008 – 10.2012", org: "ООО «ПромМашДеталь»", position: "Оператор станков с ЧПУ 4 разряда", kind: "Отраслевой", years: 4.3 },
        { period: "11.2012 – 08.2018", org: "ПАО «НЛМК», РМЦ-4", position: "Оператор станков с ЧПУ 5 разряда", kind: "Текущий завод (отраслевой)", years: 5.8 },
        { period: "09.2018 – 12.2026", org: "ПАО «НЛМК», Цех станочной обработки", position: "Оператор станков с ЧПУ 6 разряда", kind: "Текущий завод (отраслевой)", years: 8.3 },
      ],
    },
    {
      id: 102,
      enterprise_id: 2,
      full_name: "Ковалёва Елена Сергеевна",
      birth_date: "1978-09-22",
      profession: "Электрогазосварщики",
      grade: "6 разряд",
      position: "Сборочно-сварочный цех, мастер-наставник",
      is_mentor: true,
      apprentices_count: 14,
      industry_years: 22.5,
      plant_years: 19.0,
      contest_pts: 96.9,
      rating_total: 97.3,
      last_award_year: 2020,
      recommend_award: "Знак отличия Липецкой области «Почётный наставник»",
      tenure_rows: [],
    },
    {
      id: 103,
      enterprise_id: 3,
      full_name: "Чернышёв Дмитрий Олегович",
      birth_date: "1985-11-03",
      profession: "Операторы станков с ЧПУ",
      grade: "6 разряд",
      position: "Участок статоров, оператор ЧПУ",
      is_mentor: true,
      apprentices_count: 6,
      industry_years: 15.4,
      plant_years: 8.5,
      contest_pts: 91.8,
      rating_total: 84.5,
      last_award_year: null,
      recommend_award: "Благодарственное письмо Правительства Липецкой области",
      tenure_rows: [],
    },
    {
      id: 104,
      enterprise_id: 1,
      full_name: "Лукин Сергей Петрович",
      birth_date: "1983-02-18",
      profession: "Электрогазосварщики",
      grade: "6 разряд",
      position: "Котельно-монтажный цех, электрогазосварщик",
      is_mentor: true,
      apprentices_count: 7,
      industry_years: 16.0,
      plant_years: 16.0,
      contest_pts: 90.8,
      rating_total: 84.7,
      last_award_year: 2022,
      recommend_award: "Благодарность Губернатора Липецкой области",
      tenure_rows: [
        { period: "11.2010 – 04.2017", org: "ПАО «НЛМК», Котельно-ремонтный цех", position: "Электрогазосварщик 5 разряда", kind: "Текущий завод (отраслевой)", years: 6.5 },
        { period: "05.2017 – 12.2026", org: "ПАО «НЛМК», Котельно-монтажный цех", position: "Электрогазосварщик 6 разряда", kind: "Текущий завод (отраслевой)", years: 9.5 },
      ],
    },
    {
      id: 105,
      enterprise_id: 4,
      full_name: "Морозов Артём Игоревич",
      birth_date: "1996-07-09",
      profession: "Токари-универсалы",
      grade: "4 разряд",
      position: "Механосборочный цех, токарь",
      is_mentor: false,
      apprentices_count: 1,
      industry_years: 6.4,
      plant_years: 4.1,
      contest_pts: 86.2,
      rating_total: 72.6,
      last_award_year: null,
      recommend_award: "Благодарственное письмо Правительства Липецкой области",
      tenure_rows: [
        { period: "08.2020 – 11.2022", org: "ООО «РемСтройМеталл»", position: "Токарь 3 разряда", kind: "Отраслевой", years: 2.3 },
        { period: "12.2022 – 12.2026", org: "ООО «Лебедянский машзавод»", position: "Токарь 4 разряда", kind: "Текущий завод (отраслевой)", years: 4.1 },
      ],
    },
    {
      id: 106,
      enterprise_id: 1,
      full_name: "Беляев Павел Романович",
      birth_date: "1992-10-12",
      profession: "Слесари КИПиА",
      grade: "5 разряд",
      position: "Цех автоматизации, слесарь КИПиА",
      is_mentor: false,
      apprentices_count: 2,
      industry_years: 9.2,
      plant_years: 9.2,
      contest_pts: 89.4,
      rating_total: 80.1,
      last_award_year: null,
      recommend_award: "Благодарственное письмо Правительства Липецкой области",
      tenure_rows: [
        { period: "09.2017 – 12.2026", org: "ПАО «НЛМК», Цех автоматизации", position: "Слесарь КИПиА 5 разряда", kind: "Текущий завод (отраслевой)", years: 9.2 },
      ],
    },
    {
      id: 107,
      enterprise_id: 5,
      full_name: "Ермаков Кирилл Денисович",
      birth_date: "2006-03-21",
      profession: "Операторы станков с ЧПУ",
      grade: "4 курс СПО",
      position: "Студент специальности «Технология машиностроения»",
      is_mentor: false,
      apprentices_count: 0,
      industry_years: 1.0,
      plant_years: 1.0,
      contest_pts: 88.0,
      rating_total: 74.0,
      last_award_year: null,
      recommend_award: "Участник конкурса «Лучший по профессии»",
      tenure_rows: [
        { period: "09.2025 – 12.2026", org: "Производственная практика ПАО «НЛМК»", position: "Оператор станков с ЧПУ (практикант)", kind: "Отраслевой", years: 1.0 },
      ],
    },
  ];

  const STATUS_META = {
    DRAFT: { label: "Черновик", cls: "badge-neutral" },
    NEED_FIX: { label: "Требуется доработка", cls: "badge-err" },
    READY_MPIN: { label: "На проверке МПИН", cls: "badge-warn" },
    JURY_SCORING: { label: "Оценка комиссии", cls: "badge-info" },
    SENT_SED: { label: "Согласование акта", cls: "badge-info" },
    AWARD_DONE: { label: "Акт подписан", cls: "badge-ok" },
    CONTEST_DONE: { label: "Протокол утверждён", cls: "badge-ok" },
  };

  let applications = [
    {
      id: "REQ-2026-0418",
      reg_no: "НГ-12/26",
      flow: "AWARD",
      enterprise_id: 1,
      fio: "Соколов Виктор Андреевич",
      profession: "Операторы станков с ЧПУ",
      grade: "6 разряд",
      award_or_nomination: "Почётная грамота Губернатора Липецкой области",
      norm_industry_years: 15,
      submission_date: "2026-12-11",
      petition_number: "Исх. № НЛМК-48/1920 от 10.12.2026",
      merits_text: "Снизил технологический брак обработки валков на станках с ЧПУ на 18,4% за 2024–2026 гг. Автор 3 внедрённых рацпредложений. Подготовил 9 молодых операторов ЧПУ.",
      status: "READY_MPIN",
      legal_act: "",
      rework_comment: "",
      tenure_rows: specialists[0].tenure_rows.map((r) => Object.assign({}, r)),
      files: [
        { id: "ef1", name: "Трудовая_книжка_Соколов_ВА.pdf", kind: "Копия трудовой книжки", status: "Загружен (12 стр.)", preview: "КОПИЯ ТРУДОВОЙ КНИЖКИ\nСоколов Виктор Андреевич · Отраслевой стаж 21,1 г." },
        { id: "ef2", name: "Ходатайство_ПАО_НЛМК_1920.pdf", kind: "Письмо-ходатайство организации", status: "Подписано", preview: "ХОДАТАЙСТВО ПАО «НЛМК» № НЛМК-48/1920 от 10.12.2026\nО награждении Соколова Виктора Андреевича Почётной грамотой Губернатора Липецкой области." },
        { id: "ef3", name: "Согласие_ПДн_Соколов.pdf", kind: "Согласие на обработку ПДн", status: "Подписано", preview: "СОГЛАСИЕ НА ОБРАБОТКУ ПЕРСОНАЛЬНЫХ ДАННЫХ\nСоколов Виктор Андреевич · 10.12.2026." },
      ],
    },
    {
      id: "REQ-2026-0411",
      reg_no: "ПН-11/26",
      flow: "AWARD",
      enterprise_id: 1,
      fio: "Тихонов Илья Максимович",
      profession: "Операторы станков с ЧПУ",
      grade: "6 разряд",
      award_or_nomination: "Знак отличия Липецкой области «Почётный наставник»",
      norm_industry_years: 15,
      submission_date: "2026-11-05",
      petition_number: "Исх. № НЛМК-48/1604 от 05.11.2026",
      merits_text: "Подготовил 12 молодых станочников для ремонтного производства комбината, разработал методику ускоренной стажировки выпускников СПО.",
      status: "AWARD_DONE",
      legal_act: "Распоряжение Губернатора ЛО № 412-р от 24.11.2026",
      rework_comment: "",
      tenure_rows: [
        { period: "08.2003 – 11.2026", org: "ПАО «НЛМК», Ремонтно-механический цех", position: "Оператор станков с ЧПУ 6 разряда", kind: "Текущий завод (отраслевой)", years: 23.3 },
      ],
      files: [
        { id: "ef4", name: "Выписка_СТД_СФР_Тихонов.pdf", kind: "Выписка СТД-СФР", status: "Проверено", preview: "ВЫПИСКА СТД-СФР\nТихонов Илья Максимович · Стаж 23,3 г." },
        { id: "ef5", name: "Ходатайство_ПАО_НЛМК_1604.pdf", kind: "Письмо-ходатайство организации", status: "Подписано", preview: "ХОДАТАЙСТВО ПАО «НЛМК» № НЛМК-48/1604 от 05.11.2026." },
      ],
    },
    {
      id: "REQ-2026-0409",
      reg_no: "ЛПП-12/26",
      flow: "CONTEST",
      enterprise_id: 1,
      fio: "Беляев Павел Романович",
      profession: "Слесари КИПиА",
      grade: "5 разряд",
      award_or_nomination: "Областной конкурс «Лучший по профессии» — Слесарь КИПиА",
      norm_industry_years: 3,
      submission_date: "2026-12-07",
      petition_number: "Заявка предприятия № НЛМК-КП/88",
      merits_text: "Наладчик автоматизированных систем контроля нагревательных печей, победитель заводского смотра профмастерства 2026 года.",
      status: "JURY_SCORING",
      legal_act: "",
      rework_comment: "",
      tenure_rows: specialists[5].tenure_rows.map((r) => Object.assign({}, r)),
      files: [
        { id: "ef6", name: "СТД_СФР_Беляев_ПР.pdf", kind: "Выписка СТД-СФР", status: "Проверено", preview: "ВЫПИСКА СТД-СФР\nБеляев Павел Романович · Стаж 9,2 г." },
        { id: "ef7", name: "Анкета_конкурсанта_Беляев.pdf", kind: "Конкурсная заявка", status: "Принята комиссией", preview: "КОНКУРСНАЯ ЗАЯВКА\nНоминация: Слесари КИПиА." },
      ],
    },
    {
      id: "REQ-2026-0412",
      reg_no: "НГ-11/26",
      flow: "AWARD",
      enterprise_id: 4,
      fio: "Морозов Артём Игоревич",
      profession: "Токари-универсалы",
      grade: "4 разряд",
      award_or_nomination: "Почётная грамота Губернатора Липецкой области",
      norm_industry_years: 15,
      submission_date: "2026-12-06",
      petition_number: "Исх. № ЛМЗ-19/302 от 06.12.2026",
      merits_text: "Выполняет сменные нормы на токарно-винторезном участке механосборочного цеха.",
      status: "NEED_FIX",
      legal_act: "",
      rework_comment: "Замечание отдела промышленности МПИН: подтверждённый отраслевой стаж составляет 6,4 года при требовании не менее 15 лет для Почётной грамоты Губернатора ЛО; также исчерпана годовая наградная квота предприятия (3 из 3). Вы можете переоформить заявку на участие в областном конкурсе «Лучший по профессии».",
      tenure_rows: specialists[4].tenure_rows.map((r) => Object.assign({}, r)),
      files: [
        { id: "ef8", name: "Трудовая_Морозов_АИ.pdf", kind: "Копия трудовой книжки", status: "Стаж 6,4 г.", preview: "КОПИЯ ТРУДОВОЙ КНИЖКИ\nМорозов Артём Игоревич · Отраслевой стаж 6,4 г." },
      ],
    },
    {
      id: "REQ-2026-0420",
      reg_no: "ЛПП-14/26",
      flow: "CONTEST",
      enterprise_id: 5,
      fio: "Ермаков Кирилл Денисович",
      profession: "Операторы станков с ЧПУ",
      grade: "4 курс СПО",
      award_or_nomination: "Областной конкурс «Лучший по профессии» — Оператор станков с ЧПУ",
      norm_industry_years: 0,
      submission_date: "2026-12-09",
      petition_number: "Направление колледжа № ЛМК-44",
      merits_text: "Призёр регионального чемпионата по токарным работам на станках с ЧПУ, прошёл производственную практику на ПАО «НЛМК» с оценкой «отлично».",
      status: "READY_MPIN",
      legal_act: "",
      rework_comment: "",
      tenure_rows: specialists[6].tenure_rows.map((r) => Object.assign({}, r)),
      files: [
        { id: "ef9", name: "Справка_СПО_и_практика_Ермаков.pdf", kind: "Справка об обучении и практике", status: "Подписано", preview: "СПРАВКА КОЛЛЕДЖА СПО\nЕрмаков Кирилл Денисович, 4 курс." },
        { id: "ef10", name: "Согласие_ПДн_Ермаков.pdf", kind: "Согласие на обработку ПДн", status: "Подписано", preview: "СОГЛАСИЕ НА ОБРАБОТКУ ПДН\nЕрмаков Кирилл Денисович." },
      ],
    },
    {
      id: "REQ-2026-0421",
      reg_no: "ЛПП-15/26",
      flow: "CONTEST",
      enterprise_id: 6,
      fio: "Дорохов Максим Викторович",
      profession: "Электрогазосварщики",
      grade: "6 разряд (НАКС)",
      award_or_nomination: "Областной конкурс «Лучший по профессии» — Электрогазосварщик",
      norm_industry_years: 3,
      submission_date: "2026-12-10",
      petition_number: "Личная заявка ИП № 01/26",
      merits_text: "Выполняет высокоточные аргонодуговые сварочные работы для пищевых и машиностроительных производств области, стаж по профессии 11 лет.",
      status: "JURY_SCORING",
      legal_act: "",
      rework_comment: "",
      tenure_rows: [
        { period: "05.2015 – 12.2026", org: "АО «ЛипецкКоксохим» / ИП Дорохов М.В.", position: "Электрогазосварщик 6 разряда", kind: "Отраслевой", years: 11.6 },
      ],
      files: [
        { id: "ef11", name: "СТД_СФР_и_выписка_ЕГРИП_Дорохов.pdf", kind: "Выписка СТД-СФР и статус ИП", status: "Проверено", preview: "ВЫПИСКА СТД-СФР\nДорохов Максим Викторович · Стаж 11,6 г." },
        { id: "ef12", name: "Согласие_ПДн_Дорохов.pdf", kind: "Согласие на обработку ПДн", status: "Подписано", preview: "СОГЛАСИЕ НА ОБРАБОТКУ ПДН\nДорохов Максим Викторович." },
      ],
    },
  ];

  // Подмешиваем ранее созданные в этой сессии заявки из localStorage
  loadSharedList(LS_APPS_KEY).forEach((saved) => {
    if (!applications.some((a) => a.id === saved.id)) {
      applications.unshift(saved);
    }
  });

  let route = { page: "login", appId: null };
  let pendingIntent = null;
  let activeDocPreview = null;
  let lastFocused = null;
  let editingDraftId = null;

  // Состояние черновика формы «Подать заявку»
  let draftForm = {
    tenure_rows: [],
    slot_tk: null,
    slot_pet: null,
    slot_pdn: null,
  };

  function getOrg(id) {
    return organizations.find((o) => o.id === Number(id)) || organizations[0];
  }

  function calcTenureList(rows) {
    let total = 0;
    let industry = 0;
    let plant = 0;
    rows.forEach((r) => {
      const y = Number(r.years) || 0;
      total += y;
      if (r.kind.toLowerCase().includes("отрасл")) industry += y;
      if (r.kind.toLowerCase().includes("текущ")) plant += y;
    });
    return {
      total: +total.toFixed(1),
      industry: +industry.toFixed(1),
      plant: +plant.toFixed(1),
    };
  }

  function toast(text) {
    const box = document.getElementById("ext-toast-box");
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
  // ШАПКА И РОУТЕР ВНЕШНЕГО КАБИНЕТА
  // ==========================================================================
  function syncShell() {
    const scrLogin = document.getElementById("ext-screen-login");
    const scrReg = document.getElementById("ext-screen-register");
    const shell = document.getElementById("ext-shell");

    if (!currentUser && route.page !== "register") {
      route.page = "login";
    }

    if (route.page === "login") {
      scrLogin.hidden = false;
      scrReg.hidden = true;
      shell.hidden = true;
      return;
    }
    if (route.page === "register") {
      scrLogin.hidden = true;
      scrReg.hidden = false;
      shell.hidden = true;
      return;
    }

    scrLogin.hidden = true;
    scrReg.hidden = true;
    shell.hidden = false;

    document.getElementById("ext-hdr-name").textContent = currentUser.full_name;
    document.getElementById("ext-hdr-org").textContent = currentUser.role_title;

    // Для ИП/самозанятого скрываем вкладку «Организация и квота»
    document.getElementById("ext-nav-org").hidden = currentUser.kind === "SELF";

    const myApps = applications.filter((a) => a.enterprise_id === currentUser.enterprise_id);
    document.getElementById("ext-cnt-apps").textContent = String(myApps.length);

    const activeTop = route.page === "app-view" ? "my-apps" : route.page;
    document.querySelectorAll("[data-ext-nav]").forEach((btn) => {
      if (btn.getAttribute("data-ext-nav") === activeTop) {
        btn.setAttribute("aria-current", "page");
      } else {
        btn.removeAttribute("aria-current");
      }
    });

    document.querySelectorAll("[data-ext-page]").forEach((sec) => {
      sec.hidden = sec.getAttribute("data-ext-page") !== route.page;
    });

    window.scrollTo(0, 0);

    if (route.page === "my-apps") renderMyAppsPage();
    if (route.page === "submit") renderSubmitPage();
    if (route.page === "app-view") renderAppViewPage();
    if (route.page === "org") renderOrgPage();
    if (route.page === "ratings") renderRatingsPage();
  }

  function navigateTo(page, params) {
    route = Object.assign({ page: page, appId: null }, params || {});
    syncShell();
  }

  // ==========================================================================
  // 1. МОИ ЗАЯВКИ
  // ==========================================================================
  function renderMyAppsPage() {
    const org = getOrg(currentUser.enterprise_id);
    const isPlant = currentUser.kind === "PLANT";

    document.getElementById("ext-apps-h1").textContent =
      currentUser.kind === "SELF" ? "Мои заявки на конкурс" : "Заявки организации";
    document.getElementById("ext-apps-sub").textContent = isPlant
      ? "Подача представлений на региональные награды, заявок на конкурс «Лучший по профессии» и получение выписок."
      : "Подача заявок на областной конкурс «Лучший по профессии» и отслеживание результатов этапов.";

    const myAll = applications.filter((a) => a.enterprise_id === currentUser.enterprise_id);
    const activeCnt = myAll.filter((a) => a.status === "READY_MPIN" || a.status === "JURY_SCORING" || a.status === "SENT_SED").length;
    const doneCnt = myAll.filter((a) => a.status === "AWARD_DONE" || a.status === "CONTEST_DONE").length;

    const quotaCard = document.getElementById("ext-card-quota");
    const summaryWrap = document.getElementById("ext-summary-cards");
    if (isPlant) {
      quotaCard.hidden = false;
      summaryWrap.className = "form-grid-3 tabular";
      const rem = Math.max(0, org.annual_award_quota - org.used_quota_current_year);
      document.getElementById("ext-kpi-quota").textContent = rem + " из " + org.annual_award_quota;
      document.getElementById("ext-kpi-quota").style.color = rem > 0 ? "var(--fg-primary)" : "var(--danger-fg)";
      document.getElementById("ext-kpi-quota-sub").textContent =
        "Использовано: " + org.used_quota_current_year + " · Штат: " + org.headcount_staff.toLocaleString("ru-RU") + " чел.";
    } else {
      quotaCard.hidden = true;
      summaryWrap.className = "form-grid-2 tabular";
    }
    document.getElementById("ext-kpi-active").textContent = String(activeCnt);
    document.getElementById("ext-kpi-done").textContent = String(doneCnt);

    const q = document.getElementById("ext-flt-search").value.trim().toLowerCase();
    const fltFlow = document.getElementById("ext-flt-flow").value;
    const fltSt = document.getElementById("ext-flt-status").value;

    const list = myAll.filter((a) => {
      if (fltFlow && a.flow !== fltFlow) return false;
      if (fltSt && a.status !== fltSt) return false;
      if (!q) return true;
      return (
        a.id.toLowerCase().includes(q) ||
        a.reg_no.toLowerCase().includes(q) ||
        a.fio.toLowerCase().includes(q) ||
        a.award_or_nomination.toLowerCase().includes(q)
      );
    });

    const tbody = document.getElementById("ext-apps-tbody");
    const empty = document.getElementById("ext-apps-empty");
    tbody.innerHTML = "";

    if (!list.length) {
      empty.hidden = false;
      return;
    }
    empty.hidden = true;

    list.forEach((a) => {
      const st = STATUS_META[a.status] || STATUS_META.DRAFT;
      const actLabel =
        a.status === "NEED_FIX"
          ? "Доработать →"
          : a.status === "AWARD_DONE"
          ? "Выписка →"
          : "Открыть →";
      const tr = document.createElement("tr");
      tr.innerHTML =
        '<td class="tabular nowrap"><strong>' + a.id + '</strong><div style="font-size:0.75rem;color:var(--fg-muted);">' + a.reg_no + "</div></td>" +
        "<td>" + (a.flow === "AWARD" ? '<span class="badge badge-ai">Награда</span>' : '<span class="badge badge-info">Конкурс</span>') + "</td>" +
        "<td><strong>" + a.fio + '</strong><div style="font-size:0.75rem;color:var(--fg-muted);">' + a.profession + " · " + a.grade + "</div></td>" +
        "<td>" + a.award_or_nomination + "</td>" +
        '<td class="tabular nowrap">' + new Date(a.submission_date).toLocaleDateString("ru-RU") + "</td>" +
        '<td><span class="badge ' + st.cls + '">' + st.label + "</span></td>" +
        '<td class="text-right nowrap"><button type="button" class="link-btn" data-ext-open="' + a.id + '">' + actLabel + "</button></td>";
      tbody.appendChild(tr);
    });

    tbody.querySelectorAll("[data-ext-open]").forEach((btn) => {
      btn.addEventListener("click", () => {
        navigateTo("app-view", { appId: btn.getAttribute("data-ext-open") });
      });
    });
  }

  // ==========================================================================
  // 2. ОНЛАЙН-ПОДАЧА ЗАЯВКИ
  // ==========================================================================
  function initFreshDraft(prefillSp, prefillFlow) {
    editingDraftId = null;
    const isPlant = currentUser.kind === "PLANT";
    const flowSel = document.getElementById("sub-flow");
    document.getElementById("opt-flow-award").disabled = !isPlant;
    flowSel.value = !isPlant ? "CONTEST" : (prefillFlow || "AWARD");

    if (currentUser.kind === "SPO") {
      document.getElementById("sub-part-cat").value = "Студент СПО";
    } else if (currentUser.kind === "SELF") {
      document.getElementById("sub-part-cat").value = "ИП / Самозанятый";
    } else {
      document.getElementById("sub-part-cat").value = "Работник предприятия";
    }

    // Список сотрудников организации для быстрого предзаполнения
    const empList = specialists.filter((s) => s.enterprise_id === currentUser.enterprise_id);
    const preSel = document.getElementById("sub-prefill-emp");
    document.getElementById("wrap-prefill-emp").hidden = empList.length === 0;
    preSel.innerHTML =
      '<option value="">Новый кандидат — заполнить вручную</option>' +
      empList.map((s) => '<option value="' + s.id + '">' + s.full_name + " (" + s.profession + ")</option>").join("");

    if (prefillSp) {
      preSel.value = String(prefillSp.id);
      applyEmployeePrefill(prefillSp);
    } else if (currentUser.kind === "SELF") {
      document.getElementById("sub-fio").value = currentUser.full_name;
      document.getElementById("sub-prof").value = "Электрогазосварщики";
      document.getElementById("sub-grade").value = "6 разряд";
      document.getElementById("sub-pos").value = "Индивидуальная мастерская сварочных работ";
      document.getElementById("sub-apprentices").value = "0";
      document.getElementById("sub-last-award").value = "";
      document.getElementById("sub-petition").value = "";
      document.getElementById("sub-merits").value = "Выполнение сварочных и монтажных работ для промышленных заказчиков региона.";
      draftForm.tenure_rows = [
        { period: "05.2015 – 12.2026", org: "ИП Дорохов М.В.", position: "Электрогазосварщик 6 разряда", kind: "Отраслевой", years: 11.6 },
      ];
      draftForm.slot_tk = { name: "СТД_СФР_Дорохов.pdf", kind: "Выписка СТД-СФР", status: "Прикреплён", preview: "ВЫПИСКА СТД-СФР\nДорохов Максим Викторович · Стаж 11,6 г." };
      draftForm.slot_pet = { name: "Заявка_участника_Дорохов.pdf", kind: "Заявка участника конкурса", status: "Прикреплён", preview: "ЗАЯВКА НА КОНКУРС «ЛУЧШИЙ ПО ПРОФЕССИИ»" };
      draftForm.slot_pdn = { name: "Согласие_ПДн_Дорохов.pdf", kind: "Согласие на обработку ПДн", status: "Подписано", preview: "СОГЛАСИЕ НА ОБРАБОТКУ ПДН" };
    } else if (empList.length) {
      // Для удобства демонстрации выбираем сотрудника, который ещё не подан (например, Лукин С.П. на НЛМК)
      const defSp = empList.find((s) => s.id === 104) || empList[0];
      preSel.value = String(defSp.id);
      applyEmployeePrefill(defSp);
    } else {
      clearCandidateFields();
    }
  }

  function clearCandidateFields() {
    document.getElementById("sub-fio").value = "";
    document.getElementById("sub-birth").value = "1988-05-15";
    document.getElementById("sub-grade").value = "5 разряд";
    document.getElementById("sub-pos").value = "";
    document.getElementById("sub-apprentices").value = "0";
    document.getElementById("sub-last-award").value = "";
    document.getElementById("sub-petition").value = "";
    document.getElementById("sub-merits").value = "";
    draftForm.tenure_rows = [];
    draftForm.slot_tk = null;
    draftForm.slot_pet = null;
    draftForm.slot_pdn = null;
  }

  function applyEmployeePrefill(sp) {
    const org = getOrg(currentUser.enterprise_id);
    document.getElementById("sub-fio").value = sp.full_name;
    document.getElementById("sub-birth").value = sp.birth_date;
    document.getElementById("sub-prof").value = sp.profession;
    document.getElementById("sub-grade").value = sp.grade;
    document.getElementById("sub-pos").value = sp.position || (org.full_name + ", " + sp.profession);
    document.getElementById("sub-apprentices").value = String(sp.apprentices_count || 0);
    document.getElementById("sub-last-award").value = sp.last_award_year ? String(sp.last_award_year) : "";
    document.getElementById("sub-petition").value = "Исх. № ОК-" + sp.id + "/26 от 11.12.2026";

    if (sp.recommend_award) {
      const awSel = document.getElementById("sub-award-kind");
      Array.from(awSel.options).forEach((opt) => {
        if (opt.value.includes(sp.recommend_award) || sp.recommend_award.includes(opt.value)) {
          awSel.value = opt.value;
        }
      });
    }

    document.getElementById("sub-merits").value =
      "Стабильное выполнение производственных заданий без брака на протяжении последних 3 лет; подготовлено молодых специалистов: " +
      (sp.apprentices_count || 0) +
      ". Рекомендован трудовым коллективом подразделения.";

    draftForm.tenure_rows = (sp.tenure_rows && sp.tenure_rows.length)
      ? sp.tenure_rows.map((r) => Object.assign({}, r))
      : [{ period: "2010 – 2026", org: org.full_name, position: sp.profession + " (" + sp.grade + ")", kind: "Текущий завод (отраслевой)", years: sp.industry_years }];

    const lastName = sp.full_name.split(" ")[0];
    draftForm.slot_tk = {
      name: "Трудовая_книжка_" + lastName + ".pdf",
      kind: "Копия трудовой книжки",
      status: "Записи распознаны",
      preview: "КОПИЯ ТРУДОВОЙ КНИЖКИ\nКандидат: " + sp.full_name + "\nОрганизация: " + org.full_name + "\nПодтверждённый стаж в отрасли: " + String(sp.industry_years).replace(".", ",") + " г.",
    };
    draftForm.slot_pet = {
      name: "Представление_" + lastName + ".pdf",
      kind: "Письмо-ходатайство организации",
      status: "Прикреплён",
      preview: "ПРЕДСТАВЛЕНИЕ ОРГАНИЗАЦИИ\n" + org.full_name + "\nКандидат: " + sp.full_name + " (" + sp.profession + ", " + sp.grade + ").",
    };
    draftForm.slot_pdn = {
      name: "Согласие_ПДн_" + lastName + ".pdf",
      kind: "Согласие на обработку ПДн",
      status: "Подписано",
      preview: "СОГЛАСИЕ НА ОБРАБОТКУ ПЕРСОНАЛЬНЫХ ДАННЫХ\nКандидат: " + sp.full_name + " · Подпись имеется.",
    };
  }

  function renderSubmitPage() {
    document.getElementById("ext-submit-h1").textContent = editingDraftId
      ? "Доработка заявки " + editingDraftId
      : "Онлайн-подача заявки";
    syncSubmitFlowFields();
    renderSubmitUploadSlots();
    renderSubmitTenureTable();
    updateSubmitGate();
  }

  function syncSubmitFlowFields() {
    const flow = document.getElementById("sub-flow").value;
    const isAward = flow === "AWARD";
    document.getElementById("wrap-sub-award").hidden = !isAward;
    document.getElementById("wrap-sub-petition").hidden = !isAward;
    document.getElementById("wrap-sub-nomination").hidden = isAward;
    document.getElementById("wrap-sub-participant-cat").hidden = isAward;
    document.getElementById("slot-pet-title").textContent = isAward
      ? "Письмо-ходатайство руководителя организации *"
      : "Заявка / направление участника конкурса *";
  }

  function renderSubmitUploadSlots() {
    const map = [
      { key: "slot_tk", stId: "slot-tk-status", lblId: "lbl-slot-tk", viewId: "btn-view-slot-tk", empty: "PDF, JPG или PNG — периоды стажа заполняются в таблицу автоматически" },
      { key: "slot_pet", stId: "slot-pet-status", lblId: "lbl-slot-pet", viewId: "btn-view-slot-pet", empty: "Скан подписанного представления или конкурсной анкеты" },
      { key: "slot_pdn", stId: "slot-pdn-status", lblId: "lbl-slot-pdn", viewId: "btn-view-slot-pdn", empty: "Подписанное согласие кандидата" },
    ];
    map.forEach((m) => {
      const f = draftForm[m.key];
      const stEl = document.getElementById(m.stId);
      const lblEl = document.getElementById(m.lblId);
      const viewBtn = document.getElementById(m.viewId);
      if (f) {
        stEl.textContent = f.name + " · " + f.status;
        stEl.style.color = "var(--ok-fg)";
        lblEl.textContent = "Заменить";
        viewBtn.hidden = false;
      } else {
        stEl.textContent = m.empty;
        stEl.style.color = "var(--fg-muted)";
        lblEl.textContent = "Выбрать файл";
        viewBtn.hidden = true;
      }
    });
  }

  function getRequiredNormYears() {
    const flow = document.getElementById("sub-flow").value;
    if (flow === "CONTEST") {
      const cat = document.getElementById("sub-part-cat").value;
      return cat === "Студент СПО" ? 0 : 3;
    }
    const sel = document.getElementById("sub-award-kind");
    const opt = sel.options[sel.selectedIndex];
    return Number((opt && opt.getAttribute("data-norm")) || 15);
  }

  function renderSubmitTenureTable() {
    const tbody = document.getElementById("sub-tenure-tbody");
    tbody.innerHTML = "";

    draftForm.tenure_rows.forEach((r, i) => {
      const tr = document.createElement("tr");
      tr.innerHTML =
        '<td class="tabular text-center">' + (i + 1) + "</td>" +
        '<td><input type="text" class="input tabular" data-st-idx="' + i + '" data-st-f="period" value="' + r.period + '"></td>' +
        '<td><input type="text" class="input" data-st-idx="' + i + '" data-st-f="org" value="' + r.org.replace(/"/g, "&quot;") + '"></td>' +
        '<td><input type="text" class="input" data-st-idx="' + i + '" data-st-f="position" value="' + r.position.replace(/"/g, "&quot;") + '"></td>' +
        '<td><select class="select" data-st-idx="' + i + '" data-st-f="kind">' +
          '<option value="Отраслевой"' + (r.kind === "Отраслевой" ? " selected" : "") + '>Отраслевой</option>' +
          '<option value="Текущий завод (отраслевой)"' + (r.kind === "Текущий завод (отраслевой)" ? " selected" : "") + '>Текущий завод (отраслевой)</option>' +
          '<option value="Непрофильный"' + (r.kind === "Непрофильный" ? " selected" : "") + '>Непрофильный</option>' +
        "</select></td>" +
        '<td><input type="number" step="0.1" min="0" max="60" class="input tabular text-right" data-st-idx="' + i + '" data-st-f="years" value="' + r.years + '"></td>' +
        '<td class="text-center"><button type="button" class="link-btn danger" data-st-del="' + i + '" title="Удалить период">✕</button></td>';
      tbody.appendChild(tr);
    });

    tbody.querySelectorAll("[data-st-idx]").forEach((el) => {
      el.addEventListener("input", () => {
        const idx = Number(el.getAttribute("data-st-idx"));
        const f = el.getAttribute("data-st-f");
        draftForm.tenure_rows[idx][f] = f === "years" ? Number(el.value) || 0 : el.value;
        updateSubmitTenureSummary();
        updateSubmitGate();
      });
    });

    tbody.querySelectorAll("[data-st-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        draftForm.tenure_rows.splice(Number(btn.getAttribute("data-st-del")), 1);
        renderSubmitTenureTable();
        updateSubmitGate();
      });
    });

    updateSubmitTenureSummary();
  }

  function updateSubmitTenureSummary() {
    const ten = calcTenureList(draftForm.tenure_rows);
    const norm = getRequiredNormYears();
    const ok = ten.industry >= norm;
    document.getElementById("sub-tenure-summary").innerHTML =
      "Итого стаж: общий <strong>" + String(ten.total).replace(".", ",") +
      " г.</strong> · на предприятии <strong>" + String(ten.plant).replace(".", ",") +
      " г.</strong> · отраслевой <strong style='color:" + (ok ? "var(--ok-fg)" : "var(--danger-fg)") + "'>" +
      String(ten.industry).replace(".", ",") + " г.</strong> (требование: не менее " + norm + " л.)";
  }

  function evaluateDraftGate() {
    const org = getOrg(currentUser.enterprise_id);
    const flow = document.getElementById("sub-flow").value;
    const fio = document.getElementById("sub-fio").value.trim();
    const pos = document.getElementById("sub-pos").value.trim();
    const merits = document.getElementById("sub-merits").value.trim();
    const confirmed = document.getElementById("sub-confirm-cb").checked;
    const lastAw = Number(document.getElementById("sub-last-award").value) || 0;
    const ten = calcTenureList(draftForm.tenure_rows);
    const norm = getRequiredNormYears();

    const issues = [];
    if (flow === "AWARD") {
      const rem = org.annual_award_quota - org.used_quota_current_year;
      if (rem <= 0) issues.push("исчерпана годовая квота предприятия (" + org.used_quota_current_year + " из " + org.annual_award_quota + ")");
      if (lastAw && 2026 - lastAw < 3) issues.push("с предыдущей награды (" + lastAw + " г.) прошло менее 3 лет");
      if (!document.getElementById("sub-petition").value.trim()) issues.push("укажите номер письма-ходатайства");
    }
    if (ten.industry < norm) {
      issues.push("отраслевой стаж " + String(ten.industry).replace(".", ",") + " из " + norm + " лет");
    }
    if (!fio || !pos) issues.push("заполните ФИО и должность кандидата");
    if (merits.length < 10) issues.push("опишите производственные результаты");
    if (!draftForm.slot_tk || !draftForm.slot_pet || !draftForm.slot_pdn) {
      issues.push("прикрепите все 3 обязательных документа");
    }
    if (!confirmed) issues.push("подтвердите достоверность сведений");

    return { ok: issues.length === 0, issues: issues, ten: ten, norm: norm };
  }

  function updateSubmitGate() {
    updateSubmitTenureSummary();
    const g = evaluateDraftGate();
    const badge = document.getElementById("sub-gate-badge");
    const submitBtn = document.getElementById("btn-submit-mpin");

    if (g.ok) {
      badge.className = "badge badge-ok";
      badge.style.whiteSpace = "nowrap";
      badge.textContent = "Требования соблюдены · Готово к отправке";
      submitBtn.disabled = false;
    } else {
      badge.className = "badge badge-err";
      badge.style.whiteSpace = "normal";
      badge.textContent = "Не пройдена проверка: " + g.issues[0];
      submitBtn.disabled = true;
    }
  }

  function buildAppFromForm(targetStatus) {
    const flow = document.getElementById("sub-flow").value;
    const isAward = flow === "AWARD";
    const title = isAward
      ? document.getElementById("sub-award-kind").value
      : document.getElementById("sub-nomination").value;
    const petition = isAward
      ? document.getElementById("sub-petition").value.trim() || "Ходатайство предприятия"
      : document.getElementById("sub-part-cat").value;
    const files = [draftForm.slot_tk, draftForm.slot_pet, draftForm.slot_pdn]
      .filter(Boolean)
      .map((f, idx) => Object.assign({ id: "uf" + Date.now() + idx }, f));

    const id = editingDraftId || ("REQ-2026-0" + (422 + applications.length));
    return {
      id: id,
      reg_no: (isAward ? "НГ-" : "ЛПП-") + (20 + applications.length) + "/26",
      flow: flow,
      enterprise_id: currentUser.enterprise_id,
      fio: document.getElementById("sub-fio").value.trim() || "Без имени",
      profession: document.getElementById("sub-prof").value,
      grade: document.getElementById("sub-grade").value.trim() || "Без разряда",
      award_or_nomination: title,
      norm_industry_years: getRequiredNormYears(),
      submission_date: "2026-12-11",
      petition_number: petition,
      merits_text: document.getElementById("sub-merits").value.trim(),
      status: targetStatus,
      legal_act: "",
      rework_comment: "",
      tenure_rows: draftForm.tenure_rows.map((r) => Object.assign({}, r)),
      files: files,
    };
  }

  // ==========================================================================
  // 3. ПРОСМОТР ПОДАННОЙ ЗАЯВКИ ГЛАЗАМИ ЗАЯВИТЕЛЯ
  // ==========================================================================
  function renderAppViewPage() {
    const app = applications.find((x) => x.id === route.appId) || applications[0];
    if (!app) return;
    const org = getOrg(app.enterprise_id);
    const st = STATUS_META[app.status] || STATUS_META.DRAFT;
    const ten = calcTenureList(app.tenure_rows);

    document.getElementById("ext-view-h1").textContent = "Заявка " + app.id + " — " + app.fio;
    document.getElementById("ext-view-meta").textContent =
      "Рег. № " + app.reg_no + " · " +
      (app.flow === "AWARD" ? "Региональная награда" : "Конкурс «Лучший по профессии»") +
      " · Дата: " + new Date(app.submission_date).toLocaleDateString("ru-RU");

    const badge = document.getElementById("ext-view-badge");
    badge.className = "badge " + st.cls;
    badge.textContent = st.label;

    // 4 шага трекера
    const track = document.getElementById("ext-step-track");
    const steps = getTrackerSteps(app);
    track.innerHTML = steps
      .map((s) => '<div class="step-item ' + s.cls + '"><strong>' + s.title + "</strong><span>" + s.desc + "</span></div>")
      .join("");

    // Замечание на доработку
    const rwBox = document.getElementById("ext-rework-box");
    if (app.status === "NEED_FIX" && app.rework_comment) {
      rwBox.hidden = false;
      rwBox.textContent = app.rework_comment;
    } else {
      rwBox.hidden = true;
    }

    const canEdit = app.status === "DRAFT" || app.status === "NEED_FIX";
    document.getElementById("ext-btn-edit-rework").hidden = !canEdit;
    document.getElementById("ext-lbl-add-doc").hidden = !canEdit;

    document.getElementById("ext-v-fio").textContent = app.fio;
    document.getElementById("ext-v-org").textContent = org.full_name;
    document.getElementById("ext-v-prof").textContent = app.profession + " · " + app.grade;
    document.getElementById("ext-v-award").textContent = app.award_or_nomination;
    document.getElementById("ext-v-pet").textContent = app.petition_number;
    document.getElementById("ext-v-tenure").textContent =
      String(ten.industry).replace(".", ",") + " г. (норматив: не менее " + app.norm_industry_years + " л.)";
    document.getElementById("ext-v-merits").textContent = app.merits_text;

    const tb = document.getElementById("ext-v-tenure-tbody");
    tb.innerHTML = "";
    app.tenure_rows.forEach((r, idx) => {
      const tr = document.createElement("tr");
      tr.innerHTML =
        '<td class="tabular">' + (idx + 1) + "</td>" +
        '<td class="tabular nowrap">' + r.period + "</td>" +
        "<td>" + r.org + "</td>" +
        "<td>" + r.position + "</td>" +
        "<td>" + r.kind + "</td>" +
        '<td class="tabular text-right"><strong>' + String(r.years).replace(".", ",") + "</strong></td>";
      tb.appendChild(tr);
    });

    const filesDiv = document.getElementById("ext-v-files");
    filesDiv.innerHTML = "";
    app.files.forEach((f) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "doc-row-link";
      btn.innerHTML =
        '<div><div class="doc-row-title">' + f.name + '</div><div style="font-size:0.75rem;color:var(--fg-muted);margin-top:2px;">' + f.kind + " · " + f.status + "</div></div>" +
        '<span style="font-size:0.8125rem;font-weight:600;color:var(--brand-600);white-space:nowrap;">Открыть →</span>';
      btn.addEventListener("click", () => openDocModal(f, btn));
      filesDiv.appendChild(btn);
    });

    const fInfo = document.getElementById("ext-footer-info");
    const btnResub = document.getElementById("ext-btn-resubmit");
    const btnExtr = document.getElementById("ext-btn-dl-extract");

    if (app.status === "AWARD_DONE") {
      fInfo.innerHTML = "Правовой акт подписан: <strong>" + (app.legal_act || "Распоряжение Губернатора ЛО") + "</strong>";
      btnResub.hidden = true;
      btnExtr.hidden = false;
    } else if (canEdit) {
      const tenureOk = ten.industry >= app.norm_industry_years;
      fInfo.textContent = tenureOk
        ? "Заявка доступна для редактирования и отправки в МПИН."
        : "Для отправки в МПИН необходимо устранить замечания в форме подачи.";
      btnResub.hidden = !tenureOk;
      btnExtr.hidden = true;
    } else {
      fInfo.textContent = "Заявка принята и находится в работе профильного отдела / комиссии МПИН Липецкой области.";
      btnResub.hidden = true;
      btnExtr.hidden = true;
    }
  }

  function getTrackerSteps(app) {
    const isContest = app.flow === "CONTEST";
    const s = app.status;
    if (s === "DRAFT") {
      return [
        { title: "1. Черновик", desc: "Подготовка документов", cls: "is-current" },
        { title: "2. Проверка МПИН", desc: "Ожидает отправки", cls: "" },
        { title: isContest ? "3. Оценка комиссии" : "3. Согласование акта", desc: "После проверки", cls: "" },
        { title: isContest ? "4. Итоги конкурса" : "4. Выписка из акта", desc: "Завершение", cls: "" },
      ];
    }
    if (s === "NEED_FIX") {
      return [
        { title: "1. Возврат на доработку", desc: "Требуются правки", cls: "is-alert" },
        { title: "2. Проверка МПИН", desc: "После исправления", cls: "" },
        { title: isContest ? "3. Оценка комиссии" : "3. Согласование акта", desc: "Ожидание", cls: "" },
        { title: isContest ? "4. Итоги конкурса" : "4. Выписка из акта", desc: "Завершение", cls: "" },
      ];
    }
    if (s === "READY_MPIN") {
      return [
        { title: "1. Подана онлайн", desc: "Комплект принят", cls: "is-done" },
        { title: "2. Проверка МПИН", desc: "В отделе промышленности", cls: "is-current" },
        { title: isContest ? "3. Оценка комиссии" : "3. Согласование акта", desc: "Следующий этап", cls: "" },
        { title: isContest ? "4. Итоги конкурса" : "4. Выписка из акта", desc: "Завершение", cls: "" },
      ];
    }
    if (s === "JURY_SCORING" || s === "SENT_SED") {
      return [
        { title: "1. Подана онлайн", desc: "Комплект принят", cls: "is-done" },
        { title: "2. Проверка МПИН", desc: "Пройдена", cls: "is-done" },
        { title: isContest ? "3. Оценка комиссии" : "3. Согласование акта", desc: "В работе", cls: "is-current" },
        { title: isContest ? "4. Итоги конкурса" : "4. Выписка из акта", desc: "Завершение", cls: "" },
      ];
    }
    return [
      { title: "1. Подана онлайн", desc: "Комплект принят", cls: "is-done" },
      { title: "2. Проверка МПИН", desc: "Пройдена", cls: "is-done" },
      { title: isContest ? "3. Оценка комиссии" : "3. Согласование акта", desc: "Завершено", cls: "is-done" },
      { title: isContest ? "4. Протокол утверждён" : "4. Акт подписан", desc: "Выписка готова", cls: "is-done" },
    ];
  }

  // ==========================================================================
  // 4. ПРОФИЛЬ ОРГАНИЗАЦИИ И КВОТА
  // ==========================================================================
  function renderOrgPage() {
    const org = getOrg(currentUser.enterprise_id);
    const rem = Math.max(0, org.annual_award_quota - org.used_quota_current_year);

    document.getElementById("org-v-name").textContent = org.full_name;
    document.getElementById("org-v-inn").textContent = org.inn + " / " + org.ogrn;
    document.getElementById("org-v-okved").textContent = org.okved;
    document.getElementById("org-v-addr").textContent = org.address;
    document.getElementById("org-v-staff").textContent = org.headcount_staff.toLocaleString("ru-RU") + " чел.";
    document.getElementById("org-v-quota").innerHTML =
      currentUser.kind === "PLANT"
        ? "Использовано " + org.used_quota_current_year + " из " + org.annual_award_quota +
          ' <span class="badge ' + (rem > 0 ? "badge-ok" : "badge-err") + '">Доступно: ' + rem + "</span>"
        : "Не применяется (подача на конкурсы профмастерства)";
    document.getElementById("org-v-contact").textContent = org.contact_person;

    const emps = specialists.filter((s) => s.enterprise_id === currentUser.enterprise_id);
    const tbody = document.getElementById("org-emp-tbody");
    tbody.innerHTML = "";
    emps.forEach((s) => {
      const canAward = currentUser.kind === "PLANT" && rem > 0 && s.industry_years >= 15;
      const tr = document.createElement("tr");
      tr.innerHTML =
        "<td><strong>" + s.full_name + "</strong></td>" +
        "<td>" + s.profession + " · " + s.grade + "</td>" +
        '<td class="tabular text-right nowrap">' + String(s.industry_years).replace(".", ",") + " г.</td>" +
        '<td class="tabular text-right">' + s.apprentices_count + "</td>" +
        '<td class="tabular text-right"><strong>' + String(s.rating_total).replace(".", ",") + "</strong></td>" +
        "<td>" + (s.last_award_year ? s.last_award_year + " г." : "Не награждался") + "</td>" +
        '<td class="text-right nowrap"><button type="button" class="link-btn" data-org-apply="' + s.id + '" data-org-flow="' + (canAward ? "AWARD" : "CONTEST") + '">' +
          (canAward ? "Подать на награду →" : "Подать на конкурс →") +
        "</button></td>";
      tbody.appendChild(tr);
    });

    tbody.querySelectorAll("[data-org-apply]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sp = specialists.find((x) => x.id === Number(btn.getAttribute("data-org-apply")));
        const fl = btn.getAttribute("data-org-flow");
        initFreshDraft(sp, fl);
        navigateTo("submit");
      });
    });
  }

  // ==========================================================================
  // 5. ОТРАСЛЕВОЙ РЕЙТИНГ ПРОФЕССИЙ (глазами внешнего заявителя)
  // ==========================================================================
  function renderRatingsPage() {
    const prof = document.getElementById("ext-flt-prof").value;
    const myOrg = getOrg(currentUser.enterprise_id);
    const myRem = Math.max(0, myOrg.annual_award_quota - myOrg.used_quota_current_year);

    const list = specialists
      .filter((s) => s.enterprise_id <= 4 && (!prof || s.profession === prof))
      .sort((a, b) => b.rating_total - a.rating_total);

    const tbody = document.getElementById("ext-ratings-tbody");
    tbody.innerHTML = "";

    list.forEach((sp, idx) => {
      const ent = getOrg(sp.enterprise_id);
      const isMine = sp.enterprise_id === currentUser.enterprise_id;
      const eligible = sp.industry_years >= 15 && (!sp.last_award_year || 2026 - sp.last_award_year >= 3);

      const tr = document.createElement("tr");
      tr.innerHTML =
        '<td class="tabular text-center"><strong>' + (idx + 1) + "</strong></td>" +
        "<td><strong>" + sp.full_name + "</strong>" + (isMine ? ' <span class="badge badge-ai">Наш сотрудник</span>' : "") +
          '<div style="font-size:0.75rem;color:var(--fg-muted);">' + sp.grade + "</div></td>" +
        "<td>" + ent.full_name + "</td>" +
        "<td>" + sp.profession + "</td>" +
        '<td class="tabular text-right">' + String(sp.contest_pts).replace(".", ",") + "</td>" +
        '<td class="tabular text-right nowrap">' + String(sp.industry_years).replace(".", ",") + " г.</td>" +
        '<td class="tabular text-right">' + sp.apprentices_count + "</td>" +
        '<td class="tabular text-right"><strong>' + String(sp.rating_total).replace(".", ",") + "</strong></td>" +
        "<td>" + (eligible
          ? '<span class="badge badge-ok">Рекомендован</span><div style="font-size:0.75rem;color:var(--fg-secondary);margin-top:2px;">' + sp.recommend_award + "</div>"
          : '<span class="badge badge-neutral">В кадровом резерве</span>') +
        "</td>" +
        '<td class="text-right nowrap">' +
          (isMine && currentUser.kind === "PLANT" && eligible && myRem > 0
            ? '<button type="button" class="link-btn" data-rt-apply="' + sp.id + '">Подать на награду →</button>'
            : "—") +
        "</td>";
      tbody.appendChild(tr);
    });

    tbody.querySelectorAll("[data-rt-apply]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sp = specialists.find((x) => x.id === Number(btn.getAttribute("data-rt-apply")));
        initFreshDraft(sp, "AWARD");
        navigateTo("submit");
      });
    });
  }

  function openDocModal(fileObj, opener) {
    lastFocused = opener || document.activeElement;
    activeDocPreview = fileObj;
    document.getElementById("ext-doc-title").textContent = fileObj.name;
    document.getElementById("ext-doc-kind").textContent = fileObj.kind + " · " + fileObj.status;
    document.getElementById("ext-doc-body").textContent =
      fileObj.preview || ("Документ: " + fileObj.name + "\nКатегория: " + fileObj.kind);
    document.getElementById("ext-modal-doc").hidden = false;
    document.querySelector("[data-ext-close-doc]").focus();
  }

  function closeDocModal() {
    document.getElementById("ext-modal-doc").hidden = true;
    activeDocPreview = null;
    if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
  }

  // ==========================================================================
  // ИНИЦИАЛИЗАЦИЯ СОБЫТИЙ
  // ==========================================================================
  document.addEventListener("DOMContentLoaded", () => {
    function completeLogin(foundUser) {
      currentUser = foundUser;
      document.getElementById("ext-login-err").hidden = true;
      if (pendingIntent && pendingIntent.type === "submit") {
        initFreshDraft(null, pendingIntent.flow || null);
        pendingIntent = null;
        navigateTo("submit");
        return;
      }
      if (pendingIntent && pendingIntent.type === "app") {
        const hit = applications.find(
          (a) => a.id === pendingIntent.appId && a.enterprise_id === currentUser.enterprise_id
        );
        pendingIntent = null;
        initFreshDraft(null, null);
        if (hit) {
          navigateTo("app-view", { appId: hit.id });
          return;
        }
      }
      pendingIntent = null;
      initFreshDraft(null, null);
      navigateTo("my-apps");
    }

    document.getElementById("ext-brand-home").addEventListener("click", () => navigateTo("my-apps"));
    document.querySelectorAll("[data-ext-nav]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-ext-nav");
        if (target === "submit" && route.page !== "submit") {
          initFreshDraft(null, null);
        }
        navigateTo(target);
      });
    });

    document.getElementById("ext-btn-new-app").addEventListener("click", () => {
      initFreshDraft(null, null);
      navigateTo("submit");
    });
    document.getElementById("ext-btn-empty-create").addEventListener("click", () => {
      initFreshDraft(null, null);
      navigateTo("submit");
    });
    document.getElementById("ext-sub-back").addEventListener("click", () => navigateTo("my-apps"));
    document.getElementById("ext-view-back").addEventListener("click", () => navigateTo("my-apps"));

    // Выход / Вход / Регистрация
    document.getElementById("ext-btn-logout").addEventListener("click", () => {
      currentUser = null;
      pendingIntent = null;
      document.getElementById("ext-inp-login").value = "";
      document.getElementById("ext-inp-pass").value = "";
      navigateTo("login");
      document.getElementById("ext-inp-login").focus();
    });

    document.querySelectorAll("[data-ext-demo]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lg = btn.getAttribute("data-ext-demo");
        const found = applicantUsers.find((u) => u.login === lg);
        if (found) {
          toast("Вход выполнен: " + found.role_title);
          completeLogin(found);
        }
      });
    });

    document.getElementById("ext-login-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const lg = document.getElementById("ext-inp-login").value.trim();
      const pw = document.getElementById("ext-inp-pass").value;
      const found = applicantUsers.find((u) => u.login === lg && u.pass === pw);
      const err = document.getElementById("ext-login-err");
      if (!found) {
        err.hidden = false;
        err.textContent = "Неверный логин или пароль. Выберите одну из тестовых учётных записей ниже.";
        return;
      }
      completeLogin(found);
    });

    document.getElementById("ext-go-register").addEventListener("click", () => navigateTo("register"));
    document.getElementById("ext-back-login").addEventListener("click", () => navigateTo("login"));

    document.getElementById("ext-register-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const fio = [
        document.getElementById("ext-reg-last").value.trim(),
        document.getElementById("ext-reg-first").value.trim(),
        document.getElementById("ext-reg-patr").value.trim(),
      ].filter(Boolean).join(" ");
      const login = document.getElementById("ext-reg-login").value.trim();
      const orgName = document.getElementById("ext-reg-org").value.trim();
      saveSharedItem(LS_REGS_KEY, {
        id: Date.now(),
        full_name: fio || login,
        login: login,
        org: orgName,
        position: document.getElementById("ext-reg-pos").value.trim() || "Представитель организации",
        requested_role: "HR_PLANT",
        phone: document.getElementById("ext-reg-contact").value.trim(),
        email: "—",
        status: "PENDING",
      });
      toast("Заявка на подключение отправлена на подтверждение в МПИН");
      navigateTo("login");
    });

    // Фильтры «Мои заявки»
    ["ext-flt-search", "ext-flt-flow", "ext-flt-status"].forEach((id) => {
      document.getElementById(id).addEventListener("input", renderMyAppsPage);
      document.getElementById(id).addEventListener("change", renderMyAppsPage);
    });

    // Форма «Подать заявку» — живая предпроверка
    document.getElementById("sub-flow").addEventListener("change", () => {
      syncSubmitFlowFields();
      updateSubmitGate();
    });
    document.getElementById("sub-award-kind").addEventListener("change", updateSubmitGate);
    document.getElementById("sub-part-cat").addEventListener("change", updateSubmitGate);

    document.getElementById("sub-prefill-emp").addEventListener("change", (e) => {
      const id = Number(e.target.value);
      if (!id) {
        clearCandidateFields();
      } else {
        const sp = specialists.find((x) => x.id === id);
        if (sp) applyEmployeePrefill(sp);
      }
      renderSubmitUploadSlots();
      renderSubmitTenureTable();
      updateSubmitGate();
    });

    ["sub-fio", "sub-birth", "sub-prof", "sub-grade", "sub-pos", "sub-apprentices", "sub-last-award", "sub-petition", "sub-merits", "sub-confirm-cb"].forEach((id) => {
      document.getElementById(id).addEventListener("input", updateSubmitGate);
      document.getElementById(id).addEventListener("change", updateSubmitGate);
    });

    // Загрузка файлов в 3 слота
    document.getElementById("inp-slot-tk").addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const org = getOrg(currentUser.enterprise_id);
      const fio = document.getElementById("sub-fio").value.trim() || "Кандидат";
      const prof = document.getElementById("sub-prof").value;
      draftForm.slot_tk = {
        name: f.name,
        kind: "Копия трудовой книжки / СТД-СФР",
        status: "Записи распознаны",
        preview: "КОПИЯ ТРУДОВОЙ КНИЖКИ\nФайл: " + f.name + "\nКандидат: " + fio,
      };
      if (!draftForm.tenure_rows.length) {
        draftForm.tenure_rows = [
          { period: "09.2008 – 12.2026", org: org.full_name, position: prof, kind: "Текущий завод (отраслевой)", years: 18.2 },
        ];
        renderSubmitTenureTable();
      }
      e.target.value = "";
      renderSubmitUploadSlots();
      updateSubmitGate();
      toast("Трудовая книжка прикреплена, периоды стажа заполнены");
    });

    document.getElementById("inp-slot-pet").addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      draftForm.slot_pet = {
        name: f.name,
        kind: "Письмо-ходатайство / заявка",
        status: "Прикреплён",
        preview: "ПРЕДСТАВЛЕНИЕ ЗАЯВИТЕЛЯ\nФайл: " + f.name,
      };
      e.target.value = "";
      renderSubmitUploadSlots();
      updateSubmitGate();
    });

    document.getElementById("inp-slot-pdn").addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      draftForm.slot_pdn = {
        name: f.name,
        kind: "Согласие на обработку ПДн",
        status: "Подписано",
        preview: "СОГЛАСИЕ НА ОБРАБОТКУ ПЕРСОНАЛЬНЫХ ДАННЫХ\nФайл: " + f.name,
      };
      e.target.value = "";
      renderSubmitUploadSlots();
      updateSubmitGate();
    });

    document.getElementById("btn-view-slot-tk").addEventListener("click", (e) => {
      if (draftForm.slot_tk) openDocModal(draftForm.slot_tk, e.currentTarget);
    });
    document.getElementById("btn-view-slot-pet").addEventListener("click", (e) => {
      if (draftForm.slot_pet) openDocModal(draftForm.slot_pet, e.currentTarget);
    });
    document.getElementById("btn-view-slot-pdn").addEventListener("click", (e) => {
      if (draftForm.slot_pdn) openDocModal(draftForm.slot_pdn, e.currentTarget);
    });

    document.getElementById("btn-sub-add-tenure").addEventListener("click", () => {
      const org = getOrg(currentUser.enterprise_id);
      draftForm.tenure_rows.push({
        period: "01.2021 – 12.2026",
        org: org.full_name,
        position: document.getElementById("sub-prof").value,
        kind: "Текущий завод (отраслевой)",
        years: 5.0,
      });
      renderSubmitTenureTable();
      updateSubmitGate();
    });

    // Сохранение черновика
    document.getElementById("btn-save-draft").addEventListener("click", () => {
      const appObj = buildAppFromForm("DRAFT");
      applications = applications.filter((a) => a.id !== appObj.id);
      applications.unshift(appObj);
      toast("Черновик " + appObj.id + " сохранён в личном кабинете");
      navigateTo("app-view", { appId: appObj.id });
    });

    // Отправка чистой заявки во внутренний контур МПИН
    document.getElementById("ext-submit-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const gate = evaluateDraftGate();
      if (!gate.ok) {
        updateSubmitGate();
        return;
      }
      const targetSt = document.getElementById("sub-flow").value === "CONTEST" ? "READY_MPIN" : "READY_MPIN";
      const appObj = buildAppFromForm(targetSt);
      applications = applications.filter((a) => a.id !== appObj.id);
      applications.unshift(appObj);

      if (appObj.flow === "AWARD" && !editingDraftId) {
        const org = getOrg(currentUser.enterprise_id);
        org.used_quota_current_year = Math.min(org.annual_award_quota, org.used_quota_current_year + 1);
      }

      // Передаём заявку в очередь внутреннего контура МПИН
      saveSharedItem(LS_APPS_KEY, appObj);

      toast("Заявка " + appObj.id + " отправлена в МПИН Липецкой области");
      navigateTo("app-view", { appId: appObj.id });
    });

    // Действия на карточке поданной заявки
    document.getElementById("ext-btn-edit-rework").addEventListener("click", () => {
      const app = applications.find((x) => x.id === route.appId);
      if (!app) return;
      editingDraftId = app.id;
      document.getElementById("sub-flow").value = app.flow;
      document.getElementById("sub-fio").value = app.fio;
      document.getElementById("sub-prof").value = app.profession;
      document.getElementById("sub-grade").value = app.grade;
      document.getElementById("sub-pos").value = app.profession + " (" + app.grade + ")";
      document.getElementById("sub-petition").value = app.petition_number;
      document.getElementById("sub-merits").value = app.merits_text;
      draftForm.tenure_rows = app.tenure_rows.map((r) => Object.assign({}, r));
      draftForm.slot_tk = app.files[0] || { name: "Трудовая_книжка.pdf", kind: "Копия трудовой книжки", status: "Прикреплён" };
      draftForm.slot_pet = app.files[1] || { name: "Представление.pdf", kind: "Ходатайство", status: "Прикреплён" };
      draftForm.slot_pdn = app.files[2] || { name: "Согласие_ПДн.pdf", kind: "Согласие ПДн", status: "Подписано" };
      navigateTo("submit");
    });

    document.getElementById("ext-inp-add-doc").addEventListener("change", (e) => {
      const files = Array.from(e.target.files || []);
      const app = applications.find((x) => x.id === route.appId);
      if (!app || !files.length) return;
      files.forEach((f) => {
        app.files.push({
          id: "af" + Date.now() + Math.random().toString(16).slice(2, 5),
          name: f.name,
          kind: "Дополнительный документ",
          status: "Загружен заявителем",
          preview: "ДОПОЛНИТЕЛЬНЫЙ ДОКУМЕНТ\nФайл: " + f.name,
        });
      });
      e.target.value = "";
      toast("Документ прикреплён к заявке");
      renderAppViewPage();
    });

    document.getElementById("ext-btn-resubmit").addEventListener("click", () => {
      const app = applications.find((x) => x.id === route.appId);
      if (!app) return;
      app.status = "READY_MPIN";
      app.rework_comment = "";
      saveSharedItem(LS_APPS_KEY, app);
      toast("Заявка " + app.id + " отправлена в МПИН");
      renderAppViewPage();
    });

    document.getElementById("ext-btn-dl-extract").addEventListener("click", () => {
      const app = applications.find((x) => x.id === route.appId);
      if (!app) return;
      const org = getOrg(app.enterprise_id);
      const txt =
        "ВЫПИСКА ИЗ ПРАВОВОГО АКТА О НАГРАЖДЕНИИ\n" +
        "Министерство промышленности, инвестиций и науки Липецкой области\n" +
        "=================================================================\n" +
        "Заявка:         " + app.id + " (" + app.reg_no + ")\n" +
        "Правовой акт:   " + (app.legal_act || "Распоряжение Губернатора ЛО") + "\n" +
        "Награждённый:   " + app.fio + "\n" +
        "Организация:    " + org.full_name + "\n" +
        "Профессия:      " + app.profession + " (" + app.grade + ")\n" +
        "Вид награды:    " + app.award_or_nomination + "\n";
      downloadTextFile("Vypiska_" + app.id + ".txt", txt);
      toast("Выписка по заявке " + app.id + " скачана");
    });

    document.getElementById("ext-flt-prof").addEventListener("change", renderRatingsPage);

    // Модалка документа
    document.querySelectorAll("[data-ext-close-doc]").forEach((b) => b.addEventListener("click", closeDocModal));
    document.getElementById("ext-modal-doc").addEventListener("click", (e) => {
      if (e.target.id === "ext-modal-doc") closeDocModal();
    });
    document.getElementById("ext-btn-dl-doc").addEventListener("click", () => {
      if (!activeDocPreview) return;
      const base = activeDocPreview.name.replace(/\.[^.]+$/, "");
      downloadTextFile(base + ".txt", document.getElementById("ext-doc-body").textContent);
      toast("Копия документа скачана");
    });

    // Обратная связь
    const fab = document.getElementById("ext-complaint-fab");
    const pop = document.getElementById("ext-complaint-popover");
    fab.addEventListener("click", () => {
      pop.hidden = !pop.hidden;
      document.getElementById("ext-cmp-sent").hidden = true;
      document.getElementById("ext-cmp-form").hidden = false;
      if (!pop.hidden) document.getElementById("ext-cmp-text").focus();
    });
    document.getElementById("ext-cmp-close").addEventListener("click", () => { pop.hidden = true; });
    document.getElementById("ext-cmp-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const txt = document.getElementById("ext-cmp-text").value.trim();
      if (txt.length < 5) {
        document.getElementById("ext-cmp-err").textContent = "Опишите вопрос подробнее (минимум 5 символов)";
        return;
      }
      document.getElementById("ext-cmp-err").textContent = "";
      document.getElementById("ext-cmp-text").value = "";
      document.getElementById("ext-cmp-form").hidden = true;
      document.getElementById("ext-cmp-sent").hidden = false;
      toast("Обращение отправлено");
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (!document.getElementById("ext-modal-doc").hidden) closeDocModal();
        if (!pop.hidden) pop.hidden = true;
      }
    });

    function applyInitialHash() {
      const h = (window.location.hash || "").replace(/^#/, "").trim();
      if (h === "register") {
        route = { page: "register", appId: null };
        syncShell();
        return;
      }
      if (h === "submit" || h === "submit-award") {
        pendingIntent = { type: "submit", flow: "AWARD" };
      } else if (h === "submit-contest") {
        pendingIntent = { type: "submit", flow: "CONTEST" };
      } else if (h.startsWith("role=")) {
        const lg = decodeURIComponent(h.slice(5));
        document.getElementById("ext-inp-login").value = lg;
        document.getElementById("ext-inp-pass").value = "";
      } else if (h.startsWith("app=")) {
        pendingIntent = { type: "app", appId: decodeURIComponent(h.slice(4)) };
      }

      if (currentUser) {
        completeLogin(currentUser);
      } else {
        route = { page: "login", appId: null };
        syncShell();
      }
    }

    window.addEventListener("hashchange", applyInitialHash);
    applyInitialHash();
  });
})();
