# Auth System — Тестовое задание

Backend-приложение с кастомной системой аутентификации и авторизации на Django REST Framework.

---

## Стек

- Python 3.11 / Django 4.2 / DRF 3.15
- PostgreSQL 15
- `bcrypt` — хэширование паролей
- `PyJWT` — создание и проверка JWT-токенов
- Docker + docker-compose

---

## Быстрый старт

```bash
# 1. Скопировать .env
cp .env.example .env

# 2. Запустить через Docker (автоматически создаст БД, применит миграции, засеет данными)
docker-compose up --build

# Либо локально:
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_data
python manage.py runserver
```

### Тестовые пользователи (после seed_data)

| Email                 | Пароль      | Роль    |
|-----------------------|-------------|---------|
| admin@example.com     | Admin123!   | admin   |
| manager@example.com   | Manager123! | manager |
| user@example.com      | User1234!   | user    |
| guest@example.com     | Guest123!   | guest   |

---

## Аутентификация

### Как это работает

1. Пользователь отправляет `POST /api/auth/login/` с email и паролем.
2. Сервер проверяет пароль через `bcrypt.checkpw`.
3. При успехе создаются два токена:
   - **access_token** — короткоживущий JWT (по умолчанию 60 мин), передаётся в каждом запросе в заголовке `Authorization: Bearer <token>`
   - **refresh_token** — долгоживущий JWT (7 дней), хранится в таблице `refresh_tokens`, используется для обновления access-токена
4. При каждом запросе `JWTAuthMiddleware` декодирует токен из заголовка и присваивает `request.user` до вызова view.

### Таблица refresh_tokens

Хранение refresh-токенов в БД позволяет:
- **Logout**: пометить токен как `is_revoked=True`
- **Смена пароля**: отозвать все активные сессии
- **Мягкое удаление**: при деактивации аккаунта все токены отзываются

---

## Авторизация (RBAC)

### Схема базы данных

```
users
  id, last_name, first_name, patronymic, email, password_hash
  role_id → roles.id
  is_active, created_at, updated_at

roles
  id, name (admin | manager | user | guest), description

business_elements
  id, code (products | orders | shops | users | access_rules)
  name, description

access_role_rules
  id
  role_id    → roles.id
  element_id → business_elements.id
  read             — читать свои объекты
  read_all         — читать все объекты
  create           — создавать объекты
  update           — изменять свои объекты
  update_all       — изменять любые объекты
  delete           — удалять свои объекты
  delete_all       — удалять любые объекты

refresh_tokens
  id, user_id → users.id
  token, expires_at, is_revoked, created_at
```

### Матрица прав (после seed_data)

| Ресурс        | admin | manager            | user               | guest      |
|---------------|-------|--------------------|--------------------|------------|
| users         | CRUD all | read_all        | read/update/delete own | —      |
| products      | CRUD all | CRUD + read_all | CRUD own           | read_all   |
| orders        | CRUD all | CRUD + read_all | read/create own    | —          |
| shops         | CRUD all | CRUD + read_all | read_all           | read_all   |
| access_rules  | CRUD all | read own        | —                  | —          |

### Концепция «своё vs всё»

Объекты имеют поле `owner_id` (ссылка на `users.id`).
- Разрешение `read` / `update` / `delete` — только над своими объектами (`owner_id == request.user.id`)
- Разрешение `read_all` / `update_all` / `delete_all` — над любыми объектами

---

## API — Эндпоинты

### Аутентификация

| Метод  | URL                          | Описание                  | Auth |
|--------|------------------------------|---------------------------|------|
| POST   | /api/auth/register/          | Регистрация               | —    |
| POST   | /api/auth/login/             | Вход                      | —    |
| POST   | /api/auth/logout/            | Выход                     | ✓    |
| POST   | /api/auth/refresh/           | Обновить access-токен     | —    |
| GET    | /api/auth/profile/           | Профиль текущего юзера    | ✓    |
| PATCH  | /api/auth/profile/           | Обновить профиль          | ✓    |
| POST   | /api/auth/change-password/   | Сменить пароль            | ✓    |
| DELETE | /api/auth/delete/            | Мягкое удаление аккаунта  | ✓    |

### Управление правами (только admin)

| Метод  | URL                              | Описание                    |
|--------|----------------------------------|-----------------------------|
| GET    | /api/permissions/roles/          | Список ролей                |
| POST   | /api/permissions/roles/          | Создать роль                |
| PATCH  | /api/permissions/roles/<id>/     | Обновить роль               |
| DELETE | /api/permissions/roles/<id>/     | Удалить роль                |
| GET    | /api/permissions/elements/       | Список бизнес-объектов      |
| GET    | /api/permissions/rules/          | Список правил доступа       |
| POST   | /api/permissions/rules/          | Создать правило             |
| PATCH  | /api/permissions/rules/<id>/     | Обновить правило            |
| DELETE | /api/permissions/rules/<id>/     | Удалить правило             |
| POST   | /api/permissions/assign-role/    | Назначить роль пользователю |

### Бизнес-объекты (mock)

| Метод  | URL                           | Описание            | Разрешение          |
|--------|-------------------------------|---------------------|---------------------|
| GET    | /api/business/products/       | Список товаров      | products.read[_all] |
| POST   | /api/business/products/       | Создать товар       | products.create     |
| GET    | /api/business/products/<id>/  | Товар по id         | products.read[_all] |
| PATCH  | /api/business/products/<id>/  | Обновить товар      | products.update[_all]|
| DELETE | /api/business/products/<id>/  | Удалить товар       | products.delete[_all]|
| GET    | /api/business/orders/         | Список заказов      | orders.read[_all]   |
| GET    | /api/business/shops/          | Список магазинов    | shops.read[_all]    |

---

## Примеры запросов

```bash
# Регистрация
curl -X POST http://localhost:8000/api/auth/register/ \
  -H "Content-Type: application/json" \
  -d '{"last_name":"Петров","first_name":"Пётр","email":"p@test.com","password":"Pass1234!","password_confirm":"Pass1234!"}'

# Вход
curl -X POST http://localhost:8000/api/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"Admin123!"}'

# Использование токена
curl http://localhost:8000/api/business/products/ \
  -H "Authorization: Bearer <access_token>"

# Назначить роль (admin)
curl -X POST http://localhost:8000/api/permissions/assign-role/ \
  -H "Authorization: Bearer <admin_token>" \
  -H "Content-Type: application/json" \
  -d '{"user_id": 3, "role_id": 2}'
```

---

## Структура проекта

```
auth_project/
├── config/
│   ├── settings.py          # Настройки Django
│   ├── urls.py              # Корневые маршруты
│   └── exceptions.py        # Кастомный exception handler
├── apps/
│   ├── users/
│   │   ├── models.py        # User, RefreshToken
│   │   ├── jwt_service.py   # Создание/декодирование JWT
│   │   ├── middleware.py    # JWTAuthMiddleware
│   │   ├── serializers.py
│   │   ├── views.py
│   │   └── urls.py
│   ├── permissions/
│   │   ├── models.py        # Role, BusinessElement, AccessRoleRule
│   │   ├── decorators.py    # require_auth, require_permission, require_admin
│   │   ├── serializers.py
│   │   ├── views.py
│   │   ├── urls.py
│   │   └── management/commands/seed_data.py
│   └── business/
│       ├── views.py         # Mock-views: products, orders, shops
│       └── urls.py
├── requirements.txt
├── Dockerfile
├── docker-compose.yml
└── .env.example
```
