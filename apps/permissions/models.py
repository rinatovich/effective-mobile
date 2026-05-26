from django.db import models


class Role(models.Model):
    """
    User roles: admin, manager, user, guest.
    Roles are assigned to users and define what they can do.
    """
    name = models.CharField('Название', max_length=50, unique=True)
    description = models.TextField('Описание', blank=True)

    class Meta:
        db_table = 'roles'
        verbose_name = 'Роль'
        verbose_name_plural = 'Роли'

    def __str__(self):
        return self.name


class BusinessElement(models.Model):
    """
    Represents a protected resource/module in the system.
    Examples: users, products, orders, shops, access_rules.
    The 'code' field is the programmatic identifier used in permission checks.
    """
    name = models.CharField('Название', max_length=100)
    code = models.CharField('Код', max_length=50, unique=True)
    description = models.TextField('Описание', blank=True)

    class Meta:
        db_table = 'business_elements'
        verbose_name = 'Бизнес-объект'
        verbose_name_plural = 'Бизнес-объекты'

    def __str__(self):
        return f'{self.name} ({self.code})'


class AccessRoleRule(models.Model):
    """
    RBAC access rules: what a given role can do with a given business element.

    Permission columns:
    - read              : can read resources created by themselves
    - read_all          : can read ALL resources (not only own)
    - create            : can create new resources
    - update            : can update resources they own
    - update_all        : can update ANY resource
    - delete            : can delete resources they own
    - delete_all        : can delete ANY resource

    The 'owner' concept: records that have an owner_id FK to users.id
    are considered "owned". Without *_all permissions the user can only
    interact with records where owner_id == request.user.id.
    """
    role = models.ForeignKey(
        Role,
        on_delete=models.CASCADE,
        related_name='access_rules',
        verbose_name='Роль',
    )
    element = models.ForeignKey(
        BusinessElement,
        on_delete=models.CASCADE,
        related_name='access_rules',
        verbose_name='Бизнес-объект',
    )

    # Fine-grained permission flags
    read = models.BooleanField('Читать своё', default=False)
    read_all = models.BooleanField('Читать всё', default=False)
    create = models.BooleanField('Создавать', default=False)
    update = models.BooleanField('Изменять своё', default=False)
    update_all = models.BooleanField('Изменять всё', default=False)
    delete = models.BooleanField('Удалять своё', default=False)
    delete_all = models.BooleanField('Удалять всё', default=False)

    class Meta:
        db_table = 'access_role_rules'
        verbose_name = 'Правило доступа'
        verbose_name_plural = 'Правила доступа'
        unique_together = [('role', 'element')]

    def __str__(self):
        return f'{self.role.name} → {self.element.code}'

    def to_dict(self):
        return {
            'id': self.id,
            'role': self.role.name,
            'element': self.element.code,
            'read': self.read,
            'read_all': self.read_all,
            'create': self.create,
            'update': self.update,
            'update_all': self.update_all,
            'delete': self.delete,
            'delete_all': self.delete_all,
        }
