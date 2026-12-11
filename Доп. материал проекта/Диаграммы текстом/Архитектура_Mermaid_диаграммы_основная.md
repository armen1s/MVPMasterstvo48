```markdown
# BSA-пакет диаграмм (render-safe Mermaid)
**Система:** Единая ИС кадрового престижа, профконкурсов и наград промышленности МПИН Липецкой области  


---

## BSA-01. Контекстная диаграмма

```mermaid
flowchart LR
    A1["Кадровая служба завода / СПО"]
    A2["Специалист МПИН ЛО"]
    A3["Руководство МПИН ЛО"]
    A4["Жюри и эксперты СУЗов"]
    A5["Управление госслужбы ЛО"]

    SYS["Единая ИС МПИН ЛО"]

    E1["ЕГРЮЛ / ФНС"]
    E2["СЭД ДЕЛО"]
    E3["СТД-СФР / сканы трудовых"]
    E4["ЕСИА (Этап 2)"]
    E5["ЭКГ-рейтинг (Этап 2)"]
    E6["ЦОД ЛО (152-ФЗ)"]

    A1 -->|"Заявки, анкеты, сканы"| SYS
    SYS -->|"Статусы, выписки, протоколы"| A1
    A2 -->|"Верификация, решения"| SYS
    SYS -->|"Очередь, светофор, ИИ-резюме"| A2
    A3 -->|"Запрос дашбордов"| SYS
    SYS -->|"Аналитика и рейтинги"| A3
    A4 -->|"Баллы жюри"| SYS
    SYS -->|"Электронные листы"| A4
    A5 -->|"Согласование актов"| SYS
    SYS -->|"Пакеты в СЭД"| A5

    E1 -->|"JSON по ИНН"| SYS
    SYS -->|"XML/JSON + PDF/DOCX"| E2
    E2 -->|"Номер и дата акта"| SYS
    E3 -->|"Сканы и выписки"| SYS
    E4 -.->|"Этап 2"| SYS
    SYS -.->|"Этап 2"| E5
    SYS --- E6

    classDef core fill:#1f4e79,color:#ffffff,stroke:#0b2a44,stroke-width:2px
    classDef actor fill:#e8f1fa,color:#0b2a44,stroke:#1f4e79
    classDef ext fill:#e6f5ea,color:#0b2a44,stroke:#2e7d32
    class SYS core
    class A1,A2,A3,A4,A5 actor
    class E1,E2,E3,E4,E5,E6 ext
```

---

## BSA-02. Карта бизнес-способностей

```mermaid
flowchart TB
    ROOT["Единая ИС МПИН ЛО"]

    C11["Паспорт специалиста"]
    C12["Реестр предприятий"]
    C13["Реестр профессий"]

    C21["OCR и сверка стажа"]
    C22["Подтверждение разряда"]
    C23["Учёт наставничества"]

    C31["Номинации по профессиям"]
    C32["Оценка жюри и СУЗов"]
    C33["Автоподсчёт баллов"]

    C41["Рейтинг по профессии"]
    C42["Отраслевые дашборды"]
    C43["Кадровые тренды"]

    C51["Квоты и интервалы"]
    C52["Пакет в СЭД"]
    C53["Реестр наград и выписок"]

    C61["Онлайн-подача"]
    C62["Единый вход и роли"]
    C63["SLA-мониторинг"]

    ROOT --> C11
    ROOT --> C12
    ROOT --> C13
    ROOT --> C21
    ROOT --> C22
    ROOT --> C23
    ROOT --> C31
    ROOT --> C32
    ROOT --> C33
    ROOT --> C41
    ROOT --> C42
    ROOT --> C43
    ROOT --> C51
    ROOT --> C52
    ROOT --> C53
    ROOT --> C61
    ROOT --> C62
    ROOT --> C63

    classDef root fill:#1f4e79,color:#ffffff,stroke:#0b2a44,stroke-width:2px
    classDef cap fill:#e8f1fa,color:#0b2a44,stroke:#1f4e79
    class ROOT root
    class C11,C12,C13,C21,C22,C23,C31,C32,C33,C41,C42,C43,C51,C52,C53,C61,C62,C63 cap
```

---

## BSA-03. Поток создания ценности

```mermaid
flowchart LR
    V1["1. Онлайн-подача"]
    V2["2. Автопроверка БД"]
    V3["3. ИИ-Агент 1: стаж"]
    V4["4. Светофор и ИИ-резюме"]
    V5["5. Верификация МПИН"]
    V6["6а. Конкурс и жюри"]
    V7["6б. Награда и СЭД"]
    V8["7. Рейтинг по профессии"]
    V9["8. Авторекомендация к награде"]
    V10["9. Дашборды и тренды"]

    V1 --> V2 --> V3 --> V4 --> V5
    V5 --> V6
    V5 --> V7
    V6 --> V8
    V7 --> V8
    V8 --> V9
    V9 -.->|"цикл предзаполнения"| V1
    V8 --> V10

    classDef stage fill:#fff4e0,color:#5a3a00,stroke:#c97b00
    classDef effect fill:#e6f5ea,color:#0b3d1a,stroke:#2e7d32
    class V1,V2,V3,V4,V5,V6,V7 stage
    class V8,V9,V10 effect
```

---

## BSA-04. Ландшафт приложений

```mermaid
flowchart TB
    UI1["Веб-портал заявителя"]
    UI2["Кабинет МПИН"]
    UI3["Кабинет жюри"]
    UI4["Дашборд руководства"]

    M1["Модуль 1: авторизация и роли"]
    M2["Модуль 2: онлайн-подача и шлюз"]
    M3["Модуль 3: награды и квоты"]
    M4["Модуль 4: конкурсы и рейтинг"]
    M6["Модуль 6: SLA и дашборды"]

    AI1["ИИ-Агент 1: OCR-стаж"]
    AI3["ИИ-Агент 3: резюме 5-7 строк"]
    AI4["ИИ-Агент 4: аналитика трендов"]

    DB[("PostgreSQL")]
    S3[("S3-хранилище")]
    CKPT[("Checkpoints LangGraph")]
    VW[("READ-ONLY Views")]

    I1["Коннектор ЕГРЮЛ / ФНС"]
    I2["Коннектор СЭД ДЕЛО"]
    I3["Парсер СТД-СФР"]
    I4["Шлюз ЕСИА (Этап 2)"]
    I5["API ЭКГ-рейтинга (Этап 2)"]

    UI1 --> M2
    UI2 --> M3
    UI2 --> M4
    UI3 --> M4
    UI4 --> M6

    M1 --> M2
    M2 --> DB
    M2 --> S3
    M3 --> DB
    M4 --> DB
    M6 --> DB

    AI1 --> S3
    AI1 --> DB
    AI1 --> CKPT
    AI3 --> DB
    AI4 --> VW

    M2 --> I1
    M3 --> I2
    M2 --> I3
    M1 --> I4
    M4 --> I5

    classDef ui fill:#e8f1fa,color:#0b2a44,stroke:#1f4e79
    classDef biz fill:#e8f1fa,color:#0b2a44,stroke:#1f4e79
    classDef ai fill:#f3e8fa,color:#2e0b4a,stroke:#6a1b9a
    classDef data fill:#fff4e0,color:#5a3a00,stroke:#c97b00
    classDef int fill:#e6f5ea,color:#0b3d1a,stroke:#2e7d32
    class UI1,UI2,UI3,UI4 ui
    class M1,M2,M3,M4,M6 biz
    class AI1,AI3,AI4 ai
    class DB,S3,CKPT,VW data
    class I1,I2,I3,I4,I5 int
```

---

## BSA-06. Карта интеграций

```mermaid
flowchart LR
    CORE["Единая ИС МПИН"]

    EGRUL["ЕГРЮЛ / ФНС"]
    STD["СТД-СФР / сканы"]
    SEDPKG["СЭД ДЕЛО: пакетная выгрузка"]

    ESIA["ЕСИА юрлиц (Этап 2)"]
    SEDAPI["СЭД ДЕЛО: прямой API (Этап 2)"]
    EKG["Витрина ЭКГ (Этап 2)"]

    EGRUL -->|"GET JSON по ИНН, sync"| CORE
    STD -->|"upload XML/PDF, batch"| CORE
    CORE -->|"POST пакет, async"| SEDPKG
    SEDPKG -->|"callback: номер/дата акта"| CORE

    ESIA -.->|"OAuth2 / SAML"| CORE
    CORE -.->|"REST двунаправленный"| SEDAPI
    CORE -.->|"REST: индекс кадров"| EKG

    classDef core fill:#1f4e79,color:#ffffff,stroke:#0b2a44,stroke-width:2px
    classDef s1 fill:#e6f5ea,color:#0b3d1a,stroke:#2e7d32
    classDef s2 fill:#fff4e0,color:#5a3a00,stroke:#c97b00
    class CORE core
    class EGRUL,STD,SEDPKG s1
    class ESIA,SEDAPI,EKG s2
```

---

## BSA-07. Последовательность реализации процесса

```mermaid
sequenceDiagram
    autonumber
    actor HR as "Кадровик завода"
    participant Web as "Веб-портал ИС"
    participant API as "Бэкенд: правила и квоты"
    participant DB as "Единая БД + S3"
    participant AI1 as "ИИ-Агент 1: стаж (LangGraph)"
    participant AI3 as "ИИ-Агент 3: резюме (LangChain)"
    actor MPIN as "Специалист МПИН"
    participant SED as "Шлюз СЭД ДЕЛО"
    participant AI4 as "ИИ-Агент 4: аналитика"

    HR->>Web: Вход, ИНН, выбор потока
    Web->>API: Запрос профиля и квоты
    API->>DB: Проверка штата, квоты, истории
    DB-->>Web: Автоподстановка и остаток квоты

    HR->>Web: Анкета + скан трудовой / СТД-СФР
    Web->>DB: Сохранение черновика и скана
    API->>AI1: OCR и сверка с анкетой
    AI1->>DB: Запись периодов стажа
    AI1-->>Web: Предпроверка ДО отправки

    alt Ошибка / нехватка стажа / превышена квота
        Web-->>HR: Подсветка проблемы для правки
    else Все критерии выполнены
        HR->>API: Отправка пакета в МПИН
        API->>AI3: Генерация выжимки досье
        AI3->>DB: Чтение анкеты и истории
        AI3->>DB: Сохранение резюме и светофора
    end

    MPIN->>Web: Открытие очереди и карточки
    MPIN->>API: Подтверждение верификации
    API->>DB: Автогенерация протокола
    API->>SED: Выгрузка пакета в СЭД
    SED-->>API: Номер и дата акта
    API->>DB: Реестр наград и пересчёт рейтинга
    DB->>AI4: Агрегированный срез
    AI4-->>Web: Сводка трендов на дашборд
```

---

## BSA-08. Жизненный цикл объектов

```mermaid
stateDiagram-v2
    [*] --> Draft

    state "Черновик в кабинете" as Draft
    state "Автопроверка БД и ИИ-Агент 1" as PreCheck
    state "Требуется правка заявителем" as NeedFix
    state "Ожидает верификации в МПИН" as ReadyMPIN

    Draft --> PreCheck : сканы и анкета
    PreCheck --> NeedFix : квота / стаж / поля
    NeedFix --> PreCheck : исправление
    PreCheck --> ReadyMPIN : пакет чистый

    state "Ветка А: Конкурс" as ContestFlow {
        state "Допущен к этапам" as Admitted
        state "Оценка жюри и СУЗов" as JuryScoring
        state "Протокол сформирован" as ContestDone
        Admitted --> JuryScoring : этапы
        JuryScoring --> ContestDone : автоподсчёт
    }

    state "Рейтинг по профессии" as RatingHub
    state "Авторекомендация к награде" as AwardRec

    state "Ветка Б: Награда" as AwardFlow {
        state "Выгружено в СЭД" as SentSED
        state "На согласовании в УпрГосслужбы" as CivilService
        state "Акт подписан, запись в Реестр" as AwardDone
        SentSED --> CivilService : комплект
        CivilService --> AwardDone : реквизиты акта
    }

    ReadyMPIN --> Admitted : конкурс
    ReadyMPIN --> SentSED : награда
    ReadyMPIN --> NeedFix : возврат

    ContestDone --> RatingHub : зачёт баллов
    RatingHub --> AwardRec : выход в Топ
    AwardRec --> Draft : предзаполнение
    AwardDone --> RatingHub : учёт награды
    AwardDone --> [*]
```

---

## BSA-09. Архитектура ИИ-контура

```mermaid
flowchart LR
    N_IN["Вход: скан из S3"]
    N_OCR["Узел 1: постраничный OCR"]
    N_EXT["Узел 2: извлечение периодов"]
    N_COND{"Шлюз уверенности"}
    N_RETRY["Цикл Retry: OCR повторно"]
    N_HITL["HITL: маркировка для человека"]
    N_TOOL["Узел 3: Python-tool стажа"]
    N_OUT["Запись стажа в PostgreSQL"]

    N_IN --> N_OCR --> N_EXT --> N_COND
    N_COND -->|"низкий confidence"| N_RETRY --> N_EXT
    N_COND -->|"нечитаемый штамп"| N_HITL --> N_TOOL
    N_COND -->|"записи чёткие"| N_TOOL --> N_OUT

    STATE[("Досье + Checkpoints + Views")]

    LC3["ИИ-Агент 3: Pydantic-резюме"]
    LC4["ИИ-Агент 4: сводка трендов"]

    N_OUT --> STATE
    STATE --> LC3
    STATE --> LC4

    classDef lg fill:#f3e8fa,color:#2e0b4a,stroke:#6a1b9a
    classDef db fill:#fff4e0,color:#5a3a00,stroke:#c97b00
    classDef lc fill:#f3e8fa,color:#2e0b4a,stroke:#6a1b9a
    class N_IN,N_OCR,N_EXT,N_COND,N_RETRY,N_HITL,N_TOOL,N_OUT lg
    class STATE db
    class LC3,LC4 lc
```

---

## BSA-10. Матрица зон ответственности

```mermaid
flowchart TB
    C1["Проверка ИНН, полей, ПДн"]
    C2["Расчёт квоты от штата"]
    C3["Проверка межмедального интервала"]
    C4["Суммирование баллов и рейтинга"]

    A1["ИИ-Агент 1: OCR и Python-tool стажа"]
    A3["ИИ-Агент 3: сжатие досье"]
    A4["ИИ-Агент 4: дефицитные профессии"]

    H1["Специалист МПИН: верификация"]
    H2["Жюри и СУЗы: оценки практики"]
    H3["УпрГосслужбы: утверждение акта"]

    C1 --> A1
    C2 --> A1
    C3 --> A3
    C4 --> A4

    A1 --> H1
    A3 --> H1
    A4 --> H2
    H1 --> H3

    classDef cls fill:#e8f1fa,color:#0b2a44,stroke:#1f4e79
    classDef ai fill:#f3e8fa,color:#2e0b4a,stroke:#6a1b9a
    classDef hum fill:#e6f5ea,color:#0b3d1a,stroke:#2e7d32
    class C1,C2,C3,C4 cls
    class A1,A3,A4 ai
    class H1,H2,H3 hum
```

---

## BSA-11. Диаграмма развертывания

```mermaid
flowchart TB
    BR1["Браузер завода / СПО"]
    BR2["Рабочее место МПИН"]
    BR3["Рабочее место жюри"]

    WAF["WAF / reverse-proxy"]
    GW["API Gateway: auth, rate-limit"]
    APP1["Веб-портал (SPA)"]
    APP2["Бэкенд бизнес-модулей"]
    APP3["ИИ-сервис LangGraph / LangChain"]

    PG[("PostgreSQL HA")]
    S3[("S3-хранилище")]
    BK[("Резервные копии")]

    LOG["Логи / SIEM"]
    MET["Метрики / SLA"]

    FNS["ЕГРЮЛ / ФНС"]
    SED["СЭД ДЕЛО"]

    BR1 --> WAF
    BR2 --> WAF
    BR3 --> WAF
    WAF --> GW
    GW --> APP1
    APP1 --> APP2
    APP2 --> APP3
    APP2 --> PG
    APP2 --> S3
    APP3 --> PG
    PG --> BK
    APP2 --> LOG
    APP2 --> MET
    GW --> FNS
    APP2 --> SED

    classDef client fill:#e8f1fa,color:#0b2a44,stroke:#1f4e79
    classDef dmz fill:#fff4e0,color:#5a3a00,stroke:#c97b00
    classDef app fill:#f3e8fa,color:#2e0b4a,stroke:#6a1b9a
    classDef data fill:#e6f5ea,color:#0b3d1a,stroke:#2e7d32
    classDef obs fill:#eeeeee,color:#222222,stroke:#555555
    classDef ext fill:#e6f5ea,color:#0b3d1a,stroke:#2e7d32
    class BR1,BR2,BR3 client
    class WAF,GW dmz
    class APP1,APP2,APP3 app
    class PG,S3,BK data
    class LOG,MET obs
    class FNS,SED ext
```

Контур размещения: всё внутри ЦОД ЛО (152-ФЗ), сегменты DMZ → приложение → данные; внешние точки — только через GW.

---

## BSA-12. Матрица трассировки

```mermaid
flowchart LR
    C1["Учёт кадров"]
    C2["Верификация стажа"]
    C3["Конкурсы и жюри"]
    C4["Рейтинг и аналитика"]
    C5["Награды и реестр"]
    C6["Единое окно"]

    A1["Модуль профилей"]
    A2["Шлюз + ИИ-Агент 1"]
    A3["Модуль конкурсов"]
    A4["SLA + ИИ-Агент 4"]
    A5["Модуль наград + Реестр"]
    A6["Авторизация и подача"]
    A7["ИИ-Агент 3: резюме"]

    I1["ЕГРЮЛ / ФНС"]
    I2["СТД-СФР"]
    I3["СЭД ДЕЛО"]
    I4["ЕСИА (Этап 2)"]
    I5["ЭКГ (Этап 2)"]

    C1 --> A1
    C1 --> I1
    C2 --> A2
    C2 --> I2
    C3 --> A3
    C3 --> A7
    C4 --> A4
    C4 --> I5
    C5 --> A5
    C5 --> A7
    C5 --> I3
    C6 --> A6
    C6 --> I4

    classDef cap fill:#e8f1fa,color:#0b2a44,stroke:#1f4e79
    classDef app fill:#f3e8fa,color:#2e0b4a,stroke:#6a1b9a
    classDef int fill:#e6f5ea,color:#0b3d1a,stroke:#2e7d32
    class C1,C2,C3,C4,C5,C6 cap
    class A1,A2,A3,A4,A5,A6,A7 app
    class I1,I2,I3,I4,I5 int
```

---

## Приложение А. Детальная ER-модель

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
```