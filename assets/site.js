/* ==========================================================================
   Мастерство 48 — Логика публичного сайта-портала
   ========================================================================== */

(function () {
  "use strict";

  const LS_APPS_KEY = "masterstvo48_shared_apps_v1";

  const publicStatusIndex = [
    { id: "REQ-2026-0418", reg_no: "НГ-12/26", stage: "На рассмотрении", ok: true },
    { id: "REQ-2026-0417", reg_no: "ПН-12/26", stage: "На рассмотрении", ok: true },
    { id: "REQ-2026-0415", reg_no: "ЛПП-12/26", stage: "Оценка конкурсной комиссии", ok: true },
    { id: "REQ-2026-0411", reg_no: "ПН-11/26", stage: "Правовой акт подписан · Выписка готова в личном кабинете", ok: true },
    { id: "REQ-2026-0412", reg_no: "НГ-11/26", stage: "Возвращена на доработку", ok: false },
  ];

  try {
    const saved = JSON.parse(window.localStorage.getItem(LS_APPS_KEY) || "[]");
    saved.forEach((a) => {
      if (!publicStatusIndex.some((x) => x.id === a.id)) {
        publicStatusIndex.unshift({
          id: a.id,
          reg_no: a.reg_no || "НГ-26",
          stage: "Принята к рассмотрению",
          ok: true,
        });
      }
    });
  } catch (_) {
    // Игнорируем ограничения хранилища
  }

  const contestNominations = [
    {
      title: "Операторы станков с ЧПУ",
      venue: "ПАО «НЛМК» · Липецкий металлургический колледж",
      participants: "Предприятия, студенты СПО, ИП",
      deadline: "до 25.12.2026",
      code: "OPEN",
      status_lbl: "Приём заявок открыт",
    },
    {
      title: "Электрогазосварщики",
      venue: "АО «Энергия» · Елецкий колледж экономики, промышленности и отраслевых технологий",
      participants: "Предприятия, студенты СПО, ИП и самозанятые",
      deadline: "до 25.12.2026",
      code: "OPEN",
      status_lbl: "Приём заявок открыт",
    },
    {
      title: "Токари-универсалы",
      venue: "ЛГТУ · Учебно-производственные мастерские",
      participants: "Предприятия, студенты СПО, ИП",
      deadline: "до 22.12.2026",
      code: "OPEN",
      status_lbl: "Приём заявок открыт",
    },
    {
      title: "Слесари КИПиА",
      venue: "ОЭЗ ППТ «Липецк» · Грязинский технический колледж",
      participants: "Предприятия, студенты СПО",
      deadline: "приём завершён",
      code: "JURY",
      status_lbl: "Идёт оценка комиссии",
    },
    {
      title: "Электромонтеры по ремонту и обслуживанию электрооборудования",
      venue: "Липецкий политехнический техникум",
      participants: "Предприятия, студенты СПО, ИП",
      deadline: "до 28.12.2026",
      code: "OPEN",
      status_lbl: "Приём заявок открыт",
    },
  ];

  const publicRating = [
    { fio: "Ковалёва Елена Сергеевна", org: "АО «Энергия»", prof: "Электрогазосварщики", grade: "6 разряд · Наставник", order: 1 },
    { fio: "Соколов Виктор Андреевич", org: "ПАО «НЛМК»", prof: "Операторы станков с ЧПУ", grade: "6 разряд · Наставник", order: 2 },
    { fio: "Лукин Сергей Петрович", org: "ПАО «НЛМК»", prof: "Электрогазосварщики", grade: "6 разряд · Наставник", order: 3 },
    { fio: "Чернышёв Дмитрий Олегович", org: "ООО «Генборг» (ОЭЗ ППТ «Липецк»)", prof: "Операторы станков с ЧПУ", grade: "6 разряд · Наставник", order: 4 },
    { fio: "Беляев Павел Романович", org: "ПАО «НЛМК»", prof: "Слесари КИПиА", grade: "5 разряд", order: 5 },
    { fio: "Морозов Артём Игоревич", org: "ООО «Лебедянский машиностроительный завод»", prof: "Токари-универсалы", grade: "4 разряд", order: 6 },
  ];

  const normDocs = [
    {
      id: "nd1",
      title: "Порядок представления к региональным наградам и поощрениям работников промышленности",
      sub: "Нормативы отраслевого стажа, расчёт годовых квот предприятий и перечень документов",
      content:
        "ОСНОВНЫЕ ТРЕБОВАНИЯ К НАГРАДНЫМ МАТЕРИАЛАМ\n" +
        "=============================================================\n" +
        "1. Субъекты подачи: кадровые службы промышленных предприятий Липецкой области (юридические лица).\n" +
        "2. Требования к отраслевому стажу:\n" +
        "   — Почётная грамота Губернатора ЛО, знак отличия «Почётный наставник», знак «Во славу земли Липецкой»: не менее 15 лет;\n" +
        "   — Благодарность Губернатора ЛО: не менее 10 лет;\n" +
        "   — Благодарственное письмо Правительства ЛО: не менее 5 лет.\n" +
        "3. Периодичность: не ранее чем через 3 года после предыдущего регионального поощрения.\n" +
        "4. Обязательный электронный комплект: письмо-ходатайство руководителя, копия трудовой книжки (или выписка СТД-СФР), согласие на обработку персональных данных.",
    },
    {
      id: "nd2",
      title: "Положение об организации областных публичных конкурсов «Лучший по профессии»",
      sub: "Категории участников, порядок проведения теоретического и практического этапов, премирование",
      content:
        "ПОЛОЖЕНИЕ О КОНКУРСЕ «ЛУЧШИЙ ПО ПРОФЕССИИ»\n" +
        "=============================================================\n" +
        "1. Организатор: Министерство промышленности, инвестиций и науки Липецкой области совместно с профильными учреждениями СПО и промышленными предприятиями.\n" +
        "2. Участники: работники промышленных предприятий, индивидуальные предприниматели, самозанятые граждане и студенты выпускных курсов профессиональных образовательных организаций.\n" +
        "3. Оценка: теоретическое тестирование (30%), практическое производственное задание (50%), производственное портфолио и наставничество (20%).\n" +
        "4. Победители и призёры награждаются дипломами и денежными премиями, а также включаются в отраслевой рейтинг специалистов региона.",
    },
    {
      id: "nd3",
      title: "Типовая форма согласия кандидата на обработку персональных данных",
      sub: "Бланк для прикрепления в личном кабинете заявителя",
      content:
        "СОГЛАСИЕ НА ОБРАБОТКУ ПЕРСОНАЛЬНЫХ ДАННЫХ\n" +
        "=============================================================\n" +
        "Я, ___________________________________________________________,\n" +
        "проживающий(ая) по адресу: ____________________________________,\n" +
        "даю согласие Министерству промышленности, инвестиций и науки Липецкой области\n" +
        "на обработку моих персональных данных (ФИО, дата рождения, сведения о трудовой\n" +
        "деятельности, квалификации, профессиональных достижениях и наградах)\n" +
        "в целях рассмотрения наградных материалов / участия в областном конкурсе\n" +
        "«Лучший по профессии» и ведения реестра награждённых.\n\n" +
        "Дата: «___» _____________ 2026 г.        Подпись: _______________",
    },
  ];

  let activeDoc = null;
  let lastFocused = null;

  function renderStatusCheck(query) {
    const q = (query || "").trim().toUpperCase();
    const box = document.getElementById("status-check-result");
    if (!q) {
      box.hidden = false;
      box.className = "notice notice-warn";
      box.textContent = "Введите номер заявки.";
      return;
    }
    const hit = publicStatusIndex.find(
      (x) => x.id.toUpperCase() === q || x.reg_no.toUpperCase() === q
    );
    box.hidden = false;
    if (!hit) {
      box.className = "notice notice-err";
      box.textContent = "Заявка с указанным номером не найдена.";
      return;
    }
    box.className = "notice " + (hit.ok ? "notice-ok" : "notice-err");
    box.innerHTML =
      "<div>" + hit.stage + "</div>" +
      '<div style="margin-top:4px;"><a href="Макет_Внешний_кабинет_Мастерство48.html#app=' + encodeURIComponent(hit.id) + '" style="color:inherit;font-weight:600;">Войти в личный кабинет →</a></div>';
  }

  function renderContests() {
    const flt = document.getElementById("site-flt-contest").value;
    const list = contestNominations.filter((c) => !flt || c.code === flt);
    const tbody = document.getElementById("site-contests-tbody");
    tbody.innerHTML = "";

    list.forEach((c) => {
      const isOpen = c.code === "OPEN";
      const tr = document.createElement("tr");
      tr.innerHTML =
        "<td><strong>" + c.title + "</strong></td>" +
        "<td>" + c.venue + "</td>" +
        "<td>" + c.participants + "</td>" +
        '<td class="tabular nowrap">' + c.deadline + "</td>" +
        '<td><span class="badge ' + (isOpen ? "badge-ok" : "badge-info") + '">' + c.status_lbl + "</span></td>" +
        '<td class="nowrap">' +
          (isOpen
            ? '<a href="Макет_Внешний_кабинет_Мастерство48.html#submit-contest" class="link-btn" style="text-decoration:none;padding-left:0;">Подать заявку →</a>'
            : '<span style="color:var(--fg-muted);font-size:0.8125rem;">Приём закрыт</span>') +
        "</td>";
      tbody.appendChild(tr);
    });
  }

  function renderRating() {
    const prof = document.getElementById("site-flt-prof").value;
    const list = publicRating
      .filter((r) => !prof || r.prof === prof)
      .sort((a, b) => a.order - b.order);

    const tbody = document.getElementById("site-rating-tbody");
    tbody.innerHTML = "";
    list.forEach((r, idx) => {
      const tr = document.createElement("tr");
      tr.innerHTML =
        '<td class="tabular text-center"><strong>' + (idx + 1) + "</strong></td>" +
        "<td><strong>" + r.fio + "</strong></td>" +
        "<td>" + r.org + "</td>" +
        "<td>" + r.prof + " · " + r.grade + "</td>";
      tbody.appendChild(tr);
    });
  }

  function renderNormDocs() {
    const wrap = document.getElementById("site-docs-list");
    wrap.innerHTML = "";
    normDocs.forEach((d) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "doc-row-link";
      btn.setAttribute("data-site-doc", d.id);
      btn.innerHTML =
        '<div><div class="doc-row-title">' + d.title + '</div><div style="font-size:0.75rem;color:var(--fg-muted);margin-top:2px;">' + d.sub + "</div></div>" +
        '<span style="font-size:0.8125rem;font-weight:600;color:var(--brand-600);white-space:nowrap;">Открыть →</span>';
      btn.addEventListener("click", () => openDocModal(d, btn));
      wrap.appendChild(btn);
    });
  }

  function openDocModal(doc, opener) {
    lastFocused = opener || document.activeElement;
    activeDoc = doc;
    document.getElementById("site-doc-title").textContent = doc.title;
    document.getElementById("site-doc-sub").textContent = doc.sub;
    document.getElementById("site-doc-body").textContent = doc.content;
    document.getElementById("site-modal-doc").hidden = false;
    document.querySelector("[data-site-close-doc]").focus();
  }

  function closeDocModal() {
    document.getElementById("site-modal-doc").hidden = true;
    activeDoc = null;
    if (lastFocused && typeof lastFocused.focus === "function") lastFocused.focus();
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

  function focusStatusCheck() {
    if ((window.location.hash || "") === "#check-status") {
      const inp = document.getElementById("inp-check-no");
      if (inp) inp.focus({ preventScroll: false });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderContests();
    renderRating();
    renderNormDocs();

    document.getElementById("status-check-form").addEventListener("submit", (e) => {
      e.preventDefault();
      renderStatusCheck(document.getElementById("inp-check-no").value);
    });
    window.addEventListener("hashchange", focusStatusCheck);
    focusStatusCheck();

    document.getElementById("site-flt-contest").addEventListener("change", renderContests);
    document.getElementById("site-flt-prof").addEventListener("change", renderRating);

    document.querySelectorAll("[data-site-close-doc]").forEach((b) => b.addEventListener("click", closeDocModal));
    document.getElementById("site-modal-doc").addEventListener("click", (e) => {
      if (e.target.id === "site-modal-doc") closeDocModal();
    });
    document.getElementById("site-btn-dl-doc").addEventListener("click", () => {
      if (!activeDoc) return;
      downloadTextFile("Dokument_" + activeDoc.id + ".txt", activeDoc.content);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !document.getElementById("site-modal-doc").hidden) {
        closeDocModal();
      }
    });
  });
})();
