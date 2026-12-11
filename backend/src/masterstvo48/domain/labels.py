"""Человекочитаемые названия статусов и типов (для API/UI)."""

from __future__ import annotations

from masterstvo48.domain.enums import (
    ApplicationFlow,
    ApplicationStatus,
    AwardType,
    ContestStatus,
    DocumentType,
    ParticipantCategory,
    UserRole,
)

ROLE_LABELS: dict[UserRole, str] = {
    UserRole.HR_PLANT: "Кадровая служба предприятия",
    UserRole.SPO: "Представитель колледжа / СПО",
    UserRole.SELF_EMPLOYED: "ИП / самозанятый специалист",
    UserRole.MPIN_SPECIALIST: "Специалист МПИН",
    UserRole.MPIN_MANAGER: "Руководитель МПИН",
    UserRole.JURY: "Член комиссии / эксперт СУЗа",
    UserRole.UGS: "Управление госслужбы ЛО",
    UserRole.ADMIN: "Администратор",
}

FLOW_LABELS: dict[ApplicationFlow, str] = {
    ApplicationFlow.AWARD: "Региональная награда",
    ApplicationFlow.CONTEST: "Конкурс «Лучший по профессии»",
}

STATUS_LABELS: dict[ApplicationStatus, str] = {
    ApplicationStatus.DRAFT: "Черновик",
    ApplicationStatus.PRECHECK_FAILED: "Требует исправления",
    ApplicationStatus.SUBMITTED: "Отправлено в МПИН",
    ApplicationStatus.UNDER_REVIEW: "На проверке МПИН",
    ApplicationStatus.RETURNED: "На доработке",
    ApplicationStatus.APPROVED_FOR_SED: "Готово к выгрузке в СЭД",
    ApplicationStatus.SENT_TO_SED: "Выгружено в СЭД",
    ApplicationStatus.IN_CIVIL_SERVICE: "На согласовании в УпрГосслужбы",
    ApplicationStatus.ACT_SIGNED: "Акт подписан / внесено в реестр",
    ApplicationStatus.ADMITTED: "Допущен к этапам конкурса",
    ApplicationStatus.JURY_SCORING: "Идёт оценка комиссии",
    ApplicationStatus.PROTOCOL_READY: "Протокол сформирован",
    ApplicationStatus.REJECTED: "Отклонено",
}

AWARD_TYPE_LABELS: dict[AwardType, str] = {
    AwardType.GOVERNOR_GRATITUDE: "Благодарность Губернатора Липецкой области",
    AwardType.GOVERNOR_HONORARY: "Почётная грамота Губернатора Липецкой области",
    AwardType.GOVERNMENT_LETTER: "Благодарственное письмо Правительства Липецкой области",
    AwardType.HONORARY_MENTOR: "Знак отличия «Почётный наставник»",
    AwardType.GLORY_OF_LIPETSK: "Почётный знак «Во славу земли Липецкой»",
    AwardType.JUBILEE_MEDAL: "Юбилейная медаль",
}

CONTEST_STATUS_LABELS: dict[ContestStatus, str] = {
    ContestStatus.OPEN: "Приём заявок открыт",
    ContestStatus.JURY: "Идёт оценка комиссии",
    ContestStatus.CLOSED: "Завершён",
}

PARTICIPANT_CATEGORY_LABELS: dict[ParticipantCategory, str] = {
    ParticipantCategory.ENTERPRISE_EMPLOYEE: "Работник предприятия",
    ParticipantCategory.SPO_STUDENT: "Студент СПО",
    ParticipantCategory.SELF_EMPLOYED: "ИП / самозанятый",
}

DOCUMENT_TYPE_LABELS: dict[DocumentType, str] = {
    DocumentType.WORKBOOK_SCAN: "Трудовая книжка / выписка СТД-СФР",
    DocumentType.PETITION_LETTER: "Ходатайство / представление",
    DocumentType.PDN_CONSENT: "Согласие на обработку ПДн",
    DocumentType.ACHIEVEMENT_DOC: "Документ о достижении",
    DocumentType.OTHER: "Иной документ",
}
