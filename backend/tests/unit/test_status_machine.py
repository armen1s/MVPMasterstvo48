import pytest

from masterstvo48.domain.enums import ApplicationFlow, ApplicationStatus
from masterstvo48.domain.rules.status_machine import assert_transition, can_transition


def test_award_draft_to_submitted():
    assert can_transition(ApplicationFlow.AWARD, ApplicationStatus.DRAFT, ApplicationStatus.SUBMITTED)


def test_award_cannot_skip_to_signed_from_draft():
    assert not can_transition(ApplicationFlow.AWARD, ApplicationStatus.DRAFT, ApplicationStatus.ACT_SIGNED)


def test_contest_review_to_admitted():
    assert can_transition(ApplicationFlow.CONTEST, ApplicationStatus.UNDER_REVIEW, ApplicationStatus.ADMITTED)


def test_invalid_transition_raises():
    with pytest.raises(ValueError):
        assert_transition(ApplicationFlow.AWARD, ApplicationStatus.DRAFT, ApplicationStatus.ACT_SIGNED)


def test_returned_can_go_back_to_draft():
    assert can_transition(ApplicationFlow.AWARD, ApplicationStatus.RETURNED, ApplicationStatus.DRAFT)
