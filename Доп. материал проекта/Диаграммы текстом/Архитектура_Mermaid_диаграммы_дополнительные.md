# Полный комплект архитектурных диаграмм (Mermaid)
**Система:** Единая ИС кадрового престижа, профконкурсов и наград промышленности МПИН Липецкой области


---

## 1. Системная архитектура: Собственная Единая БД vs Внешние системы
Показывает, почему ядром выступает собственная база данных МПИН в региональном ЦОД, как разделены классические модули и 3 ИИ-агента, и как устроена интеграция с «чужими» системами без блокирующих зависимостей на старте.

```mermaid
flowchart TD
    subgraph Users["Ролевые пользователи (Единый веб-вход)"]
        U_HR["Кадровая служба завода / ИП / СПО"]
        U_MPIN["Специалист и руководство МПИН ЛО"]
        U_JURY["Члены конкурсной комиссии и эксперты СУЗов"]
        U_GS["Согласующий Управления госслужбы ЛО"]
    end

    subgraph CoreApp["Ядро Единой ИС МПИН (Бизнес-модули — классический код)"]
        M_AUTH["1. Модуль авторизации, ролей и профилей"]
        M_FORM["2. Единое окно онлайн-подачи и формальный шлюз"]
        M_AWARD["3. Модуль наград: квоты, интервалы, шаблоны, выписки"]
        M_CONT["4. Модуль конкурсов, жюри и Рейтинга по профессиям"]
        M_MON["6. Модуль SLA-мониторинга и отраслевых дашбордов"]
    end

    subgraph OwnData["Собственное ядро хранения МПИН (ЦОД ЛО, 152-ФЗ)"]
        DB[("Единая БД PostgreSQL: Заводы, Паспорта кадров, Конкурсы, Рейтинги профессий, Реестр наград")]
        S3[("Объектное хранилище S3: Сканы трудовых книжек, СТД-СФР, приказы, печатные формы")]
    end

    subgraph AILayer["Контур прикладных ИИ-агентов (LangGraph + LangChain, локальный контур 152-ФЗ)"]
        AI1["ИИ-Агент 1 (п.5.1, LangGraph StateGraph): OCR + сверка цехов + Python-tool точного стажа"]
        AI3["ИИ-Агент 3 (п.5.3, LangChain LCEL): Pydantic-генератор резюме кандидата (5-7 строк)"]
        AI4["ИИ-Агент 4 (п.5.4, LangChain Analytics): Сводки кадровых трендов по VIEW БД"]
    end

    subgraph ExtStage1["Внешний контур — Этап 1 (Старт без внешних блокеров)"]
        EXT_EGRUL["Открытый справочник ЕГРЮЛ / ФНС (реквизиты завода по ИНН)"]
        EXT_SED_PKG["СЭД ДЕЛО: пакетная выгрузка архива документов + XML/JSON карточки"]
        EXT_STD["Файлы выписок СТД-СФР / сканы бумажных трудовых от завода"]
    end

    subgraph ExtStage2["Внешний контур — Этап 2 (Шины развития после запуска ядра)"]
        EXT_ESIA["Региональный шлюз ЕСИА (Госуслуги юрлиц)"]
        EXT_SED_API["Прямой API-коннектор СЭД ДЕЛО (МПИН и УпрГосслужбы)"]
        EXT_EKG["Витрина ЭКГ-рейтинга предприятий (отдача индекса кадров по API)"]
    end

    U_HR --> M_AUTH
    U_MPIN --> M_AUTH
    U_JURY --> M_AUTH
    U_GS --> M_AUTH

    M_AUTH --> M_FORM
    M_AUTH --> M_AWARD
    M_AUTH --> M_CONT
    M_AUTH --> M_MON

    M_FORM --> DB
    DB --> M_FORM
    M_FORM --> S3
    M_AWARD --> DB
    DB --> M_AWARD
    M_CONT --> DB
    DB --> M_CONT
    M_MON --> DB

    S3 --> AI1
    AI1 --> DB
    DB --> AI3
    AI3 --> M_AWARD
    AI3 --> M_CONT
    DB --> AI4
    AI4 --> M_MON

    EXT_EGRUL -.-> M_FORM
    EXT_STD -.-> M_FORM
    M_AWARD ==> EXT_SED_PKG

    EXT_ESIA -.-> M_AUTH
    M_AWARD -.-> EXT_SED_API
    EXT_SED_API -.-> M_AWARD
    DB -.-> EXT_EKG
```

---

## 2. ER-диаграмма модели данных собственной Единой БД
Доказывает необходимость единой собственной базы: паспорт специалиста, штатная квота завода, результаты конкурсов, сквозной рейтинг по профессии и история наград жестко связаны между собой.

```mermaid
erDiagram
    ENTERPRISE ||--o{ SPECIALIST : "работодатель"
    ENTERPRISE ||--o{ AWARD_APPLICATION : "подает_ходатайство"
    ENTERPRISE ||--o{ CONTEST_ENTRY : "выдвигает_участника"
    PROFESSION ||--o{ SPECIALIST : "основная_профессия"
    PROFESSION ||--o{ CONTEST_NOMINATION : "номинация_года"
    PROFESSION ||--o{ PROFESSION_RATING : "ранжирование"
    SPECIALIST ||--o{ WORK_TENURE_OCR : "подтвержденный_стаж"
    SPECIALIST ||--o{ CONTEST_ENTRY : "участвует"
    SPECIALIST ||--o| PROFESSION_RATING : "позиция_в_рейтинге"
    SPECIALIST ||--o{ AWARD_APPLICATION : "кандидат"
    SPECIALIST ||--o{ AWARD_REGISTRY : "получил_награду"
    CONTEST_NOMINATION ||--o{ CONTEST_ENTRY : "включает_заявки"
    CONTEST_ENTRY ||--o{ JURY_SCORE : "оценивается_жюри"
    CONTEST_ENTRY ||--o| AI_CANDIDATE_BRIEF : "выжимка_жюри"
    AWARD_APPLICATION ||--o| AI_CANDIDATE_BRIEF : "выжимка_МПИН"
    AWARD_APPLICATION ||--o| AWARD_REGISTRY : "завершается_актом"

    ENTERPRISE {
        int id PK
        string inn
        string ogrn
        string full_name
        string industry_okved
        int headcount_staff
        int annual_award_quota
        int used_quota_current_year
    }

    SPECIALIST {
        int id PK
        int enterprise_id FK
        int profession_id FK
        string full_name
        date birth_date
        int qualification_grade
        boolean is_mentor
        int apprentices_count
    }

    PROFESSION {
        int id PK
        string code_prof
        string title
        string industry_group
    }

    WORK_TENURE_OCR {
        int id PK
        int specialist_id FK
        decimal total_years
        decimal industry_years
        decimal current_plant_years
        string source_scan_s3_key
        boolean verified_by_ai1
    }

    CONTEST_NOMINATION {
        int id PK
        int profession_id FK
        int contest_year
        decimal weight_theory
        decimal weight_practice
        decimal weight_portfolio
    }

    CONTEST_ENTRY {
        int id PK
        int nomination_id FK
        int specialist_id FK
        int enterprise_id FK
        string status
        decimal final_score
        int place_rank
    }

    JURY_SCORE {
        int id PK
        int contest_entry_id FK
        int jury_user_id
        decimal theory_pts
        decimal practice_pts
        decimal portfolio_pts
    }

    PROFESSION_RATING {
        int id PK
        int profession_id FK
        int specialist_id FK
        decimal contest_index
        decimal tenure_grade_index
        decimal mentorship_index
        decimal total_rating_score
        boolean recommended_for_award
    }

    AWARD_APPLICATION {
        int id PK
        int specialist_id FK
        int enterprise_id FK
        string award_type
        string status
        boolean quota_ok
        boolean interval_ok
        boolean tenure_ok
        string sed_delo_package_id
    }

    AI_CANDIDATE_BRIEF {
        int id PK
        int target_entry_id
        string summary_5_lines
        string traffic_light_flags
        date generated_at
    }

    AWARD_REGISTRY {
        int id PK
        int specialist_id FK
        int application_id FK
        string award_type
        string legal_act_number
        date legal_act_date
        string extract_file_s3_key
    }
```

---

## 3. Механика сквозного «Рейтинга по каждой профессии» и сцепка Конкурс ➔ Награда
Показывает, как внутри Единой ИС результаты конкурсов «Лучший по профессии» (*стр. 81*) формируют отраслевой рейтинг по каждой профессии и автоматически подпитывают процесс региональных наград (*стр. 155*).

```mermaid
flowchart LR
    subgraph Inputs["Объективные данные в Единой БД"]
        I1["Баллы жюри конкурса: теория + практика (п.4.2)"]
        I2["Подтвержденный стаж от ИИ-Агента 1 и разряд (п.5.1, 1.3)"]
        I3["Производственные достижения и рацпредложения (п.1.3)"]
        I4["Наставничество и число подготовленных учеников (п.1.3)"]
    end

    subgraph Engine["Ядро расчета рейтинга (п.4.3)"]
        CALC["Формула индекса мастерства внутри профессии"]
        R_WELD["Рейтинг: Электрогазосварщики"]
        R_CNC["Рейтинг: Операторы станков с ЧПУ"]
        R_TURN["Рейтинг: Токари и фрезеровщики"]
        R_ELEC["Рейтинг: Электромонтеры и слесари"]
    end

    subgraph Outputs["Прикладной выход и эмерджентность"]
        OUT_DASH["Отраслевая витрина лучших кадров региона + сводка ИИ-Агента 4"]
        OUT_TRIG["Автотриггер (п.4.4): Топ рейтинга + соблюдены стаж и квота завода"]
        OUT_AWARD["Предзаполненная карточка на региональную награду / Почетный наставник (стр. 155)"]
    end

    I1 --> CALC
    I2 --> CALC
    I3 --> CALC
    I4 --> CALC

    CALC --> R_WELD
    CALC --> R_CNC
    CALC --> R_TURN
    CALC --> R_ELEC

    R_WELD --> OUT_DASH
    R_CNC --> OUT_DASH
    R_TURN --> OUT_DASH
    R_ELEC --> OUT_DASH

    R_WELD --> OUT_TRIG
    R_CNC --> OUT_TRIG
    R_TURN --> OUT_TRIG
    R_ELEC --> OUT_TRIG

    OUT_TRIG --> OUT_AWARD
```

---

## 4. Диаграмма последовательности: работа модулей, Единой БД, ИИ-агентов (1, 3, 4) и СЭД «ДЕЛО»
Показывает технический обмен запросами между кабинетом завода, бэкендом, собственной БД, ИИ-агентами и шлюзом СЭД «ДЕЛО».

```mermaid
sequenceDiagram
    autonumber
    actor HR as Кадровик завода
    participant Web as Веб-портал ИС
    participant API as Бэкенд (Правила и Квоты)
    participant DB as Единая БД + S3
    participant AI1 as ИИ-Агент 1 (LangGraph Стаж)
    participant AI3 as ИИ-Агент 3 (LangChain Резюме)
    actor MPIN as Специалист МПИН
    participant SED as Шлюз СЭД ДЕЛО / УпрГосслужбы
    participant AI4 as ИИ-Агент 4 (LangChain Аналитика)

    HR->>Web: Вход в кабинет, ввод ИНН и выбор потока (Награда / Конкурс)
    Web->>API: Запрос профиля завода и доступной квоты
    API->>DB: Проверка штата, квоты года и истории прошлых наград ФИО
    DB-->>Web: Автоподстановка реквизитов + остаток квоты завода

    HR->>Web: Заполнение анкеты + загрузка скана трудовой книжки / СТД-СФР
    Web->>DB: Сохранение черновика и скана в S3
    API->>AI1: Запуск распознавания трудовой книжки и сверки с анкетой
    AI1->>DB: Запись периодов работы (общий, отраслевой, заводской стаж)
    AI1-->>Web: Результат предпроверки стажа и формальных правил ДО отправки

    alt Найдена формальная ошибка, нехватка стажа или превышена квота
        Web-->>HR: Подсветка проблемы на экране для исправления черновика
    else Все формальные критерии выполнены
        HR->>API: Отправка чистого пакета в МПИН
        API->>AI3: Запрос на генерацию краткой выжимки досье
        AI3->>DB: Чтение анкеты, стажа, баллов конкурса и истории наград
        AI3->>DB: Сохранение резюме (5-7 строк + светофор проверок)
    end

    MPIN->>Web: Открытие очереди заявок и карточки со светофором и ИИ-резюме
    MPIN->>API: Подтверждение верификации в 1 клик
    API->>DB: Автогенерация представления / протокола комиссии по шаблону
    API->>SED: Выгрузка готового пакета (PDF/DOCX + метаданные) для УпрГосслужбы
    SED-->>API: Ввод/получение номера и даты подписанного правового акта
    API->>DB: Запись в Цифровой реестр наград, автовыписка заводу, пересчет Рейтинга профессии
    DB->>AI4: Агрегированный срез данных по профессиям и предприятиям
    AI4-->>Web: Аналитическая сводка трендов на дашборд руководства МПИН
```

---

## 5. Диаграмма состояний карточек в Единой БД (Конкурс + Рейтинг + Награда)
Показывает жизненный цикл записей внутри базы данных и бесшовный переход лидера профессионального рейтинга в наградной контур.

```mermaid
stateDiagram-v2
    [*] --> Draft : Создание заявки заводом / СПО

    state "Черновик в кабинете заявителя" as Draft
    state "Автопроверка БД (квоты, поля) + ИИ-Агент 1 (стаж)" as PreCheck
    state "Требуется правка заявителем ДО отправки" as NeedFix
    state "Ожидает верификации в МПИН (готово резюме ИИ-Агента 3)" as ReadyMPIN

    Draft --> PreCheck : Загрузка сканов и анкеты
    PreCheck --> NeedFix : Превышена квота / ошибка в стаже или полях
    NeedFix --> PreCheck : Исправление черновика

    PreCheck --> ReadyMPIN : Пакет чистый (отправлен в МПИН)

    state "Ветка А — Конкурс Лучший по профессии (стр. 81)" as ContestFlow
    state ContestFlow {
        state "Допущен к этапам конкурса" as Admitted
        state "Оценка жюри и СУЗов (электронный лист)" as JuryScoring
        state "Протокол комиссии и премия сформированы" as ContestDone
        Admitted --> JuryScoring : Проведение этапов
        JuryScoring --> ContestDone : Автоподсчет баллов
    }

    state "Обновление Сквозного рейтинга по профессии (п. 4.3)" as RatingHub
    state "Авторекомендация лидера и наставника к награде (п. 4.4)" as AwardRec

    state "Ветка Б — Региональная награда (стр. 155)" as AwardFlow
    state AwardFlow {
        state "Одобрено МПИН, пакет выгружен в СЭД ДЕЛО" as SentSED
        state "На согласовании в УпрГосслужбы ЛО" as CivilService
        state "Правовой акт подписан, автовыписка и запись в Реестр" as AwardDone
        SentSED --> CivilService : Передача комплекта
        CivilService --> AwardDone : Фиксация реквизитов акта
    }

    ReadyMPIN --> Admitted : Траектория Конкурс
    ReadyMPIN --> SentSED : Траектория Награда
    ReadyMPIN --> NeedFix : Возврат специалистом МПИН на доработку

    ContestDone --> RatingHub : Зачет баллов конкурса
    RatingHub --> AwardRec : Выход в Топ профессии
    AwardRec --> Draft : Предзаполнение карточки награды в 1 клик
    AwardDone --> RatingHub : Учет полученной награды в паспорте специалиста
    AwardDone --> [*]
```

---

## 6. Разделение зон ответственности: Классический код БД vs 3 ИИ-агента vs Человек
Демонстрирует прагматичный подход: ИИ не используется там, где нужна строгая арифметика закона и справочников, и не принимает юридических решений за госслужащего.

```mermaid
flowchart TD
    subgraph Classic["1. Жесткая автоматика и SQL-правила БД (100% точность, 0 галлюцинаций)"]
        C1["Проверка ИНН по ЕГРЮЛ, полноты полей, согласий ПДн и дедлайнов"]
        C2["Формульный расчет годовой наградной квоты от штата завода"]
        C3["Проверка межмедального интервала ФИО по цифровому реестру наград"]
        C4["Суммирование баллов жюри, расчет Рейтинга по профессиям, генерация DOCX/PDF"]
    end

    subgraph PragmaticAI["2. Прикладные ИИ-агенты (LangGraph для циклов и инструментов + LangChain для выжимки)"]
        A1["ИИ-Агент 1 (LangGraph StateGraph): OCR трудовых книжек, цикл перепроверки дат и Python-tool стажа"]
        A3["ИИ-Агент 3 (LangChain LCEL + Pydantic): Сжатие досье в строгую схему 5-7 строк для инспектора"]
        A4["ИИ-Агент 4 (LangChain поверх SQL VIEW): Выявление дефицитных профессий и трендов по заводам"]
    end

    subgraph Human["3. Исключительная зона человека (Юридическая значимость)"]
        H1["Специалист и руководство МПИН: финальная верификация карточки по светофору (~15-20 мин)"]
        H2["Жюри и эксперты СУЗов: выставление оценок за практическое мастерство"]
        H3["УпрГосслужбы / Губернатор / Правительство ЛО: утверждение правового акта о награждении"]
    end

    Classic --> PragmaticAI
    PragmaticAI --> Human
```

---

## 7. Внутренняя архитектура ИИ-контура: граф состояний LangGraph и цепочки LangChain
Показывает, почему ИИ-Агент № 1 реализован именно на **LangGraph** (нужен граф состояний с циклом повторного OCR спорных штампов, вызовом детерминированного Python-калькулятора дат `@tool` и сохранением чекпоинтов `PostgresSaver`), а ИИ-Агенты № 3 и № 4 — как быстрые типизированные цепочки **LangChain LCEL**.

```mermaid
flowchart LR
    subgraph LG["ИИ-Агент 1 — LangGraph (StateGraph + PostgresSaver Checkpointer)"]
        N_IN["Вход: Скан трудовой / СТД-СФР из S3"]
        N_OCR["Узел 1: Постраничный OCR и разбор структуры"]
        N_EXT["Узел 2: Извлечение периодов, цехов и должностей (LLM)"]
        N_COND{"Шлюз уверенности: даты и печати читаемы?"}
        N_RETRY["Цикл Retry: Повторный OCR фрагмента с усилением (макс. 2 раза)"]
        N_HITL["Маркировка спорной строки для человека (Human-in-the-loop)"]
        N_TOOL["Узел 3: Вызов Python @tool точного календарного расчета стажа"]
        N_OUT["Запись проверенного стажа и ссылок на стр. в PostgreSQL"]

        N_IN --> N_OCR --> N_EXT --> N_COND
        N_COND -->|"Низкий confidence (попытка 1)"| N_RETRY --> N_EXT
        N_COND -->|"Нечитаемый штамп"| N_HITL --> N_TOOL
        N_COND -->|"Все записи четкие"| N_TOOL --> N_OUT
    end

    subgraph PG["Единая БД PostgreSQL"]
        STATE[("Таблицы досье + LangGraph Checkpoints + READ-ONLY Views")]
    end

    subgraph LC["Быстрые однопроходные цепочки LangChain (LCEL + Structured Output)"]
        LC3["ИИ-Агент 3 (LangChain LCEL): Досье + Стаж -> Pydantic-резюме 5-7 строк и светофор"]
        LC4["ИИ-Агент 4 (LangChain Analytics): SQL VIEW рейтингов -> Сводка трендов для руководства"]
    end

    N_OUT --> STATE
    STATE --> LC3
    STATE --> LC4
```
