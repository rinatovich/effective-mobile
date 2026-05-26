from functools import wraps
from rest_framework.response import Response
from rest_framework import status


# ---------------------------------------------------------------------------
# Core permission checker
# ---------------------------------------------------------------------------

def has_permission(user, element_code: str, action: str, is_own: bool = False) -> bool:
    """
    Check whether `user` is allowed to perform `action` on `element_code`.

    action values: 'read', 'read_all', 'create', 'update', 'update_all',
                   'delete', 'delete_all'

    is_own=True means the object being acted upon belongs to the current user.
    In that case we also accept the non-_all variant of the permission.
    """
    if user is None or not user.is_active:
        return False

    role = user.role
    if role is None:
        return False

    try:
        from .models import AccessRoleRule
        rule = AccessRoleRule.objects.select_related('element').get(
            role=role,
            element__code=element_code,
        )
    except Exception:
        return False

    perm = getattr(rule, action, False)

    # If acting on own resource, also check non-all variant
    if not perm and is_own and action.endswith('_all'):
        own_action = action[:-4]  # e.g. 'read_all' -> 'read'
        perm = getattr(rule, own_action, False)

    return bool(perm)


# ---------------------------------------------------------------------------
# Decorator helpers
# ---------------------------------------------------------------------------

def require_auth(func):
    """Decorator: returns 401 if request.user is not authenticated."""
    @wraps(func)
    def wrapper(self, request, *args, **kwargs):
        if request.user is None:
            return Response(
                {'success': False, 'error': 'Требуется аутентификация.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        return func(self, request, *args, **kwargs)
    return wrapper


def require_permission(element_code: str, action: str):
    """
    Decorator factory: checks RBAC permission after authentication.
    Usage:
        @require_permission('products', 'read_all')
        def get(self, request): ...
    """
    def decorator(func):
        @wraps(func)
        def wrapper(self, request, *args, **kwargs):
            if request.user is None:
                return Response(
                    {'success': False, 'error': 'Требуется аутентификация.'},
                    status=status.HTTP_401_UNAUTHORIZED,
                )
            if not has_permission(request.user, element_code, action):
                return Response(
                    {'success': False, 'error': 'Доступ запрещён.'},
                    status=status.HTTP_403_FORBIDDEN,
                )
            return func(self, request, *args, **kwargs)
        return wrapper
    return decorator


def is_admin(user) -> bool:
    """Helper: check if user has admin role."""
    return user is not None and user.role is not None and user.role.name == 'admin'


def require_admin(func):
    """Decorator: only admin role allowed."""
    @wraps(func)
    def wrapper(self, request, *args, **kwargs):
        if request.user is None:
            return Response(
                {'success': False, 'error': 'Требуется аутентификация.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        if not is_admin(request.user):
            return Response(
                {'success': False, 'error': 'Только для администраторов.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        return func(self, request, *args, **kwargs)
    return wrapper
