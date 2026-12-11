from masterstvo48.services.security import create_access_token, decode_access_token, hash_password, verify_password


def test_password_hash_and_verify():
    h = hash_password("secret123")
    assert h != "secret123"
    assert verify_password("secret123", h) is True
    assert verify_password("wrong", h) is False


def test_jwt_roundtrip():
    token = create_access_token(42, extra={"role": "ADMIN"})
    payload = decode_access_token(token)
    assert payload is not None
    assert payload["sub"] == "42"
    assert payload["role"] == "ADMIN"


def test_jwt_invalid():
    assert decode_access_token("not-a-token") is None
