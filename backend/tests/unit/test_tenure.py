from datetime import date

from masterstvo48.domain.enums import AwardType
from masterstvo48.domain.rules.tenure import (
    TenurePeriod,
    calculate_tenure,
    check_award_norms,
    check_interval,
    required_tenure_years,
)


def test_calculate_tenure_basic():
    periods = [
        TenurePeriod(start_date=date(2010, 1, 1), end_date=date(2020, 1, 1), organization_name="A", is_industry=True),
    ]
    summary = calculate_tenure(periods, as_of=date(2026, 1, 1))
    assert summary.total_years > 9.9
    assert summary.industry_years > 9.9


def test_calculate_tenure_merges_overlaps():
    periods = [
        TenurePeriod(start_date=date(2010, 1, 1), end_date=date(2015, 1, 1), organization_name="A", is_industry=True),
        TenurePeriod(start_date=date(2014, 1, 1), end_date=date(2016, 1, 1), organization_name="B", is_industry=True),
    ]
    summary = calculate_tenure(periods, as_of=date(2026, 1, 1))
    # ~6 years, not 7
    assert 5.9 < summary.industry_years < 6.2
    assert any("пересека" in w.lower() for w in summary.warnings)


def test_open_ended_period_warns():
    periods = [TenurePeriod(start_date=date(2020, 1, 1), end_date=None, organization_name="A", is_industry=True)]
    summary = calculate_tenure(periods, as_of=date(2026, 1, 1))
    assert summary.total_years > 5.9
    assert any("настоящее время" in w.lower() for w in summary.warnings)


def test_required_tenure_years():
    assert required_tenure_years(AwardType.GOVERNMENT_LETTER) == 5
    assert required_tenure_years(AwardType.GOVERNOR_GRATITUDE) == 10
    assert required_tenure_years(AwardType.GOVERNOR_HONORARY) == 15
    assert required_tenure_years(AwardType.HONORARY_MENTOR) == 15


def test_check_interval():
    assert check_interval(None, current_year=2026) is True
    assert check_interval(2023, current_year=2026) is True
    assert check_interval(2024, current_year=2026) is False


def test_check_award_norms_pass():
    res = check_award_norms(
        award_type=AwardType.GOVERNOR_HONORARY,
        industry_years=20.0,
        last_award_year=None,
        current_year=2026,
    )
    assert res.tenure_ok is True
    assert res.interval_ok is True


def test_check_award_norms_fail_tenure_and_interval():
    res = check_award_norms(
        award_type=AwardType.GOVERNOR_HONORARY,
        industry_years=10.0,
        last_award_year=2025,
        current_year=2026,
    )
    assert res.tenure_ok is False
    assert res.interval_ok is False
    assert len(res.messages) >= 2
