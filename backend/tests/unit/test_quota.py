from masterstvo48.domain.rules.quota import check_quota, recommend_quota_by_headcount


def test_recommend_quota_by_headcount_tiers():
    assert recommend_quota_by_headcount(0) == 0
    assert recommend_quota_by_headcount(50) == 1
    assert recommend_quota_by_headcount(500) == 2
    assert recommend_quota_by_headcount(1000) == 3
    assert recommend_quota_by_headcount(3000) == 4
    assert recommend_quota_by_headcount(10000) == 6
    assert recommend_quota_by_headcount(26400) == 12
    assert recommend_quota_by_headcount(50000) == 15


def test_check_quota_allows_when_remaining():
    r = check_quota(annual_quota=4, used_quota=2)
    assert r.allowed is True
    assert r.remaining_quota == 2


def test_check_quota_denies_when_exhausted():
    r = check_quota(annual_quota=3, used_quota=3)
    assert r.allowed is False
    assert r.remaining_quota == 0
    assert "исчерпана" in r.message
