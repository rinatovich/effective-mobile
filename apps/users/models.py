import bcrypt
from django.db import models
from django.utils import timezone


class User(models.Model):
    """
    Custom user model. We don't use AbstractUser intentionally
    to implement authentication ourselves.
    """
    last_name = models.CharField('Фамилия', max_length=100)
    first_name = models.CharField('Имя', max_length=100)
    patronymic = models.CharField('Отчество', max_length=100, blank=True, default='')
    email = models.EmailField('Email', unique=True)
    password_hash = models.CharField('Хэш пароля', max_length=255)
    role = models.ForeignKey(
        'permissions.Role',
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='users',
        verbose_name='Роль',
    )
    is_active = models.BooleanField('Активен', default=True)
    created_at = models.DateTimeField('Дата регистрации', auto_now_add=True)
    updated_at = models.DateTimeField('Дата обновления', auto_now=True)

    class Meta:
        db_table = 'users'
        verbose_name = 'Пользователь'
        verbose_name_plural = 'Пользователи'

    def __str__(self):
        return f'{self.full_name} <{self.email}>'

    @property
    def full_name(self):
        parts = [self.last_name, self.first_name]
        if self.patronymic:
            parts.append(self.patronymic)
        return ' '.join(parts)

    def set_password(self, raw_password: str) -> None:
        """Hash password using bcrypt and store it."""
        salt = bcrypt.gensalt()
        self.password_hash = bcrypt.hashpw(
            raw_password.encode('utf-8'), salt
        ).decode('utf-8')

    def check_password(self, raw_password: str) -> bool:
        """Verify raw password against stored bcrypt hash."""
        return bcrypt.checkpw(
            raw_password.encode('utf-8'),
            self.password_hash.encode('utf-8'),
        )

    def soft_delete(self):
        """Soft delete: mark as inactive, do not remove from DB."""
        self.is_active = False
        self.save(update_fields=['is_active', 'updated_at'])


class RefreshToken(models.Model):
    """
    Stores refresh tokens to allow logout and token revocation.
    One user can have multiple active sessions (different devices).
    """
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='refresh_tokens',
    )
    token = models.CharField(max_length=512, unique=True)
    expires_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)
    is_revoked = models.BooleanField(default=False)

    class Meta:
        db_table = 'refresh_tokens'
        verbose_name = 'Refresh-токен'
        verbose_name_plural = 'Refresh-токены'

    @property
    def is_expired(self):
        return timezone.now() > self.expires_at

    @property
    def is_valid(self):
        return not self.is_revoked and not self.is_expired
