from django.utils import timezone
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from .jwt_service import create_access_token, create_refresh_token, decode_token
from .models import User, RefreshToken
from .serializers import (
    RegisterSerializer, LoginSerializer,
    UserProfileSerializer, UpdateProfileSerializer,
    ChangePasswordSerializer,
)
from apps.permissions.decorators import require_auth


class RegisterView(APIView):
    """POST /api/auth/register/"""

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(
            {
                'success': True,
                'message': 'Регистрация прошла успешно.',
                'user': UserProfileSerializer(user).data,
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    """POST /api/auth/login/"""

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data['email'].lower()
        password = serializer.validated_data['password']

        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            return Response(
                {'success': False, 'error': 'Неверный email или пароль.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if not user.is_active:
            return Response(
                {'success': False, 'error': 'Аккаунт деактивирован.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if not user.check_password(password):
            return Response(
                {'success': False, 'error': 'Неверный email или пароль.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        access_token = create_access_token(user.id)
        refresh_token_str, expires_at = create_refresh_token(user.id)

        # Persist refresh token in DB for revocation support
        RefreshToken.objects.create(
            user=user,
            token=refresh_token_str,
            expires_at=expires_at,
        )

        return Response({
            'success': True,
            'access_token': access_token,
            'refresh_token': refresh_token_str,
            'user': UserProfileSerializer(user).data,
        })


class LogoutView(APIView):
    """POST /api/auth/logout/ — revokes the provided refresh token."""

    @require_auth
    def post(self, request):
        refresh_token_str = request.data.get('refresh_token')
        if refresh_token_str:
            RefreshToken.objects.filter(
                user=request.user,
                token=refresh_token_str,
                is_revoked=False,
            ).update(is_revoked=True)

        return Response({'success': True, 'message': 'Выход выполнен.'})


class RefreshTokenView(APIView):
    """POST /api/auth/refresh/ — issue new access token using refresh token."""

    def post(self, request):
        refresh_token_str = request.data.get('refresh_token')
        if not refresh_token_str:
            return Response(
                {'success': False, 'error': 'refresh_token обязателен.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        payload = decode_token(refresh_token_str)
        if not payload or payload.get('type') != 'refresh':
            return Response(
                {'success': False, 'error': 'Недействительный токен.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        try:
            stored = RefreshToken.objects.get(token=refresh_token_str)
        except RefreshToken.DoesNotExist:
            return Response(
                {'success': False, 'error': 'Токен не найден.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if not stored.is_valid:
            return Response(
                {'success': False, 'error': 'Токен отозван или истёк.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        new_access = create_access_token(stored.user_id)
        return Response({'success': True, 'access_token': new_access})


class ProfileView(APIView):
    """GET|PATCH /api/auth/profile/"""

    @require_auth
    def get(self, request):
        return Response({
            'success': True,
            'user': UserProfileSerializer(request.user).data,
        })

    @require_auth
    def patch(self, request):
        serializer = UpdateProfileSerializer(
            request.user, data=request.data, partial=True
        )
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response({
            'success': True,
            'user': UserProfileSerializer(user).data,
        })


class ChangePasswordView(APIView):
    """POST /api/auth/change-password/"""

    @require_auth
    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        if not request.user.check_password(serializer.validated_data['old_password']):
            return Response(
                {'success': False, 'error': 'Старый пароль неверен.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        request.user.set_password(serializer.validated_data['new_password'])
        request.user.save()

        # Revoke all refresh tokens on password change for security
        RefreshToken.objects.filter(user=request.user, is_revoked=False).update(is_revoked=True)

        return Response({'success': True, 'message': 'Пароль изменён. Войдите заново.'})


class DeleteAccountView(APIView):
    """DELETE /api/auth/delete/ — soft delete"""

    @require_auth
    def delete(self, request):
        user = request.user
        # Revoke all tokens first (logout)
        RefreshToken.objects.filter(user=user, is_revoked=False).update(is_revoked=True)
        # Soft delete
        user.soft_delete()
        return Response({'success': True, 'message': 'Аккаунт деактивирован.'})
