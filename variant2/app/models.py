from __future__ import annotations
from datetime import datetime, date
from sqlalchemy import String, Integer, DateTime, Date, Boolean, ForeignKey, Text, Float
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.db import Base

class Org(Base):
    __tablename__ = "orgs"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(300))
    inn: Mapped[str] = mapped_column(String(20), default="")
    org_type: Mapped[str] = mapped_column(String(50), default="Предприятие")
    headcount: Mapped[int] = mapped_column(Integer, default=0)
    quota: Mapped[int] = mapped_column(Integer, default=0)
    quota_used: Mapped[int] = mapped_column(Integer, default=0)

class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    login: Mapped[str] = mapped_column(String(80), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(300))
    full_name: Mapped[str] = mapped_column(String(200))
    role: Mapped[str] = mapped_column(String(40))  # applicant, mpin, manager, jury, ugs
    org_id: Mapped[int | None] = mapped_column(ForeignKey("orgs.id"), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    org = relationship("Org")

class Specialist(Base):
    __tablename__ = "specialists"
    id: Mapped[int] = mapped_column(primary_key=True)
    org_id: Mapped[int | None] = mapped_column(ForeignKey("orgs.id"), nullable=True)
    full_name: Mapped[str] = mapped_column(String(200))
    profession: Mapped[str] = mapped_column(String(200), default="")
    grade: Mapped[int] = mapped_column(Integer, default=0)
    birth_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    is_mentor: Mapped[bool] = mapped_column(Boolean, default=False)
    apprentices: Mapped[int] = mapped_column(Integer, default=0)
    achievements: Mapped[int] = mapped_column(Integer, default=0)
    last_award_year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    org = relationship("Org")

class Nomination(Base):
    __tablename__ = "nominations"
    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(300))
    profession: Mapped[str] = mapped_column(String(200), default="")
    venue: Mapped[str] = mapped_column(String(300), default="")
    deadline: Mapped[str] = mapped_column(String(50), default="")
    status: Mapped[str] = mapped_column(String(30), default="OPEN")  # OPEN/JURY/CLOSED

class Case(Base):
    __tablename__ = "cases"
    id: Mapped[int] = mapped_column(primary_key=True)
    public_no: Mapped[str] = mapped_column(String(40), unique=True, index=True)
    flow: Mapped[str] = mapped_column(String(20))  # AWARD/CONTEST
    status: Mapped[str] = mapped_column(String(40), default="DRAFT")
    org_id: Mapped[int | None] = mapped_column(ForeignKey("orgs.id"), nullable=True)
    specialist_id: Mapped[int | None] = mapped_column(ForeignKey("specialists.id"), nullable=True)
    created_by: Mapped[int | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    award_type: Mapped[str] = mapped_column(String(60), default="")
    nomination_id: Mapped[int | None] = mapped_column(ForeignKey("nominations.id"), nullable=True)
    petition_no: Mapped[str] = mapped_column(String(200), default="")
    achievements: Mapped[str] = mapped_column(Text, default="")
    consent_pd: Mapped[bool] = mapped_column(Boolean, default=False)
    tenure_years: Mapped[float] = mapped_column(Float, default=0.0)
    quota_ok: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    tenure_ok: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    interval_ok: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    brief: Mapped[str] = mapped_column(Text, default="")
    act_no: Mapped[str] = mapped_column(String(200), default="")
    act_date: Mapped[str] = mapped_column(String(20), default="")
    return_reason: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    submitted_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    org = relationship("Org")
    specialist = relationship("Specialist")
    nomination = relationship("Nomination")
    periods = relationship("CasePeriod", back_populates="case", cascade="all, delete-orphan")
    events = relationship("CaseEvent", back_populates="case", cascade="all, delete-orphan", order_by="CaseEvent.created_at.desc()")

class CasePeriod(Base):
    __tablename__ = "case_periods"
    id: Mapped[int] = mapped_column(primary_key=True)
    case_id: Mapped[int] = mapped_column(ForeignKey("cases.id"))
    org_name: Mapped[str] = mapped_column(String(300), default="")
    position: Mapped[str] = mapped_column(String(200), default="")
    start_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    end_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    is_industry: Mapped[bool] = mapped_column(Boolean, default=True)
    case = relationship("Case", back_populates="periods")

class CaseEvent(Base):
    __tablename__ = "case_events"
    id: Mapped[int] = mapped_column(primary_key=True)
    case_id: Mapped[int] = mapped_column(ForeignKey("cases.id"))
    actor: Mapped[str] = mapped_column(String(200), default="")
    action: Mapped[str] = mapped_column(String(100), default="")
    comment: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    case = relationship("Case", back_populates="events")

class RegistryRecord(Base):
    __tablename__ = "registry"
    id: Mapped[int] = mapped_column(primary_key=True)
    case_id: Mapped[int | None] = mapped_column(ForeignKey("cases.id"), nullable=True)
    specialist_name: Mapped[str] = mapped_column(String(200))
    profession: Mapped[str] = mapped_column(String(200), default="")
    org_name: Mapped[str] = mapped_column(String(300), default="")
    award_type: Mapped[str] = mapped_column(String(120), default="")
    act_no: Mapped[str] = mapped_column(String(200), default="")
    act_date: Mapped[str] = mapped_column(String(20), default="")
