"""Начальное наполнение демо-данными.

Создаёт пользователей, организации, справочники и примеры заявок,
чтобы система была работоспособна сразу после запуска.
"""

from __future__ import annotations

from datetime import date, datetime, timedelta, timezone

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from masterstvo48.domain.enums import (
    ApplicationFlow,
    ApplicationStatus,
    AwardType,
    ContestStatus,
    DocumentType,
    ParticipantCategory,
    UserRole,
)
from masterstvo48.domain.rules.rating import RatingInput, calculate_rating
from masterstvo48.domain.rules.tenure import TenurePeriod, calculate_tenure
from masterstvo48.models.audit import AuditLog
from masterstvo48.models.award import AwardApplication, AwardRegistryRecord, StatusHistory
from masterstvo48.models.contest import ContestEntry, ContestNomination, JuryScore
from masterstvo48.models.document import StoredFile
from masterstvo48.models.enterprise import Enterprise
from masterstvo48.models.specialist import Profession, Specialist, WorkTenureRecord
from masterstvo48.models.user import UserAccount
from masterstvo48.models.integration import AccountLinkRequest, IntegrationSetting
from masterstvo48.services.security import hash_password


async def seed_if_empty(db: AsyncSession) -> None:
    """Заполняет БД демо-данными, если пользователей ещё нет.

    Args:
        db: Сессия БД.
    """
    count = (await db.execute(select(func.count()).select_from(UserAccount))).scalar_one()
    if count and count > 0:
        return

    # --- Профессии ---
    prof_welder = Profession(title="Электрогазосварщик", code="15.01.05", industry_group="Металлургия/машиностроение")
    prof_cnc = Profession(title="Оператор станков с ЧПУ", code="15.01.38", industry_group="Машиностроение")
    prof_turner = Profession(title="Токарь-универсал", code="15.01.05-T", industry_group="Машиностроение")
    prof_kip = Profession(title="Слесарь КИПиА", code="15.01.20", industry_group="Промышленная автоматика")
    prof_electric = Profession(title="Электромонтер по ремонту и обслуживанию электрооборудования", code="13.01.10", industry_group="Энергетика/промышленность")
    db.add_all([prof_welder, prof_cnc, prof_turner, prof_kip, prof_electric])
    await db.flush()

    # --- Предприятия ---
    nlmk = Enterprise(
        org_type="ПАО",
        full_name="ПАО «НЛМК»",
        short_name="НЛМК",
        inn="4823006703",
        ogrn="1024800823123",
        okved="24.10 Производство чугуна, стали и ферросплавов",
        headcount_staff=26400,
        annual_award_quota=12,
        used_award_quota_current_year=8,
        address="г. Липецк, пл. Металлургов, 2",
        contact_person="Смирнова Ольга Викторовна",
        contact_email="hr@nlmk.com",
        contact_phone="+7 (4742) 44-12-08",
    )
    energia = Enterprise(
        org_type="АО",
        full_name="АО «Энергия»",
        short_name="Энергия",
        inn="4821003512",
        ogrn="1024800791014",
        okved="27.20 Производство аккумуляторов и аккумуляторных батарей",
        headcount_staff=2150,
        annual_award_quota=4,
        used_award_quota_current_year=2,
        address="г. Елец, п. Электрик, 1",
        contact_person="Белова Н.С.",
        contact_email="kadry@energia.ru",
        contact_phone="+7 (47467) 2-10-10",
    )
    genborg = Enterprise(
        org_type="ООО",
        full_name="ООО «Генборг» (ОЭЗ ППТ «Липецк»)",
        short_name="Генборг",
        inn="4802013190",
        ogrn="1144827004819",
        okved="27.11 Производство электродвигателей",
        headcount_staff=640,
        annual_award_quota=2,
        used_award_quota_current_year=1,
        address="Грязинский р-н, территория ОЭЗ ППТ «Липецк»",
        contact_person="Карпов Д.А.",
        contact_email="hr@genborg.ru",
    )
    lmz = Enterprise(
        org_type="ООО",
        full_name="ООО «Лебедянский машиностроительный завод»",
        short_name="ЛМЗ",
        inn="4811004890",
        ogrn="1034800051120",
        okved="28.12 Оборудование гидравлическое",
        headcount_staff=1280,
        annual_award_quota=3,
        used_award_quota_current_year=3,
        address="г. Лебедянь, ул. Машиностроителей, 1",
        contact_person="Фролова Елена Михайловна",
        contact_email="ok@lmz.ru",
        contact_phone="+7 (47466) 5-21-40",
    )
    college = Enterprise(
        org_type="СПО",
        full_name="Липецкий металлургический колледж",
        short_name="ЛМК",
        inn="4826012345",
        ogrn="1024800000001",
        okved="85.21 Среднее профессиональное образование",
        headcount_staff=180,
        annual_award_quota=0,
        used_award_quota_current_year=0,
        address="г. Липецк, ул. Металлургов, 10",
        contact_person="Григорьева Анна Сергеевна",
        contact_email="info@lmk-college.ru",
    )
    ip_master = Enterprise(
        org_type="ИП",
        full_name="ИП Дорохов Максим Викторович",
        short_name="ИП Дорохов М.В.",
        inn="481200000111",
        ogrn=None,
        okved="33.12 Ремонт машин и оборудования",
        headcount_staff=1,
        annual_award_quota=0,
        used_award_quota_current_year=0,
        address="г. Елец, ул. Мира, 5",
        contact_person="Дорохов Максим Викторович",
        contact_email="dorokhov.master@example.ru",
    )
    db.add_all([nlmk, energia, genborg, lmz, college, ip_master])
    await db.flush()

    # --- Пользователи (внутренние) ---
    admin = UserAccount(
        login="admin",
        password_hash=hash_password("admin123"),
        full_name="Администратор системы",
        role=UserRole.ADMIN,
        is_active=True,
        is_approved=True,
    )
    mpin_manager = UserAccount(
        login="minister",
        password_hash=hash_password("min123"),
        full_name="Заместитель министра ПИН ЛО",
        role=UserRole.MPIN_MANAGER,
        position_title="Руководитель МПИН",
        is_active=True,
        is_approved=True,
    )
    mpin_spec = UserAccount(
        login="mpin",
        password_hash=hash_password("mpin123"),
        full_name="Воронова Ирина Павловна",
        role=UserRole.MPIN_SPECIALIST,
        position_title="Специалист отдела промышленности",
        is_active=True,
        is_approved=True,
    )
    jury = UserAccount(
        login="jury",
        password_hash=hash_password("jury123"),
        full_name="Платонов Игорь Сергеевич",
        role=UserRole.JURY,
        position_title="Эксперт конкурсной комиссии (ЛМК)",
        enterprise_id=college.id,
        is_active=True,
        is_approved=True,
    )
    ugs = UserAccount(
        login="ugs",
        password_hash=hash_password("ugs123"),
        full_name="Кузнецова Анна Андреевна",
        role=UserRole.UGS,
        position_title="Специалист Управления госслужбы ЛО",
        is_active=True,
        is_approved=True,
    )

    # --- Пользователи (внешние) ---
    hr_nlmk = UserAccount(
        login="hr_nlmk",
        password_hash=hash_password("hr123"),
        full_name="Смирнова Ольга Викторовна",
        role=UserRole.HR_PLANT,
        enterprise_id=nlmk.id,
        position_title="Дирекция по персоналу",
        email="smirnova@nlmk.com",
        is_active=True,
        is_approved=True,
    )
    hr_lmz = UserAccount(
        login="hr_lmz",
        password_hash=hash_password("lmz123"),
        full_name="Фролова Елена Михайловна",
        role=UserRole.HR_PLANT,
        enterprise_id=lmz.id,
        position_title="Начальник отдела кадров",
        email="ok@lmz.ru",
        is_active=True,
        is_approved=True,
    )
    spo_lmk = UserAccount(
        login="spo_lmk",
        password_hash=hash_password("spo123"),
        full_name="Григорьева Анна Сергеевна",
        role=UserRole.SPO,
        enterprise_id=college.id,
        position_title="Заместитель директора по УПР",
        email="info@lmk-college.ru",
        is_active=True,
        is_approved=True,
    )
    master_ip = UserAccount(
        login="master_ip",
        password_hash=hash_password("ip123"),
        full_name="Дорохов Максим Викторович",
        role=UserRole.SELF_EMPLOYED,
        enterprise_id=ip_master.id,
        position_title="Индивидуальный предприниматель",
        email="dorokhov.master@example.ru",
        is_active=True,
        is_approved=True,
    )
    db.add_all([admin, mpin_manager, mpin_spec, jury, ugs, hr_nlmk, hr_lmz, spo_lmk, master_ip])
    await db.flush()

    # --- Специалисты ---
    lukin = Specialist(
        enterprise_id=nlmk.id,
        profession_id=prof_welder.id,
        full_name="Лукин Сергей Петрович",
        birth_date=date(1983, 2, 18),
        qualification_grade=6,
        position_title="Котельно-монтажный цех, электрогазосварщик",
        is_mentor=True,
        apprentices_count=3,
        achievements_count=2,
        last_award_year=None,
    )
    sokolov = Specialist(
        enterprise_id=nlmk.id,
        profession_id=prof_cnc.id,
        full_name="Соколов Виктор Андреевич",
        birth_date=date(1979, 7, 5),
        qualification_grade=6,
        position_title="Цех механообработки, оператор ЧПУ",
        is_mentor=True,
        apprentices_count=5,
        achievements_count=3,
        last_award_year=2022,
    )
    kovaleva = Specialist(
        enterprise_id=energia.id,
        profession_id=prof_welder.id,
        full_name="Ковалёва Елена Сергеевна",
        birth_date=date(1986, 11, 30),
        qualification_grade=6,
        position_title="Сварочный участок, электрогазосварщик",
        is_mentor=True,
        apprentices_count=4,
        achievements_count=4,
        last_award_year=2021,
    )
    chernyshev = Specialist(
        enterprise_id=genborg.id,
        profession_id=prof_cnc.id,
        full_name="Чернышёв Дмитрий Олегович",
        birth_date=date(1990, 4, 12),
        qualification_grade=6,
        position_title="Участок механообработки, оператор ЧПУ",
        is_mentor=True,
        apprentices_count=2,
        achievements_count=2,
        last_award_year=None,
    )
    belyaev = Specialist(
        enterprise_id=nlmk.id,
        profession_id=prof_kip.id,
        full_name="Беляев Павел Романович",
        birth_date=date(1988, 9, 3),
        qualification_grade=5,
        position_title="Служба КИПиА, слесарь",
        is_mentor=False,
        apprentices_count=1,
        achievements_count=1,
        last_award_year=None,
    )
    morozov = Specialist(
        enterprise_id=lmz.id,
        profession_id=prof_turner.id,
        full_name="Морозов Артём Игоревич",
        birth_date=date(1995, 1, 25),
        qualification_grade=4,
        position_title="Механический цех, токарь-универсал",
        is_mentor=False,
        apprentices_count=0,
        achievements_count=1,
        last_award_year=None,
    )
    db.add_all([lukin, sokolov, kovaleva, chernyshev, belyaev, morozov])
    await db.flush()

    # --- Стаж ---
    tenure_rows = [
        WorkTenureRecord(specialist_id=lukin.id, organization_name="ПАО «НЛМК»", position_title="Электрогазосварщик", start_date=date(2006, 4, 1), end_date=None, is_industry=True, verified_by_human=True),
        WorkTenureRecord(specialist_id=lukin.id, organization_name="ООО «Липецкстрой»", position_title="Сварщик", start_date=date(2003, 6, 1), end_date=date(2006, 3, 20), is_industry=True, verified_by_human=True),
        WorkTenureRecord(specialist_id=sokolov.id, organization_name="ПАО «НЛМК»", position_title="Оператор ЧПУ", start_date=date(2002, 3, 1), end_date=None, is_industry=True, verified_by_human=True),
        WorkTenureRecord(specialist_id=kovaleva.id, organization_name="АО «Энергия»", position_title="Электрогазосварщик", start_date=date(2008, 8, 15), end_date=None, is_industry=True, verified_by_human=True),
        WorkTenureRecord(specialist_id=chernyshev.id, organization_name="ООО «Генборг»", position_title="Оператор ЧПУ", start_date=date(2012, 5, 10), end_date=None, is_industry=True, verified_by_human=True),
        WorkTenureRecord(specialist_id=belyaev.id, organization_name="ПАО «НЛМК»", position_title="Слесарь КИПиА", start_date=date(2010, 2, 1), end_date=None, is_industry=True, verified_by_human=True),
        WorkTenureRecord(specialist_id=morozov.id, organization_name="ООО «ЛМЗ»", position_title="Токарь-универсал", start_date=date(2017, 9, 1), end_date=None, is_industry=True, verified_by_human=True),
        WorkTenureRecord(specialist_id=morozov.id, organization_name="ООО «ЛипецкСервис»", position_title="Слесарь", start_date=date(2014, 7, 1), end_date=date(2017, 8, 20), is_industry=False, verified_by_human=True),
    ]
    db.add_all(tenure_rows)
    await db.flush()

    # --- Номинации конкурса ---
    nom_cnc = ContestNomination(
        profession_id=prof_cnc.id,
        title="Операторы станков с ЧПУ",
        contest_year=2026,
        venue="ПАО «НЛМК» · Липецкий металлургический колледж",
        deadline_date=date(2026, 12, 25),
        participant_categories="Предприятия, студенты СПО, ИП",
        status=ContestStatus.OPEN,
        weight_theory=0.30, weight_practice=0.50, weight_portfolio=0.20,
    )
    nom_welder = ContestNomination(
        profession_id=prof_welder.id,
        title="Электрогазосварщики",
        contest_year=2026,
        venue="АО «Энергия» · Елецкий колледж экономики, промышленности и отраслевых технологий",
        deadline_date=date(2026, 12, 25),
        participant_categories="Предприятия, студенты СПО, ИП и самозанятые",
        status=ContestStatus.OPEN,
        weight_theory=0.30, weight_practice=0.50, weight_portfolio=0.20,
    )
    nom_turner = ContestNomination(
        profession_id=prof_turner.id,
        title="Токари-универсалы",
        contest_year=2026,
        venue="ЛГТУ · Учебно-производственные мастерские",
        deadline_date=date(2026, 12, 22),
        participant_categories="Предприятия, студенты СПО, ИП",
        status=ContestStatus.OPEN,
        weight_theory=0.30, weight_practice=0.50, weight_portfolio=0.20,
    )
    nom_kip = ContestNomination(
        profession_id=prof_kip.id,
        title="Слесари КИПиА",
        contest_year=2026,
        venue="ОЭЗ ППТ «Липецк» · Грязинский технический колледж",
        deadline_date=date(2026, 12, 1),
        participant_categories="Предприятия, студенты СПО",
        status=ContestStatus.JURY,
        weight_theory=0.30, weight_practice=0.50, weight_portfolio=0.20,
    )
    nom_electric = ContestNomination(
        profession_id=prof_electric.id,
        title="Электромонтеры по ремонту и обслуживанию электрооборудования",
        contest_year=2026,
        venue="Липецкий политехнический техникум",
        deadline_date=date(2026, 12, 28),
        participant_categories="Предприятия, студенты СПО, ИП",
        status=ContestStatus.OPEN,
        weight_theory=0.30, weight_practice=0.50, weight_portfolio=0.20,
    )
    db.add_all([nom_cnc, nom_welder, nom_turner, nom_kip, nom_electric])
    await db.flush()

    # --- Заявки ---
    app1 = AwardApplication(
        public_number="REQ-2026-0418",
        flow=ApplicationFlow.AWARD,
        status=ApplicationStatus.UNDER_REVIEW,
        enterprise_id=nlmk.id,
        specialist_id=lukin.id,
        created_by_user_id=hr_nlmk.id,
        award_type=AwardType.GOVERNOR_HONORARY,
        petition_number="Исх. № НЛМК-48/1945 от 11.12.2026",
        petition_date=date(2026, 12, 11),
        achievements_text="Стабильное выполнение производственных норм, снижение брака, подготовка молодых специалистов.",
        consent_pd=True,
        quota_ok=True,
        interval_ok=True,
        tenure_ok=True,
        tenure_summary_years=23.0,
        ai_brief_text=(
            "Кандидат: Лукин Сергей Петрович (ПАО «НЛМК», электрогазосварщик, 6 разряд, наставник). "
            "Отраслевой стаж подтверждён: 23 года при норме 15 лет. "
            "Квота предприятия соблюдена, межмедальный интервал не нарушен. "
            "Документы комплектны, согласие на ПДн получено. "
            "Рекомендация: готов к передаче на оформление представления."
        ),
        ai_brief_flags='{"tenure":"ok","quota":"ok","interval":"ok","docs":"ok"}',
        submitted_at=datetime.now(timezone.utc) - timedelta(days=2),
    )
    app2 = AwardApplication(
        public_number="REQ-2026-0417",
        flow=ApplicationFlow.AWARD,
        status=ApplicationStatus.UNDER_REVIEW,
        enterprise_id=energia.id,
        specialist_id=kovaleva.id,
        created_by_user_id=mpin_spec.id,
        award_type=AwardType.HONORARY_MENTOR,
        petition_number="Исх. № ЭН-77/2026",
        petition_date=date(2026, 12, 10),
        achievements_text="Наставничество 4 учеников, освоение новой технологии сварки, стабильные показатели качества.",
        consent_pd=True,
        quota_ok=True,
        interval_ok=True,
        tenure_ok=True,
        tenure_summary_years=18.3,
        ai_brief_text=(
            "Кандидат: Ковалёва Елена Сергеевна (АО «Энергия», электрогазосварщик, 6 разряд, наставник). "
            "Отраслевой стаж 18,3 года при норме 15 лет. "
            "Квота и межмедальный интервал соблюдены. "
            "Комплект документов полный. "
            "Рекомендация: готова к рассмотрению на присвоение знака «Почётный наставник»."
        ),
        ai_brief_flags='{"tenure":"ok","quota":"ok","interval":"ok","docs":"ok"}',
        submitted_at=datetime.now(timezone.utc) - timedelta(days=3),
    )
    app3 = AwardApplication(
        public_number="REQ-2026-0415",
        flow=ApplicationFlow.CONTEST,
        status=ApplicationStatus.JURY_SCORING,
        enterprise_id=genborg.id,
        specialist_id=chernyshev.id,
        created_by_user_id=mpin_spec.id,
        contest_nomination_id=nom_cnc.id,
        petition_number="Заявка на конкурс № 15/2026",
        petition_date=date(2026, 12, 8),
        achievements_text="Высокая точность обработки деталей, рационализаторское предложение по наладке.",
        consent_pd=True,
        quota_ok=True,
        interval_ok=True,
        tenure_ok=True,
        tenure_summary_years=14.6,
        ai_brief_text=(
            "Кандидат: Чернышёв Дмитрий Олегович (ООО «Генборг», оператор ЧПУ, 6 разряд). "
            "Отраслевой стаж 14,6 лет. Документы комплектны. "
            "Заявка допущена к конкурсным этапам, идёт оценка комиссии."
        ),
        ai_brief_flags='{"tenure":"ok","quota":"ok","interval":"ok","docs":"ok"}',
        submitted_at=datetime.now(timezone.utc) - timedelta(days=5),
    )
    app4 = AwardApplication(
        public_number="REQ-2026-0411",
        flow=ApplicationFlow.AWARD,
        status=ApplicationStatus.ACT_SIGNED,
        enterprise_id=nlmk.id,
        specialist_id=sokolov.id,
        created_by_user_id=hr_nlmk.id,
        award_type=AwardType.GOVERNOR_GRATITUDE,
        petition_number="Исх. № НЛМК-48/1801",
        petition_date=date(2026, 11, 20),
        achievements_text="Подготовка 5 учеников, победитель внутреннего конкурса профмастерства.",
        consent_pd=True,
        quota_ok=True,
        interval_ok=True,
        tenure_ok=True,
        tenure_summary_years=24.7,
        act_number="Распоряжение № 812-р от 05.12.2026",
        act_date=date(2026, 12, 5),
        ai_brief_text="Кандидат соответствовал всем требованиям. Акт подписан, запись внесена в реестр.",
        ai_brief_flags='{"tenure":"ok","quota":"ok","interval":"ok","docs":"ok"}',
        submitted_at=datetime.now(timezone.utc) - timedelta(days=20),
    )
    app5 = AwardApplication(
        public_number="REQ-2026-0412",
        flow=ApplicationFlow.AWARD,
        status=ApplicationStatus.RETURNED,
        enterprise_id=lmz.id,
        specialist_id=morozov.id,
        created_by_user_id=hr_lmz.id,
        award_type=AwardType.GOVERNMENT_LETTER,
        petition_number="Исх. № ЛМЗ-19/2026",
        petition_date=date(2026, 11, 25),
        achievements_text="Участие в освоении новой продукции.",
        consent_pd=True,
        quota_ok=False,
        interval_ok=True,
        tenure_ok=True,
        tenure_summary_years=9.3,
        rejection_reason="Годовая квота предприятия исчерпана. Уточните возможность подачи в следующем периоде или скорректируйте лимит с МПИН.",
        ai_brief_text="Стаж достаточен, но годовая квота предприятия исчерпана (3 из 3). Требуется решение по квоте.",
        ai_brief_flags='{"tenure":"ok","quota":"fail","interval":"ok","docs":"ok"}',
        submitted_at=datetime.now(timezone.utc) - timedelta(days=15),
    )
    db.add_all([app1, app2, app3, app4, app5])
    await db.flush()

    # --- История статусов ---
    now = datetime.now(timezone.utc)
    history = [
        StatusHistory(application_id=app1.id, from_status=None, to_status=ApplicationStatus.DRAFT, changed_by_user_id=hr_nlmk.id, created_at=now - timedelta(days=3)),
        StatusHistory(application_id=app1.id, from_status=ApplicationStatus.DRAFT, to_status=ApplicationStatus.SUBMITTED, changed_by_user_id=hr_nlmk.id, comment="Отправлено из личного кабинета предприятия.", created_at=now - timedelta(days=2)),
        StatusHistory(application_id=app1.id, from_status=ApplicationStatus.SUBMITTED, to_status=ApplicationStatus.UNDER_REVIEW, changed_by_user_id=mpin_spec.id, comment="Принято в работу специалистом МПИН.", created_at=now - timedelta(days=1, hours=20)),
        StatusHistory(application_id=app2.id, from_status=None, to_status=ApplicationStatus.DRAFT, changed_by_user_id=mpin_spec.id, created_at=now - timedelta(days=4)),
        StatusHistory(application_id=app2.id, from_status=ApplicationStatus.DRAFT, to_status=ApplicationStatus.SUBMITTED, changed_by_user_id=mpin_spec.id, created_at=now - timedelta(days=3)),
        StatusHistory(application_id=app2.id, from_status=ApplicationStatus.SUBMITTED, to_status=ApplicationStatus.UNDER_REVIEW, changed_by_user_id=mpin_spec.id, created_at=now - timedelta(days=2)),
        StatusHistory(application_id=app3.id, from_status=None, to_status=ApplicationStatus.DRAFT, changed_by_user_id=mpin_spec.id, created_at=now - timedelta(days=6)),
        StatusHistory(application_id=app3.id, from_status=ApplicationStatus.DRAFT, to_status=ApplicationStatus.SUBMITTED, changed_by_user_id=mpin_spec.id, created_at=now - timedelta(days=5)),
        StatusHistory(application_id=app3.id, from_status=ApplicationStatus.SUBMITTED, to_status=ApplicationStatus.UNDER_REVIEW, changed_by_user_id=mpin_spec.id, created_at=now - timedelta(days=4)),
        StatusHistory(application_id=app3.id, from_status=ApplicationStatus.UNDER_REVIEW, to_status=ApplicationStatus.ADMITTED, changed_by_user_id=mpin_spec.id, comment="Допущен к этапам конкурса.", created_at=now - timedelta(days=3)),
        StatusHistory(application_id=app3.id, from_status=ApplicationStatus.ADMITTED, to_status=ApplicationStatus.JURY_SCORING, changed_by_user_id=mpin_spec.id, comment="Начата оценка комиссии.", created_at=now - timedelta(days=2)),
        StatusHistory(application_id=app4.id, from_status=None, to_status=ApplicationStatus.DRAFT, changed_by_user_id=hr_nlmk.id, created_at=now - timedelta(days=25)),
        StatusHistory(application_id=app4.id, from_status=ApplicationStatus.DRAFT, to_status=ApplicationStatus.SUBMITTED, changed_by_user_id=hr_nlmk.id, created_at=now - timedelta(days=20)),
        StatusHistory(application_id=app4.id, from_status=ApplicationStatus.SUBMITTED, to_status=ApplicationStatus.UNDER_REVIEW, changed_by_user_id=mpin_spec.id, created_at=now - timedelta(days=18)),
        StatusHistory(application_id=app4.id, from_status=ApplicationStatus.UNDER_REVIEW, to_status=ApplicationStatus.APPROVED_FOR_SED, changed_by_user_id=mpin_spec.id, created_at=now - timedelta(days=12)),
        StatusHistory(application_id=app4.id, from_status=ApplicationStatus.APPROVED_FOR_SED, to_status=ApplicationStatus.SENT_TO_SED, changed_by_user_id=mpin_spec.id, created_at=now - timedelta(days=10)),
        StatusHistory(application_id=app4.id, from_status=ApplicationStatus.SENT_TO_SED, to_status=ApplicationStatus.ACT_SIGNED, changed_by_user_id=ugs.id, comment="Акт подписан, выписка внесена в реестр.", created_at=now - timedelta(days=6)),
        StatusHistory(application_id=app5.id, from_status=None, to_status=ApplicationStatus.DRAFT, changed_by_user_id=hr_lmz.id, created_at=now - timedelta(days=16)),
        StatusHistory(application_id=app5.id, from_status=ApplicationStatus.DRAFT, to_status=ApplicationStatus.SUBMITTED, changed_by_user_id=hr_lmz.id, created_at=now - timedelta(days=15)),
        StatusHistory(application_id=app5.id, from_status=ApplicationStatus.SUBMITTED, to_status=ApplicationStatus.UNDER_REVIEW, changed_by_user_id=mpin_spec.id, created_at=now - timedelta(days=14)),
        StatusHistory(application_id=app5.id, from_status=ApplicationStatus.UNDER_REVIEW, to_status=ApplicationStatus.RETURNED, changed_by_user_id=mpin_spec.id, comment="Квота предприятия исчерпана.", created_at=now - timedelta(days=13)),
    ]
    db.add_all(history)

    # --- Реестр награждённых ---
    db.add(AwardRegistryRecord(
        application_id=app4.id,
        specialist_id=sokolov.id,
        enterprise_id=nlmk.id,
        award_type=AwardType.GOVERNOR_GRATITUDE,
        act_number="Распоряжение № 812-р от 05.12.2026",
        act_date=date(2026, 12, 5),
    ))

    # --- Конкурсная запись и оценка ---
    entry1 = ContestEntry(
        nomination_id=nom_cnc.id,
        specialist_id=chernyshev.id,
        enterprise_id=genborg.id,
        application_id=app3.id,
        participant_category=ParticipantCategory.ENTERPRISE_EMPLOYEE,
        status="JURY_SCORING",
        final_score=None,
    )
    db.add(entry1)
    await db.flush()
    db.add_all([
        JuryScore(entry_id=entry1.id, jury_user_id=jury.id, stage_name="Теоретический этап", theory_points=27, practice_points=0, portfolio_points=0, comment="Хорошие знания технологии."),
        JuryScore(entry_id=entry1.id, jury_user_id=jury.id, stage_name="Практический этап", theory_points=0, practice_points=45, portfolio_points=0, comment="Чистый шов, соблюдение ТБ."),
        JuryScore(entry_id=entry1.id, jury_user_id=jury.id, stage_name="Портфолио / наставничество", theory_points=0, practice_points=0, portfolio_points=16, comment="Есть рационализаторское предложение."),
    ])

    # --- Интеграции (настройки подключений) ---
    db.add_all([
        IntegrationSetting(key="sfr", name="СФР / СТД-Р (сведения о стаже)", enabled=False, endpoint_url="", auth_type="api_key"),
        IntegrationSetting(key="sed", name="СЭД «ДЕЛО» (выгрузка документов)", enabled=False, endpoint_url="", auth_type="bearer"),
        IntegrationSetting(key="onec", name="1С:ЗУП / Кадры (кадровые данные)", enabled=False, endpoint_url="", auth_type="api_key"),
        IntegrationSetting(key="email", name="Почтовые уведомления", enabled=False, endpoint_url="", auth_type="basic"),
    ])

    # --- Запросы на привязку ---
    db.add_all([
        AccountLinkRequest(enterprise_id=lmz.id, full_name="Петрова Елена Викторовна", login="hr_lmz", email="hr@lmz.ru", status="PENDING", comment="Запрос от кадровой службы ЛМЗ"),
        AccountLinkRequest(enterprise_id=genborg.id, full_name="Сидоров Игорь Михайлович", login="hr_genborg", email="hr@genborg.ru", status="PENDING", comment="Новый представитель предприятия"),
    ])

    # --- Аудит ---
    db.add(AuditLog(actor_user_id=admin.id, action="seed.initialized", entity_type="system", entity_id="1", details="Создан демонстрационный набор данных."))

    await db.commit()
