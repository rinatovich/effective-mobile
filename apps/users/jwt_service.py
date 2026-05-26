import jwt
import uuid
from datetime import datetime, timedelta, timezone
from django.conf import settings


def _utc_now():
    return datetime.now(tz=timezone.utc)


def create_access_token(user_id: int) -> str:
    """
    Create a short-lived JWT access token.
    Payload contains user id, issued-at, expiry, and a unique jti.
    """
    now = _utc_now()
    payload = {
        'sub': user_id,
        'iat': now,
        'exp': now + timedelta(minutes=settings.JWT_ACCESS_EXPIRY_MINUTES),
        'jti': str(uuid.uuid4()),
        'type': 'access',
    }
    return jwt.encode(payload, settings.JWT_SECRET, algorithm='HS256')


def create_refresh_token(user_id: int) -> tuple[str, datetime]:
    """
    Create a long-lived JWT refresh token.
    Returns (token_string, expiry_datetime).
    """
    now = _utc_now()
    expires_at = now + timedelta(days=settings.JWT_REFRESH_EXPIRY_DAYS)
    payload = {
        'sub': user_id,
        'iat': now,
        'exp': expires_at,
        'jti': str(uuid.uuid4()),
        'type': 'refresh',
    }
    token = jwt.encode(payload, settings.JWT_SECRET, algorithm='HS256')
    return token, expires_at


def decode_token(token: str) -> dict | None:
    """
    Decode and validate a JWT token.
    Returns payload dict or None if invalid/expired.
    """
    try:
        payload = jwt.decode(token, settings.JWT_SECRET, algorithms=['HS256'])
        return payload
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None
