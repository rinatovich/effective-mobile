from django.utils.functional import SimpleLazyObject
from .jwt_service import decode_token


def get_user_from_request(request):
    """
    Extract and validate JWT from Authorization header.
    Returns User instance or None.
    Lazy import to avoid circular imports at module load time.
    """
    from .models import User

    auth_header = request.META.get('HTTP_AUTHORIZATION', '')
    if not auth_header.startswith('Bearer '):
        return None

    token = auth_header.split(' ', 1)[1]
    payload = decode_token(token)

    if payload is None or payload.get('type') != 'access':
        return None

    user_id = payload.get('sub')
    try:
        user = User.objects.select_related('role').get(pk=user_id, is_active=True)
        return user
    except User.DoesNotExist:
        return None


class JWTAuthMiddleware:
    """
    Custom middleware that attaches request.user before any view processes
    the request. Uses SimpleLazyObject so DB is only hit when user is accessed.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        request.user = SimpleLazyObject(lambda: get_user_from_request(request))
        response = self.get_response(request)
        return response
