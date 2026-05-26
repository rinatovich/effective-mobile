"""
Management command: python manage.py seed_data

Populates the database with:
- 4 roles: admin, manager, user, guest
- 5 business elements: users, products, orders, shops, access_rules
- Fine-grained access rules per role
- 4 test users (one per role)
"""
from django.core.management.base import BaseCommand

from apps.permissions.models import Role, BusinessElement, AccessRoleRule
from apps.users.models import User


ROLES = [
    {'name': 'admin', 'description': 'Полный доступ ко всем ресурсам системы'},
    {'name': 'manager', 'description': 'Управление товарами, заказами и магазинами'},
    {'name': 'user', 'description': 'Доступ к своим ресурсам'},
    {'name': 'guest', 'description': 'Только чтение публичных данных'},
]

ELEMENTS = [
    {'code': 'users',        'name': 'Пользователи',    'description': 'CRUD пользователей'},
    {'code': 'products',     'name': 'Товары',           'description': 'Каталог товаров'},
    {'code': 'orders',       'name': 'Заказы',           'description': 'Заказы клиентов'},
    {'code': 'shops',        'name': 'Магазины',         'description': 'Список магазинов'},
    {'code': 'access_rules', 'name': 'Правила доступа',  'description': 'Управление RBAC'},
]

# access rules: {role_name: {element_code: {permission: bool}}}
ACCESS_MATRIX = {
    'admin': {
        'users':        dict(read=True, read_all=True, create=True, update=True, update_all=True, delete=True, delete_all=True),
        'products':     dict(read=True, read_all=True, create=True, update=True, update_all=True, delete=True, delete_all=True),
        'orders':       dict(read=True, read_all=True, create=True, update=True, update_all=True, delete=True, delete_all=True),
        'shops':        dict(read=True, read_all=True, create=True, update=True, update_all=True, delete=True, delete_all=True),
        'access_rules': dict(read=True, read_all=True, create=True, update=True, update_all=True, delete=True, delete_all=True),
    },
    'manager': {
        'users':        dict(read=True, read_all=True, create=False, update=False, update_all=False, delete=False, delete_all=False),
        'products':     dict(read=True, read_all=True, create=True,  update=True,  update_all=True,  delete=True,  delete_all=False),
        'orders':       dict(read=True, read_all=True, create=True,  update=True,  update_all=True,  delete=True,  delete_all=False),
        'shops':        dict(read=True, read_all=True, create=True,  update=True,  update_all=True,  delete=False, delete_all=False),
        'access_rules': dict(read=True, read_all=False, create=False, update=False, update_all=False, delete=False, delete_all=False),
    },
    'user': {
        'users':        dict(read=True,  read_all=False, create=False, update=True,  update_all=False, delete=True,  delete_all=False),
        'products':     dict(read=True,  read_all=False, create=True,  update=True,  update_all=False, delete=True,  delete_all=False),
        'orders':       dict(read=True,  read_all=False, create=True,  update=False, update_all=False, delete=False, delete_all=False),
        'shops':        dict(read=True,  read_all=True,  create=False, update=False, update_all=False, delete=False, delete_all=False),
        'access_rules': dict(read=False, read_all=False, create=False, update=False, update_all=False, delete=False, delete_all=False),
    },
    'guest': {
        'users':        dict(read=False, read_all=False, create=False, update=False, update_all=False, delete=False, delete_all=False),
        'products':     dict(read=True,  read_all=True,  create=False, update=False, update_all=False, delete=False, delete_all=False),
        'orders':       dict(read=False, read_all=False, create=False, update=False, update_all=False, delete=False, delete_all=False),
        'shops':        dict(read=True,  read_all=True,  create=False, update=False, update_all=False, delete=False, delete_all=False),
        'access_rules': dict(read=False, read_all=False, create=False, update=False, update_all=False, delete=False, delete_all=False),
    },
}

TEST_USERS = [
    {'last_name': 'Adminов',   'first_name': 'Админ',    'patronymic': 'Adminович',  'email': 'admin@example.com',   'password': 'Admin123!',   'role': 'admin'},
    {'last_name': 'Менеджер',  'first_name': 'Менеджер', 'patronymic': 'Менеджерович','email': 'manager@example.com', 'password': 'Manager123!', 'role': 'manager'},
    {'last_name': 'Иванов',    'first_name': 'Иван',     'patronymic': 'Иванович',   'email': 'user@example.com',    'password': 'User1234!',   'role': 'user'},
    {'last_name': 'Гостев',    'first_name': 'Гость',    'patronymic': '',           'email': 'guest@example.com',   'password': 'Guest123!',   'role': 'guest'},
]


class Command(BaseCommand):
    help = 'Seed database with roles, business elements, access rules, and test users'

    def handle(self, *args, **options):
        self.stdout.write('--- Seeding roles ---')
        role_map = {}
        for data in ROLES:
            role, created = Role.objects.get_or_create(name=data['name'], defaults=data)
            role_map[role.name] = role
            self.stdout.write(f'  {"Created" if created else "Exists"}: {role.name}')

        self.stdout.write('--- Seeding business elements ---')
        element_map = {}
        for data in ELEMENTS:
            el, created = BusinessElement.objects.get_or_create(code=data['code'], defaults=data)
            element_map[el.code] = el
            self.stdout.write(f'  {"Created" if created else "Exists"}: {el.code}')

        self.stdout.write('--- Seeding access rules ---')
        for role_name, elements in ACCESS_MATRIX.items():
            role = role_map[role_name]
            for element_code, perms in elements.items():
                element = element_map[element_code]
                rule, created = AccessRoleRule.objects.update_or_create(
                    role=role, element=element, defaults=perms
                )
                self.stdout.write(f'  {"Created" if created else "Updated"}: {role_name} → {element_code}')

        self.stdout.write('--- Seeding test users ---')
        for data in TEST_USERS:
            role = role_map[data.pop('role')]
            password = data.pop('password')
            user, created = User.objects.get_or_create(
                email=data['email'],
                defaults={**data, 'role': role},
            )
            if created:
                user.set_password(password)
                user.save()
                self.stdout.write(f'  Created: {user.email} (role={role.name}, password={password})')
            else:
                self.stdout.write(f'  Exists:  {user.email}')

        self.stdout.write(self.style.SUCCESS('\nDone! Database seeded successfully.'))
