from masterstvo48.domain.rules.rating import RatingInput, calculate_rating


def test_rating_zero():
    b = calculate_rating(RatingInput())
    assert b.total_score == 0


def test_rating_components():
    b = calculate_rating(RatingInput(
        contest_score=80,
        industry_years=20,
        qualification_grade=6,
        achievements_count=3,
        apprentices_count=4,
        is_mentor=True,
    ))
    assert b.contest_index == 80
    assert b.tenure_grade_index > 0
    assert b.achievements_index == 60
    assert b.mentorship_index == 80
    assert 0 < b.total_score <= 100


def test_rating_clamped():
    b = calculate_rating(RatingInput(
        contest_score=200,
        industry_years=100,
        qualification_grade=10,
        achievements_count=100,
        apprentices_count=100,
        is_mentor=True,
    ))
    assert b.total_score == 100.0
