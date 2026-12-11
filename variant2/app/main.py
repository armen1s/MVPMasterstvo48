from __future__ import annotations
import json
from datetime import datetime, date
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, Request, Form, Depends, HTTPException
from fastapi.responses import RedirectResponse, HTMLResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from starlette.middleware.sessions import SessionMiddleware
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from passlib.context import CryptContext

from app.config import settings
from app.db import Base, engine, get_db, SessionLocal
from app.models import Org, User, Specialist, Nomination, Case, CasePeriod, CaseEvent, RegistryRecord
from app.domain.enums import ApplicationFlow, ApplicationStatus, AwardType
from app.domain.labels import STATUS_LABELS, AWARD_TYPE_LABELS
from app.domain.rules.quota import check_quota, recommend_quota_by_headcount
from app.domain.rules.tenure import TenurePeriod, calculate_tenure, check_award_norms
from app.domain.rules.rating import RatingInput, calculate_rating
from app.domain.rules.status_machine import can_transition

BASE_DIR = Path(__file__).resolve().parent
templates = Jinja2Templates(directory=str(BASE_DIR / "templates"))
pwd = CryptContext(schemes=["argon2"], deprecated="auto")

app = FastAPI(title="Мастерство 48 — Вариант 2")
app.add_middleware(SessionMiddleware, secret_key=settings.secret_key, same_site="lax")
app.mount("/static", StaticFiles(directory=str(BASE_DIR / "static")), name="static")

STATUS_BADGE = {
    "DRAFT":"badge", "SUBMITTED":"b-info", "UNDER_REVIEW":"b-info", "RETURNED":"b-danger",
    "APPROVED_FOR_SED":"b-ok", "SENT_TO_SED":"b-ok", "IN_CIVIL_SERVICE":"b-info",
    "ACT_SIGNED":"b-ok", "REJECTED":"b-danger", "ADMITTED":"b-info", "JURY_SCORING":"b-warn", "PROTOCOL_READY":"b-ok",
}
AWARD_CHOICES = [(e.value, AWARD_TYPE_LABELS.get(e, e.value)) for e in AwardType]
STATUS_CHOICES = [(s.value, STATUS_LABELS.get(s, s.value)) for s in ApplicationStatus]

def status_label(code: str) -> str:
    try: return STATUS_LABELS.get(ApplicationStatus(code), code)
    except Exception: return code

def award_label(code: str) -> str:
    try: return AWARD_TYPE_LABELS.get(AwardType(code), code)
    except Exception: return code

templates.env.globals.update(status_label=status_label, award_label=award_label, STATUS_BADGE=STATUS_BADGE, AWARD_CHOICES=AWARD_CHOICES)

async def current_user(request: Request, db: AsyncSession) -> Optional[User]:
    uid = request.session.get("uid")
    if not uid: return None
    return await db.get(User, int(uid))

def require_login(user: Optional[User]):
    if not user:
        raise HTTPException(status_code=303, headers={"Location": "/login"})

def role_home(role: str) -> str:
    return "/cabinet" if role == "applicant" else "/staff"

def can_manage(role: str) -> bool:
    return role in {"mpin", "manager", "ugs", "admin"}

def flash(request: Request, message: str, kind: str = "ok"):
    request.session["flash"] = {"message": message, "kind": kind}

def pop_flash(request: Request):
    msg = request.session.pop("flash", None)
    return msg

@app.on_event("startup")
async def startup():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    async with SessionLocal() as db:
        await seed(db)

async def seed(db: AsyncSession):
    if (await db.scalar(select(func.count()).select_from(User))) > 0:
        return
    nlmk = Org(name="ПАО «НЛМК»", inn="4823006703", org_type="ПАО", headcount=26400, quota=12, quota_used=8)
    energia = Org(name="АО «Энергия»", inn="4821003512", org_type="АО", headcount=2150, quota=4, quota_used=2)
    lmz = Org(name="ООО «Лебедянский машиностроительный завод»", inn="4811004890", org_type="ООО", headcount=1280, quota=3, quota_used=3)
    genborg = Org(name="ООО «Генборг» (ОЭЗ ППТ «Липецк»)", inn="4802013190", org_type="ООО", headcount=640, quota=2, quota_used=1)
    db.add_all([nlmk, energia, lmz, genborg]); await db.flush()
    users = [
        User(login="hr_nlmk", password_hash=pwd.hash("hr123"), full_name="Смирнова Ольга Викторовна", role="applicant", org_id=nlmk.id),
        User(login="hr_lmz", password_hash=pwd.hash("lmz123"), full_name="Фролова Елена Михайловна", role="applicant", org_id=lmz.id),
        User(login="mpin", password_hash=pwd.hash("mpin123"), full_name="Воронова Ирина Павловна", role="mpin"),
        User(login="minister", password_hash=pwd.hash("min123"), full_name="Заместитель министра ПИН ЛО", role="manager"),
        User(login="ugs", password_hash=pwd.hash("ugs123"), full_name="Кузнецова Анна Андреевна", role="ugs"),
        User(login="admin", password_hash=pwd.hash("admin123"), full_name="Администратор", role="admin"),
    ]
    db.add_all(users)
    sp1 = Specialist(org_id=nlmk.id, full_name="Лукин Сергей Петрович", profession="Электрогазосварщик", grade=6, birth_date=date(1983,2,18), is_mentor=True, apprentices=3, achievements=2)
    sp2 = Specialist(org_id=nlmk.id, full_name="Соколов Виктор Андреевич", profession="Оператор станков с ЧПУ", grade=6, birth_date=date(1979,7,5), is_mentor=True, apprentices=5, achievements=3, last_award_year=2022)
    sp3 = Specialist(org_id=energia.id, full_name="Ковалёва Елена Сергеевна", profession="Электрогазосварщик", grade=6, birth_date=date(1986,11,30), is_mentor=True, apprentices=4, achievements=4, last_award_year=2021)
    sp4 = Specialist(org_id=genborg.id, full_name="Чернышёв Дмитрий Олегович", profession="Оператор станков с ЧПУ", grade=6, birth_date=date(1990,4,12), is_mentor=True, apprentices=2, achievements=2)
    sp5 = Specialist(org_id=lmz.id, full_name="Морозов Артём Игоревич", profession="Токарь-универсал", grade=4, birth_date=date(1995,1,25), is_mentor=False, apprentices=0, achievements=1)
    db.add_all([sp1,sp2,sp3,sp4,sp5]); await db.flush()
    noms = [
        Nomination(title="Операторы станков с ЧПУ", profession="Оператор станков с ЧПУ", venue="ПАО «НЛМК» · ЛМК", deadline="25.12.2026", status="OPEN"),
        Nomination(title="Электрогазосварщики", profession="Электрогазосварщик", venue="АО «Энергия» · Елецкий колледж", deadline="25.12.2026", status="OPEN"),
        Nomination(title="Токари-универсалы", profession="Токарь-универсал", venue="ЛГТУ", deadline="22.12.2026", status="OPEN"),
        Nomination(title="Слесари КИПиА", profession="Слесарь КИПиА", venue="ОЭЗ ППТ «Липецк»", deadline="01.12.2026", status="JURY"),
    ]
    db.add_all(noms); await db.flush()
    case1 = Case(public_no="REQ-2026-0418", flow="AWARD", status="UNDER_REVIEW", org_id=nlmk.id, specialist_id=sp1.id, award_type="GOVERNOR_HONORARY", petition_no="Исх. № НЛМК-48/1945", achievements="Стабильное выполнение норм, снижение брака, наставничество.", consent_pd=True, tenure_years=23.0, quota_ok=True, tenure_ok=True, interval_ok=True, created_by=users[0].id, submitted_at=datetime.utcnow())
    case2 = Case(public_no="REQ-2026-0415", flow="CONTEST", status="JURY_SCORING", org_id=genborg.id, specialist_id=sp4.id, nomination_id=noms[0].id, petition_no="Заявка № 15/2026", achievements="Высокая точность обработки, рационализаторское предложение.", consent_pd=True, tenure_years=14.6, quota_ok=True, tenure_ok=True, interval_ok=True, created_by=users[2].id, submitted_at=datetime.utcnow())
    case3 = Case(public_no="REQ-2026-0411", flow="AWARD", status="ACT_SIGNED", org_id=nlmk.id, specialist_id=sp2.id, award_type="GOVERNOR_GRATITUDE", petition_no="Исх. № НЛМК-48/1801", achievements="Победитель внутреннего конкурса, подготовка 5 учеников.", consent_pd=True, tenure_years=24.7, quota_ok=True, tenure_ok=True, interval_ok=True, act_no="Распоряжение № 812-р", act_date="2026-12-05", created_by=users[0].id, submitted_at=datetime.utcnow())
    case4 = Case(public_no="REQ-2026-0412", flow="AWARD", status="RETURNED", org_id=lmz.id, specialist_id=sp5.id, award_type="GOVERNMENT_LETTER", petition_no="Исх. № ЛМЗ-19/2026", achievements="Участие в освоении новой продукции.", consent_pd=True, tenure_years=9.3, quota_ok=False, tenure_ok=True, interval_ok=True, return_reason="Годовая квота предприятия исчерпана.", created_by=users[1].id, submitted_at=datetime.utcnow())
    db.add_all([case1,case2,case3,case4]); await db.flush()
    db.add_all([
        CasePeriod(case_id=case1.id, org_name="ПАО «НЛМК»", position="Электрогазосварщик", start_date=date(2006,4,1), end_date=None, is_industry=True),
        CasePeriod(case_id=case1.id, org_name="ООО «Липецкстрой»", position="Сварщик", start_date=date(2003,6,1), end_date=date(2006,3,20), is_industry=True),
        CasePeriod(case_id=case2.id, org_name="ООО «Генборг»", position="Оператор ЧПУ", start_date=date(2012,5,10), end_date=None, is_industry=True),
        CasePeriod(case_id=case3.id, org_name="ПАО «НЛМК»", position="Оператор ЧПУ", start_date=date(2002,3,1), end_date=None, is_industry=True),
        CasePeriod(case_id=case4.id, org_name="ООО «ЛМЗ»", position="Токарь-универсал", start_date=date(2017,9,1), end_date=None, is_industry=True),
    ])
    db.add_all([
        CaseEvent(case_id=case1.id, actor="Смирнова О.В.", action="SUBMITTED", comment="Отправлено из кабинета предприятия."),
        CaseEvent(case_id=case1.id, actor="Воронова И.П.", action="UNDER_REVIEW", comment="Принято в работу."),
        CaseEvent(case_id=case4.id, actor="Воронова И.П.", action="RETURNED", comment="Годовая квота предприятия исчерпана."),
        CaseEvent(case_id=case3.id, actor="Кузнецова А.А.", action="ACT_SIGNED", comment="Акт подписан, запись внесена в реестр."),
    ])
    db.add(RegistryRecord(case_id=case3.id, specialist_name=sp2.full_name, profession=sp2.profession, org_name=nlmk.name, award_type=award_label(case3.award_type), act_no=case3.act_no, act_date=case3.act_date))
    await db.commit()

def ctx(request: Request, user: Optional[User], **extra):
    base = {"request": request, "user": user, "flash": pop_flash(request)}
    base.update(extra)
    return base

@app.get("/", response_class=HTMLResponse)
async def landing(request: Request, q: str = "", db: AsyncSession = Depends(get_db)):
    user = await current_user(request, db)
    result = None
    if q.strip():
        case = (await db.execute(select(Case).where(func.upper(Case.public_no) == q.strip().upper()))).scalar_one_or_none()
        if case:
            result = {"ok": True, "no": case.public_no, "status": status_label(case.status), "flow": "Награда" if case.flow=="AWARD" else "Конкурс"}
        else:
            result = {"ok": False, "no": q.strip()}
    noms = (await db.execute(select(Nomination).order_by(Nomination.id))).scalars().all()
    stats = {
        "orgs": (await db.scalar(select(func.count()).select_from(Org))) or 0,
        "specialists": (await db.scalar(select(func.count()).select_from(Specialist))) or 0,
        "awards": (await db.scalar(select(func.count()).select_from(RegistryRecord))) or 0,
    }
    return templates.TemplateResponse(request, "landing.html", ctx(request, user, q=q, result=result, noms=noms, stats=stats))

@app.get("/login", response_class=HTMLResponse)
async def login_page(request: Request, db: AsyncSession = Depends(get_db)):
    user = await current_user(request, db)
    if user: return RedirectResponse(role_home(user.role), status_code=303)
    return templates.TemplateResponse(request, "login.html", ctx(request, None))

@app.post("/login")
async def login_post(request: Request, login: str = Form(...), password: str = Form(...), db: AsyncSession = Depends(get_db)):
    user = (await db.execute(select(User).where(User.login == login.strip()))).scalar_one_or_none()
    if not user or not pwd.verify(password, user.password_hash):
        return templates.TemplateResponse(request, "login.html", ctx(request, None, error="Неверный логин или пароль.", login_value=login))
    request.session["uid"] = user.id
    return RedirectResponse(role_home(user.role), status_code=303)

@app.get("/logout")
async def logout(request: Request):
    request.session.clear()
    return RedirectResponse("/", status_code=303)

# ---------- Applicant ----------
@app.get("/cabinet", response_class=HTMLResponse)
async def cabinet(request: Request, db: AsyncSession = Depends(get_db)):
    user = await current_user(request, db); require_login(user)
    if user.role != "applicant": return RedirectResponse("/staff", status_code=303)
    cases = (await db.execute(select(Case).where(Case.org_id == user.org_id).order_by(Case.updated_at.desc()))).scalars().all()
    # attach names
    org = await db.get(Org, user.org_id) if user.org_id else None
    enriched = []
    for c in cases:
        sp = await db.get(Specialist, c.specialist_id) if c.specialist_id else None
        enriched.append({"c": c, "specialist": sp})
    return templates.TemplateResponse(request, "cabinet.html", ctx(request, user, cases=enriched, org=org))

@app.get("/cabinet/new", response_class=HTMLResponse)
async def cabinet_new(request: Request, db: AsyncSession = Depends(get_db)):
    user = await current_user(request, db); require_login(user)
    if user.role != "applicant": return RedirectResponse("/staff", status_code=303)
    specialists = (await db.execute(select(Specialist).where(Specialist.org_id == user.org_id).order_by(Specialist.full_name))).scalars().all()
    noms = (await db.execute(select(Nomination).where(Nomination.status=="OPEN").order_by(Nomination.title))).scalars().all()
    return templates.TemplateResponse(request, "case_new.html", ctx(request, user, specialists=specialists, noms=noms, awards=AWARD_CHOICES))

@app.post("/cabinet/new")
async def cabinet_new_post(request: Request, db: AsyncSession = Depends(get_db),
    flow: str = Form(...), award_type: str = Form(""), nomination_id: str = Form(""), specialist_id: str = Form(""),
    full_name: str = Form(""), profession: str = Form(""), grade: str = Form("0"), last_award_year: str = Form(""),
    petition_no: str = Form(""), achievements: str = Form(""), consent_pd: str = Form(""),
    p1_org: str = Form(""), p1_pos: str = Form(""), p1_start: str = Form(""), p1_end: str = Form(""),
    p2_org: str = Form(""), p2_pos: str = Form(""), p2_start: str = Form(""), p2_end: str = Form(""),
):
    user = await current_user(request, db); require_login(user)
    if user.role != "applicant": return RedirectResponse("/staff", status_code=303)
    sp = None
    if specialist_id:
        sp = await db.get(Specialist, int(specialist_id))
    if not sp and full_name.strip():
        sp = Specialist(org_id=user.org_id, full_name=full_name.strip(), profession=profession.strip(), grade=int(grade or 0),
                        last_award_year=int(last_award_year) if last_award_year.strip() else None)
        db.add(sp); await db.flush()
    if sp:
        if profession.strip(): sp.profession = profession.strip()
        if grade: sp.grade = int(grade)
        if last_award_year.strip(): sp.last_award_year = int(last_award_year)

    seq = (await db.scalar(select(func.count()).select_from(Case))) or 0
    public_no = f"REQ-2026-{4200 + seq + 1:04d}"
    case = Case(public_no=public_no, flow=flow, status="DRAFT", org_id=user.org_id, specialist_id=sp.id if sp else None,
                created_by=user.id, award_type=award_type if flow=="AWARD" else "", nomination_id=int(nomination_id) if (flow=="CONTEST" and nomination_id) else None,
                petition_no=petition_no.strip(), achievements=achievements.strip(), consent_pd=(consent_pd=="on"))
    db.add(case); await db.flush()
    for orgn,pos,sd,ed in [(p1_org,p1_pos,p1_start,p1_end),(p2_org,p2_pos,p2_start,p2_end)]:
        if orgn.strip() and sd:
            db.add(CasePeriod(case_id=case.id, org_name=orgn.strip(), position=pos.strip(),
                              start_date=date.fromisoformat(sd), end_date=date.fromisoformat(ed) if ed else None, is_industry=True))
    db.add(CaseEvent(case_id=case.id, actor=user.full_name, action="DRAFT", comment="Создан черновик."))
    await db.commit()
    flash(request, f"Черновик {public_no} создан.")
    return RedirectResponse(f"/cabinet/cases/{case.id}", status_code=303)

@app.get("/cabinet/cases/{case_id}", response_class=HTMLResponse)
async def cabinet_case(request: Request, case_id: int, db: AsyncSession = Depends(get_db)):
    user = await current_user(request, db); require_login(user)
    case = await db.get(Case, case_id)
    if not case or (user.role=="applicant" and case.org_id != user.org_id): raise HTTPException(404)
    sp = await db.get(Specialist, case.specialist_id) if case.specialist_id else None
    org = await db.get(Org, case.org_id) if case.org_id else None
    periods = (await db.execute(select(CasePeriod).where(CasePeriod.case_id==case.id).order_by(CasePeriod.start_date))).scalars().all()
    events = (await db.execute(select(CaseEvent).where(CaseEvent.case_id==case.id).order_by(CaseEvent.created_at.desc()))).scalars().all()
    pre = compute_precheck(case, sp, org, periods)
    return templates.TemplateResponse(request, "case_detail.html", ctx(request, user, case=case, sp=sp, org=org, periods=periods, events=events, pre=pre, staff=False))

@app.post("/cabinet/cases/{case_id}/submit")
async def cabinet_submit(request: Request, case_id: int, db: AsyncSession = Depends(get_db)):
    user = await current_user(request, db); require_login(user)
    case = await db.get(Case, case_id)
    if not case or case.org_id != user.org_id: raise HTTPException(404)
    if case.status not in ("DRAFT","RETURNED","PRECHECK_FAILED"):
        flash(request, "Отправка недоступна для текущего статуса.", "warn"); return RedirectResponse(f"/cabinet/cases/{case_id}", 303)
    sp = await db.get(Specialist, case.specialist_id) if case.specialist_id else None
    org = await db.get(Org, case.org_id) if case.org_id else None
    periods = (await db.execute(select(CasePeriod).where(CasePeriod.case_id==case.id))).scalars().all()
    pre = compute_precheck(case, sp, org, periods)
    case.quota_ok, case.tenure_ok, case.interval_ok, case.tenure_years = pre["quota_ok"], pre["tenure_ok"], pre["interval_ok"], pre["tenure_years"]
    if not pre["can_submit"]:
        case.status = "PRECHECK_FAILED"
        db.add(CaseEvent(case_id=case.id, actor=user.full_name, action="PRECHECK_FAILED", comment="; ".join(pre["messages"][:3])))
        await db.commit()
        flash(request, "Предпроверка не пройдена. Исправьте замечания.", "warn")
        return RedirectResponse(f"/cabinet/cases/{case_id}", 303)
    case.status = "SUBMITTED"; case.submitted_at = datetime.utcnow()
    if case.flow == "AWARD" and org:
        org.quota_used = min(org.quota, org.quota_used + 1)
    db.add(CaseEvent(case_id=case.id, actor=user.full_name, action="SUBMITTED", comment="Заявка отправлена в МПИН."))
    await db.commit()
    flash(request, "Заявка отправлена в МПИН.", "ok")
    return RedirectResponse(f"/cabinet/cases/{case_id}", 303)

# ---------- Staff ----------
@app.get("/staff", response_class=HTMLResponse)
async def staff_pipeline(request: Request, status: str = "", flow: str = "", db: AsyncSession = Depends(get_db)):
    user = await current_user(request, db); require_login(user)
    if user.role == "applicant": return RedirectResponse("/cabinet", 303)
    stmt = select(Case).order_by(Case.updated_at.desc())
    if status: stmt = stmt.where(Case.status == status)
    if flow: stmt = stmt.where(Case.flow == flow)
    cases = (await db.execute(stmt)).scalars().all()
    cols = [
        ("SUBMITTED","Новые"), ("UNDER_REVIEW","В работе"), ("APPROVED_FOR_SED","Готово к выгрузке"),
        ("SENT_TO_SED","В СЭД / согласовании"), ("ACT_SIGNED","Завершено")
    ]
    # group
    groups = {k: [] for k,_ in cols}
    extra = []
    for c in cases:
        sp = await db.get(Specialist, c.specialist_id) if c.specialist_id else None
        org = await db.get(Org, c.org_id) if c.org_id else None
        item = {"case": c, "sp": sp, "org": org}
        placed = False
        for k,_ in cols:
            if c.status == k or (k=="SENT_TO_SED" and c.status=="IN_CIVIL_SERVICE") or (k=="UNDER_REVIEW" and c.status in ("ADMITTED","JURY_SCORING","PROTOCOL_READY")):
                groups[k].append(item); placed=True; break
        if not placed:
            if c.status in ("RETURNED","PRECHECK_FAILED","DRAFT","REJECTED"):
                extra.append(item)
            else:
                groups["UNDER_REVIEW"].append(item)
    return templates.TemplateResponse(request, "staff_pipeline.html", ctx(request, user, groups=groups, cols=cols, extra=extra, status=status, flow=flow))

@app.get("/staff/cases/{case_id}", response_class=HTMLResponse)
async def staff_case(request: Request, case_id: int, db: AsyncSession = Depends(get_db)):
    user = await current_user(request, db); require_login(user)
    if user.role == "applicant": return RedirectResponse("/cabinet", 303)
    case = await db.get(Case, case_id)
    if not case: raise HTTPException(404)
    sp = await db.get(Specialist, case.specialist_id) if case.specialist_id else None
    org = await db.get(Org, case.org_id) if case.org_id else None
    periods = (await db.execute(select(CasePeriod).where(CasePeriod.case_id==case.id).order_by(CasePeriod.start_date))).scalars().all()
    events = (await db.execute(select(CaseEvent).where(CaseEvent.case_id==case.id).order_by(CaseEvent.created_at.desc()))).scalars().all()
    pre = compute_precheck(case, sp, org, periods)
    return templates.TemplateResponse(request, "case_detail.html", ctx(request, user, case=case, sp=sp, org=org, periods=periods, events=events, pre=pre, staff=True))

@app.post("/staff/cases/{case_id}/status")
async def staff_status(request: Request, case_id: int, new_status: str = Form(...), comment: str = Form(""), act_no: str = Form(""), act_date: str = Form(""), db: AsyncSession = Depends(get_db)):
    user = await current_user(request, db); require_login(user)
    if not can_manage(user.role): raise HTTPException(403)
    case = await db.get(Case, case_id)
    if not case: raise HTTPException(404)
    try:
        cur = ApplicationStatus(case.status); tgt = ApplicationStatus(new_status)
        flow = ApplicationFlow(case.flow)
        if not can_transition(flow, cur, tgt):
            flash(request, f"Переход {case.status} → {new_status} недопустим.", "err")
            return RedirectResponse(f"/staff/cases/{case_id}", 303)
    except Exception:
        flash(request, "Некорректный статус.", "err"); return RedirectResponse(f"/staff/cases/{case_id}", 303)
    case.status = new_status
    if comment: case.return_reason = comment
    if act_no: case.act_no = act_no
    if act_date: case.act_date = act_date
    db.add(CaseEvent(case_id=case.id, actor=user.full_name, action=new_status, comment=comment))
    if new_status == "ACT_SIGNED":
        sp = await db.get(Specialist, case.specialist_id) if case.specialist_id else None
        org = await db.get(Org, case.org_id) if case.org_id else None
        exists = (await db.execute(select(RegistryRecord).where(RegistryRecord.case_id==case.id))).scalar_one_or_none()
        if not exists:
            db.add(RegistryRecord(case_id=case.id, specialist_name=sp.full_name if sp else "", profession=sp.profession if sp else "",
                                  org_name=org.name if org else "", award_type=award_label(case.award_type) if case.award_type else "Конкурс",
                                  act_no=case.act_no, act_date=case.act_date))
        if sp and case.award_type:
            sp.last_award_year = int(case.act_date[:4]) if case.act_date else datetime.utcnow().year
    await db.commit()
    flash(request, "Статус обновлён.", "ok")
    return RedirectResponse(f"/staff/cases/{case_id}", 303)

@app.post("/staff/cases/{case_id}/brief")
async def staff_brief(request: Request, case_id: int, db: AsyncSession = Depends(get_db)):
    user = await current_user(request, db); require_login(user)
    if not can_manage(user.role): raise HTTPException(403)
    case = await db.get(Case, case_id)
    if not case: raise HTTPException(404)
    sp = await db.get(Specialist, case.specialist_id) if case.specialist_id else None
    org = await db.get(Org, case.org_id) if case.org_id else None
    periods = (await db.execute(select(CasePeriod).where(CasePeriod.case_id==case.id))).scalars().all()
    pre = compute_precheck(case, sp, org, periods)
    lines = []
    lines.append(f"Кандидат: {sp.full_name if sp else '—'} ({org.name if org else '—'}, {sp.profession if sp else '—'}, {sp.grade or '—'} разряд).")
    lines.append(f"Основание: {award_label(case.award_type) if case.award_type else 'Конкурс/номинация'}. Отраслевой стаж: {pre['tenure_years']:.2f} лет.")
    lines.append(f"Квота: {'соблюдена' if pre['quota_ok'] else 'не соблюдена/требует проверки'}. Интервал: {'соблюдён' if pre['interval_ok'] else 'не соблюдён/требует проверки'}. Стаж: {'достаточен' if pre['tenure_ok'] else 'недостаточен/требует проверки'}.")
    lines.append(f"Документы/ПДн: {'комплект подтверждён' if pre['docs_ok'] else 'есть замечания'}.")
    lines.append("Рекомендация: " + ("готово к следующему этапу." if pre['can_submit'] else "требуется уточнение данных/документов."))
    case.brief = "\n".join(lines)
    case.tenure_years = pre["tenure_years"]; case.quota_ok = pre["quota_ok"]; case.tenure_ok = pre["tenure_ok"]; case.interval_ok = pre["interval_ok"]
    db.add(CaseEvent(case_id=case.id, actor=user.full_name, action="BRIEF", comment="Сформировано краткое заключение."))
    await db.commit()
    flash(request, "Краткое заключение сформировано.", "ok")
    return RedirectResponse(f"/staff/cases/{case_id}", 303)

@app.get("/staff/rating", response_class=HTMLResponse)
async def staff_rating(request: Request, profession: str = "", db: AsyncSession = Depends(get_db)):
    user = await current_user(request, db); require_login(user)
    if user.role == "applicant": return RedirectResponse("/cabinet", 303)
    rows = await build_rating(db, profession or None)
    profs = sorted({r["profession"] for r in rows})
    return templates.TemplateResponse(request, "rating.html", ctx(request, user, rows=rows, profs=profs, profession=profession))

@app.get("/staff/registry", response_class=HTMLResponse)
async def staff_registry(request: Request, db: AsyncSession = Depends(get_db)):
    user = await current_user(request, db); require_login(user)
    if user.role == "applicant": return RedirectResponse("/cabinet", 303)
    rows = (await db.execute(select(RegistryRecord).order_by(RegistryRecord.id.desc()))).scalars().all()
    return templates.TemplateResponse(request, "registry.html", ctx(request, user, rows=rows))

@app.get("/staff/dashboard", response_class=HTMLResponse)
async def staff_dashboard(request: Request, db: AsyncSession = Depends(get_db)):
    user = await current_user(request, db); require_login(user)
    if user.role == "applicant": return RedirectResponse("/cabinet", 303)
    total = await db.scalar(select(func.count()).select_from(Case)) or 0
    submitted = await db.scalar(select(func.count()).select_from(Case).where(Case.status=="SUBMITTED")) or 0
    inwork = await db.scalar(select(func.count()).select_from(Case).where(Case.status.in_(["UNDER_REVIEW","ADMITTED","JURY_SCORING","PROTOCOL_READY"]))) or 0
    signed = await db.scalar(select(func.count()).select_from(Case).where(Case.status=="ACT_SIGNED")) or 0
    returned = await db.scalar(select(func.count()).select_from(Case).where(Case.status=="RETURNED")) or 0
    by_status_rows = (await db.execute(select(Case.status, func.count()).group_by(Case.status))).all()
    by_status = [(status_label(s), c) for s,c in by_status_rows]
    reg = await db.scalar(select(func.count()).select_from(RegistryRecord)) or 0
    return templates.TemplateResponse(request, "dashboard.html", ctx(request, user, total=total, submitted=submitted, inwork=inwork, signed=signed, returned=returned, reg=reg, by_status=by_status))


# ---------- helpers ----------
def compute_precheck(case: Case, sp: Specialist | None, org: Org | None, periods: list[CasePeriod]):
    messages = []
    quota_ok = True
    if case.flow == "AWARD" and org:
        q = check_quota(org.quota, org.quota_used)
        quota_ok = q.allowed
        messages.append(q.message)
    else:
        messages.append("Для конкурсной заявки квота не применяется.")
    tperiods = [TenurePeriod(start_date=p.start_date, end_date=p.end_date, organization_name=p.org_name, position_title=p.position, is_industry=p.is_industry) for p in periods if p.start_date]
    summary = calculate_tenure(tperiods)
    messages.extend(summary.warnings)
    tenure_ok = True; interval_ok = True
    if case.flow == "AWARD":
        if not case.award_type:
            tenure_ok=False; interval_ok=False; messages.append("Не выбран вид награды.")
        else:
            try:
                at = AwardType(case.award_type)
                res = check_award_norms(award_type=at, industry_years=summary.industry_years, last_award_year=sp.last_award_year if sp else None)
                tenure_ok, interval_ok = res.tenure_ok, res.interval_ok
                messages.extend(res.messages)
            except Exception:
                tenure_ok=False; messages.append("Ошибка проверки награды.")
    else:
        messages.append(f"Отраслевой стаж: {summary.industry_years:.2f} лет.")
    docs_ok = bool(case.consent_pd) and bool(case.petition_no) and bool(case.achievements)
    if not case.consent_pd: messages.append("Нет подтверждения согласия на ПДн.")
    if not case.petition_no: messages.append("Не указан номер ходатайства/заявки.")
    if not case.achievements: messages.append("Не заполнены достижения.")
    can_submit = quota_ok and tenure_ok and interval_ok and docs_ok and sp is not None
    if sp is None: messages.append("Не выбран кандидат.")
    return {"quota_ok":quota_ok,"tenure_ok":tenure_ok,"interval_ok":interval_ok,"docs_ok":docs_ok,
            "tenure_years":summary.industry_years,"total_years":summary.total_years,"can_submit":can_submit,"messages":messages}

async def build_rating(db: AsyncSession, profession: str | None = None):
    stmt = select(Specialist)
    specs = (await db.execute(stmt)).scalars().all()
    rows = []
    for sp in specs:
        if profession and sp.profession != profession: continue
        org = await db.get(Org, sp.org_id) if sp.org_id else None
        # tenure from case periods for this specialist (approx) + none -> 0
        # better compute from any case periods
        case_ids = (await db.execute(select(Case.id).where(Case.specialist_id==sp.id))).scalars().all()
        periods = []
        for cid in case_ids:
            periods += (await db.execute(select(CasePeriod).where(CasePeriod.case_id==cid))).scalars().all()
        t = calculate_tenure([TenurePeriod(start_date=p.start_date, end_date=p.end_date, organization_name=p.org_name, position_title=p.position, is_industry=p.is_industry) for p in periods if p.start_date])
        breakdown = calculate_rating(RatingInput(industry_years=t.industry_years, qualification_grade=sp.grade or 0, achievements_count=sp.achievements or 0, apprentices_count=sp.apprentices or 0, is_mentor=sp.is_mentor, contest_score=0))
        rows.append({"specialist": sp, "org": org, "tenure": round(t.industry_years,2), "score": breakdown.total_score, "profession": sp.profession})
    rows.sort(key=lambda x: (-x["score"], -x["tenure"], x["specialist"].full_name))
    for i,r in enumerate(rows, start=1): r["place"] = i
    return rows
