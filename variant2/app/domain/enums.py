"""Доменные перечисления системы «Мастерство 48».

Все статусы, роли и типы, используемые в доменной логике и API.
"""

from __future__ import annotations

from enum import StrEnum


class UserRole(StrEnum):
    """Роли пользователей системы."""

    HR_PLANT = "HR_PLANT"  # Кадровая служба предприятия / заявитель-организация
    SPO = "SPO"  # Представитель колледжа/техникума СПО
    SELF_EMPLOYED = "SELF_EMPLOYED"  # ИП / самозанятый специалист
    MPIN_SPECIALIST = "MPIN_SPECIALIST"  # Специалист отдела промышленности МПИН
    MPIN_MANAGER = "MPIN_MANAGER"  # Руководитель МПИН
    JURY = "JURY"  # Член конкурсной комиссии / эксперт СУЗа
    UGS = "UGS"  # Согласующий Управления госслужбы ЛО
    ADMIN = "ADMIN"  # Администратор системы


class ApplicationFlow(StrEnum):
    """Тип потока заявки."""

    AWARD = "AWARD"  # Региональная награда
    CONTEST = "CONTEST"  # Конкурс «Лучший по профессии»


class ApplicationStatus(StrEnum):
    """Статусы заявки/представления.

    Статусы покрывают обе ветки (награда и конкурс) с общим входом.
    """

    DRAFT = "DRAFT"  # Черновик
    PRECHECK_FAILED = "PRECHECK_FAILED"  # Предпроверка не пройдена (есть замечания)
    SUBMITTED = "SUBMITTED"  # Отправлено в МПИН
    UNDER_REVIEW = "UNDER_REVIEW"  # На проверке МПИН
    RETURNED = "RETURNED"  # На доработке
    APPROVED_FOR_SED = "APPROVED_FOR_SED"  # Проверено, готово к выгрузке в СЭД
    SENT_TO_SED = "SENT_TO_SED"  # Выгружено в СЭД
    IN_CIVIL_SERVICE = "IN_CIVIL_SERVICE"  # На согласовании в УпрГосслужбы
    ACT_SIGNED = "ACT_SIGNED"  # Акт подписан / внесено в реестр
    # Ветка конкурса
    ADMITTED = "ADMITTED"  # Допущен к этапам конкурса
    JURY_SCORING = "JURY_SCORING"  # Идёт оценка комиссии
    PROTOCOL_READY = "PROTOCOL_READY"  # Протокол сформирован
    REJECTED = "REJECTED"  # Отклонено (с причиной)


class AwardType(StrEnum):
    """Виды региональных наград (стр. 155)."""

    GOVERNOR_GRATITUDE = "GOVERNOR_GRATITUDE"  # Благодарность Губернатора ЛО
    GOVERNOR_HONORARY = "GOVERNOR_HONORARY"  # Почётная грамота Губернатора ЛО
    GOVERNMENT_LETTER = "GOVERNMENT_LETTER"  # Благодарственное письмо Правительства ЛО
    HONORARY_MENTOR = "HONORARY_MENTOR"  # Знак отличия «Почётный наставник»
    GLORY_OF_LIPETSK = "GLORY_OF_LIPETSK"  # Почётный знак «Во славу земли Липецкой»
    JUBILEE_MEDAL = "JUBILEE_MEDAL"  # Юбилейная медаль


class ContestStatus(StrEnum):
    """Статус номинации/конкурсной кампании."""

    OPEN = "OPEN"  # Приём заявок открыт
    JURY = "JURY"  # Идёт оценка комиссии
    CLOSED = "CLOSED"  # Завершён


class ParticipantCategory(StrEnum):
    """Категория участника конкурса."""

    ENTERPRISE_EMPLOYEE = "ENTERPRISE_EMPLOYEE"  # Работник предприятия
    SPO_STUDENT = "SPO_STUDENT"  # Студент СПО
    SELF_EMPLOYED = "SELF_EMPLOYED"  # ИП / самозанятый


class Sex(StrEnum):
    """Пол (при необходимости в анкете)."""

    MALE = "MALE"
    FEMALE = "FEMALE"


class DocumentType(StrEnum):
    """Тип прикреплённого документа."""

    WORKBOOK_SCAN = "WORKBOOK_SCAN"  # Трудовая книжка / выписка СТД-СФР
    PETITION_LETTER = "PETITION_LETTER"  # Ходатайство/представление
    PDN_CONSENT = "PDN_CONSENT"  # Согласие на обработку ПДн
    ACHIEVEMENT_DOC = "ACHIEVEMENT_DOC"  # Документ о достижении
    OTHER = "OTHER"  # Прочее


class SedPackageStatus(StrEnum):
    """Статус пакета выгрузки в СЭД."""

    PREPARED = "PREPARED"
    EXPORTED = "EXPORTED"
    REGISTERED = "REGISTERED"  # Получены реквизиты акта/регистрации
    FAILED = "FAILED"


class VerificationStatus(StrEnum):
    """Статус автоматической/ручной проверки."""

    PENDING = "PENDING"
    PASSED = "PASSED"
    WARNING = "WARNING"  # Требует ручной сверки
    FAILED = "FAILED"
