# Effective Mobile — Auth & RBAC System

Полнофункциональное веб-приложение с кастомной системой аутентификации на JWT и ролевой моделью доступа (RBAC). Разработано как тестовое задание — без использования `django.contrib.auth`, всё реализовано с нуля.

---

## Содержание

- [Технологии](#технологии)
- [Быстрый старт](#быстрый-старт)
- [Переменные окружения](#переменные-окружения)
- [Архитектура проекта](#архитектура-проекта)
- [Как работает аутентификация](#как-работает-аутентификация)
- [Как работает авторизация RBAC](#как-работает-авторизация-rbac)
- [Тестовые пользователи](#тестовые-пользователи)
- [Матрица прав](#матрица-прав)
- [API — полная документация](#api--полная-документация)
- [Frontend](#frontend)
- [База данных — схема](#база-данных--схема)

---

## Технологии

| Слой | Технология | Зачем |
|---|---|---|
| **Backend** | Python 3.11, Django 4.2, DRF 3.15 | REST API |
| **База данных** | PostgreSQL 15 | Хранение данных |
| **Аутентификация** | PyJWT 2.8, bcrypt 4.1 | JWT-токены, хэширование паролей |
| **Frontend** | React 18, Vite 5 | SPA-интерфейс |
| **Веб-сервер** | nginx (alpine) | Раздача статики, проксирование API |
| **Контейнеризация** | Docker, docker-compose 3.9 | Изолированный запуск всех сервисов |

---

## Быстрый старт

### Через Docker (рекомендуется)

Требования: **Docker** и **docker-compose**.

```bash
# 1. Клонировать / распаковать проект
cd effective-mobile

# 2. Создать файл окружения из примера
cp .env.example .env

# 3. Запустить все сервисы одной командой
docker-compose up --build
```

Docker автоматически выполнит:
1. Поднимет **PostgreSQL** и дождётся его готовности (healthcheck)
2. Применит **миграции** (`python manage.py migrate`)
3. Создаст тестовые данные (`python manage.py seed_data`)
4. Запустит **Django** на порту 8000
5. Соберёт **React**-приложение через Vite
6. Раздаст фронтенд через **nginx** на порту 3000

После запуска открыть в браузере:

```
http://localhost:3000       ← Веб-интерфейс (React)
http://localhost:8000/api/  ← REST API (Django)
```

### Локально без Docker

```bash
# Backend
pip install -r requirements.txt
cp .env.example .env
# Указать локальные параметры БД в .env, затем:
python manage.py migrate
python manage.py seed_data
python manage.py runserver

# Frontend (в отдельном терминале)
cd frontend
npm install
npm run dev   # http://localhost:3000
```

> При локальном запуске фронтенда Vite проксирует `/api/` на `http://web:8000`.
> Для локальной разработки измените в `frontend/vite.config.js` target на `http://localhost:8000`.

---

## Переменные окружения

Файл `.env` (создаётся из `.env.example`):

```env
# Django
SECRET_KEY=django-insecure-change-me-in-production
DEBUG=True
ALLOWED_HOSTS=*

# База данных PostgreSQL
DB_NAME=auth_db
DB_USER=postgres
DB_PASSWORD=postgres
DB_HOST=localhost        # В Docker автоматически заменяется на "db"
DB_PORT=5432

# JWT настройки
JWT_SECRET=jwt-super-secret-change-me-in-production
JWT_ACCESS_EXPIRY_MINUTES=60    # Access-токен живёт 60 минут
JWT_REFRESH_EXPIRY_DAYS=7       # Refresh-токен живёт 7 дней
```

> **Важно:** В production обязательно замените `SECRET_KEY` и `JWT_SECRET` на случайные строки длиной не менее 50 символов.

---

## Архитектура проекта

```
effective-mobile/
│
├── config/                        # Конфигурация Django
│   ├── settings.py                # Настройки: БД, JWT, CORS, приложения
│   ├── urls.py                    # Корневой роутер: /api/auth/, /api/permissions/, /api/business/
│   ├── exceptions.py              # Единый формат ошибок: {success, error, status_code}
│   └── wsgi.py
│
├── apps/
│   ├── users/                     # Приложение аутентификации
│   │   ├── models.py              # Модели User и RefreshToken
│   │   ├── jwt_service.py         # Создание и декодирование JWT (HS256)
│   │   ├── middleware.py          # JWTAuthMiddleware — парсит токен, ставит request.user
│   │   ├── serializers.py         # Валидация: регистрация, логин, смена пароля
│   │   ├── views.py               # 7 эндпоинтов аутентификации
│   │   └── urls.py
│   │
│   ├── permissions/               # Приложение ролей и RBAC
│   │   ├── models.py              # Модели Role, BusinessElement, AccessRoleRule
│   │   ├── decorators.py          # @require_auth, @require_admin, @require_permission(...)
│   │   ├── serializers.py
│   │   ├── views.py               # CRUD для ролей, правил, назначение ролей
│   │   ├── urls.py
│   │   └── management/
│   │       └── commands/
│   │           └── seed_data.py   # Начальное заполнение БД тестовыми данными
│   │
│   └── business/                  # Бизнес-объекты (демо RBAC в действии)
│       ├── views.py               # Товары, заказы, магазины с проверкой прав
│       └── urls.py
│
├── frontend/                      # React SPA
│   ├── src/
│   │   ├── api.js                 # API-клиент: fetch + авто-refresh токена
│   │   ├── App.jsx                # Корневой компонент, роутинг по табам
│   │   ├── pages/
│   │   │   ├── Auth.jsx           # Вход / регистрация
│   │   │   ├── Products.jsx       # Список товаров, CRUD с учётом прав
│   │   │   ├── Business.jsx       # Заказы и магазины
│   │   │   ├── Profile.jsx        # Профиль, смена пароля, деактивация
│   │   │   └── Admin.jsx          # Управление ролями, матрица RBAC (только admin)
│   │   └── components/
│   │       └── Sidebar.jsx        # Боковая навигация
│   ├── Dockerfile                 # Многоэтапная сборка: Node → nginx
│   ├── nginx.conf                 # SPA-роутинг + проксирование /api/ на backend
│   └── package.json
│
├── Dockerfile                     # Backend: python:3.11-slim
├── docker-compose.yml             # Три сервиса: db, web, frontend
├── requirements.txt
└── .env.example
```

---

## Как работает аутентификация

Система аутентификации реализована **полностью с нуля**, без `django.contrib.auth`.

### Регистрация

```
POST /api/auth/register/
    │
    ├─ RegisterSerializer валидирует поля (длина, уникальность email, совпадение паролей)
    ├─ user.set_password() → bcrypt.hashpw(password, salt) → сохраняет хэш
    ├─ Назначает роль "user" по умолчанию
    └─ Возвращает профиль пользователя
```

Пароль никогда не хранится в открытом виде — только bcrypt-хэш с солью.

### Вход и токены

```
POST /api/auth/login/
    │
    ├─ Ищет пользователя по email
    ├─ user.check_password() → bcrypt.checkpw(raw, hash)
    ├─ create_access_token(user_id)  → JWT {sub, iat, exp, jti, type:"access"}  — живёт 60 мин
    ├─ create_refresh_token(user_id) → JWT {sub, iat, exp, jti, type:"refresh"} — живёт 7 дней
    ├─ Сохраняет refresh_token в таблице refresh_tokens (для возможности отзыва)
    └─ Возвращает оба токена + профиль
```

### Как токен проверяется при каждом запросе

Middleware `JWTAuthMiddleware` встроен в цепочку Django и срабатывает **до** любого view:

```python
# middleware.py
request.user = SimpleLazyObject(lambda: get_user_from_request(request))
```

`SimpleLazyObject` означает, что запрос к БД происходит только при первом обращении к `request.user` — не при каждом запросе подряд.

Логика `get_user_from_request`:
1. Читает заголовок `Authorization: Bearer <token>`
2. Декодирует JWT через `PyJWT` с проверкой подписи и срока действия
3. Проверяет что `payload.type == "access"` (не refresh)
4. Загружает пользователя из БД по `payload.sub` (user_id)
5. Проверяет `is_active=True`

### Обновление access-токена

```
POST /api/auth/refresh/
    Body: { "refresh_token": "..." }
    │
    ├─ Декодирует refresh JWT
    ├─ Находит запись в таблице refresh_tokens
    ├─ Проверяет is_revoked=False и что токен не истёк
    └─ Возвращает новый access_token
```

Фронтенд (`api.js`) делает это автоматически: при получении `401` он вызывает `/refresh/`, получает новый access-токен и повторяет исходный запрос прозрачно для пользователя.

### Выход и отзыв токенов

| Событие | Что происходит с токенами |
|---|---|
| `POST /api/auth/logout/` | Текущий refresh-токен помечается `is_revoked=True` |
| `POST /api/auth/change-password/` | **Все** refresh-токены пользователя отзываются → принудительный logout везде |
| `DELETE /api/auth/delete/` | Все токены отзываются, пользователь помечается `is_active=False` (soft delete) |

---

## Как работает авторизация RBAC

### Три уровня проверки

В `apps/permissions/decorators.py` определены три декоратора:

```python
@require_auth
# Проверяет только: пользователь аутентифицирован?
# Если нет → 401 Unauthorized

@require_admin
# Проверяет: аутентифицирован + role.name == "admin"?
# Если нет → 403 Forbidden

@require_permission('products', 'create')
# Проверяет: есть ли у роли пользователя право 'create' на 'products'?
# Если нет → 403 Forbidden
```

### Функция has_permission

Центральная функция проверки прав:

```python
def has_permission(user, element_code: str, action: str) -> bool:
    # 1. Получает роль пользователя
    # 2. Находит запись AccessRoleRule для (role, element_code)
    # 3. Читает булево поле action (например rule.read_all)
    # 4. Возвращает True/False
```

### Концепция «своё vs всё»

Бизнес-объекты имеют поле `owner_id`. Разрешения делятся на два уровня:

| Разрешение | Что даёт |
|---|---|
| `read` | Видеть только свои объекты (`owner_id == request.user.id`) |
| `read_all` | Видеть все объекты всех пользователей |
| `update` | Редактировать только свои |
| `update_all` | Редактировать любые |
| `delete` | Удалять только свои |
| `delete_all` | Удалять любые |
| `create` | Создавать новые объекты |

Пример из `ProductListView`:
```python
can_read_all = has_permission(request.user, 'products', 'read_all')
can_read     = has_permission(request.user, 'products', 'read')

products = MOCK_PRODUCTS                                     # если read_all
products = [p for p in MOCK_PRODUCTS if p['owner_id'] == user.id]  # если только read
```

---

## Тестовые пользователи

Создаются автоматически при `python manage.py seed_data`:

| Email | Пароль | Роль | Что может |
|---|---|---|---|
| `admin@example.com` | `Admin123!` | **admin** | Всё. CRUD любых объектов, управление ролями и правами |
| `manager@example.com` | `Manager123!` | **manager** | Просматривает всех пользователей, полный CRUD товаров/заказов/магазинов |
| `user@example.com` | `User1234!` | **user** | CRUD только своих товаров, создание заказов, чтение магазинов |
| `guest@example.com` | `Guest123!` | **guest** | Только чтение товаров и магазинов (без авторизации недоступно) |

> При регистрации через API новый пользователь автоматически получает роль **user**.

---

## Матрица прав

Полная матрица после `seed_data`:

| Ресурс | admin | manager | user | guest |
|---|---|---|---|---|
| **users** | ✅ CRUD all | 👁 read_all | ✏️ update/delete own | ❌ |
| **products** | ✅ CRUD all | ✅ CRUD all | ✅ CRUD own | 👁 read_all |
| **orders** | ✅ CRUD all | ✅ CRUD all | 👁 read own + create | ❌ |
| **shops** | ✅ CRUD all | ✅ CRUD all | 👁 read_all | 👁 read_all |
| **access_rules** | ✅ CRUD all | 👁 read own | ❌ | ❌ |

Матрицу можно изменять в реальном времени через панель администратора в веб-интерфейсе или через API.

---

## API — полная документация

Базовый URL: `http://localhost:8000`

Все ответы имеют единый формат:
```json
{ "success": true,  "data": {...} }
{ "success": false, "error": "Описание ошибки" }
```

---

### Аутентификация

#### `POST /api/auth/register/`

Регистрация нового пользователя. Не требует токена. Автоматически назначается роль `user`.

**Тело запроса:**
```json
{
  "last_name":        "Иванов",
  "first_name":       "Иван",
  "patronymic":       "Иванович",
  "email":            "ivan@example.com",
  "password":         "SecurePass123!",
  "password_confirm": "SecurePass123!"
}
```

**Ответ `201 Created`:**
```json
{
  "success": true,
  "message": "Регистрация прошла успешно.",
  "user": {
    "id": 5,
    "last_name": "Иванов",
    "first_name": "Иван",
    "patronymic": "Иванович",
    "email": "ivan@example.com",
    "role_name": "user",
    "full_name": "Иванов Иван Иванович",
    "is_active": true,
    "created_at": "2026-05-26T10:00:00Z"
  }
}
```

**Ошибки:** `400` — email уже занят, пароли не совпадают, поле короче минимума.

---

#### `POST /api/auth/login/`

**Тело запроса:**
```json
{
  "email":    "admin@example.com",
  "password": "Admin123!"
}
```

**Ответ `200 OK`:**
```json
{
  "success": true,
  "access_token":  "eyJhbGci...",
  "refresh_token": "eyJhbGci...",
  "user": { ...профиль... }
}
```

**Ошибки:** `401` — неверный email/пароль, аккаунт деактивирован.

---

#### `POST /api/auth/logout/` 🔒

Отзывает текущий refresh-токен.

**Заголовок:** `Authorization: Bearer <access_token>`

**Тело:**
```json
{ "refresh_token": "eyJhbGci..." }
```

**Ответ `200 OK`:**
```json
{ "success": true, "message": "Выход выполнен." }
```

---

#### `POST /api/auth/refresh/`

Получить новый access-токен без повторного входа.

**Тело:**
```json
{ "refresh_token": "eyJhbGci..." }
```

**Ответ `200 OK`:**
```json
{ "success": true, "access_token": "eyJhbGci..." }
```

**Ошибки:** `401` — токен истёк, отозван или не найден.

---

#### `GET /api/auth/profile/` 🔒

Получить профиль текущего пользователя.

**Ответ `200 OK`:**
```json
{
  "success": true,
  "user": {
    "id": 1,
    "last_name": "Adminов",
    "first_name": "Админ",
    "email": "admin@example.com",
    "role_name": "admin",
    "full_name": "Adminов Админ Adminович",
    "is_active": true,
    "created_at": "2026-05-26T09:00:00Z"
  }
}
```

---

#### `PATCH /api/auth/profile/` 🔒

Обновить имя/фамилию/отчество. Email и роль через этот эндпоинт не меняются.

**Тело (все поля опциональны):**
```json
{
  "first_name": "Александр",
  "last_name":  "Новиков",
  "patronymic": "Петрович"
}
```

---

#### `POST /api/auth/change-password/` 🔒

После успешной смены все refresh-токены пользователя отзываются (принудительный logout везде).

**Тело:**
```json
{
  "old_password":         "Admin123!",
  "new_password":         "NewPass456!",
  "new_password_confirm": "NewPass456!"
}
```

**Ответ:** `200 OK` + `{ "success": true, "message": "Пароль изменён. Войдите заново." }`

---

#### `DELETE /api/auth/delete/` 🔒

Мягкое удаление — аккаунт помечается `is_active=False`, из БД не удаляется. Все токены отзываются.

**Ответ:** `200 OK` + `{ "success": true, "message": "Аккаунт деактивирован." }`

---

### Управление правами (только admin 👑)

Все эндпоинты этой группы требуют роли `admin`.

---

#### `GET /api/permissions/roles/`

Список всех ролей.

```json
{
  "success": true,
  "roles": [
    { "id": 1, "name": "admin",   "description": "Полный доступ ко всем ресурсам системы" },
    { "id": 2, "name": "manager", "description": "Управление товарами, заказами и магазинами" },
    { "id": 3, "name": "user",    "description": "Доступ к своим ресурсам" },
    { "id": 4, "name": "guest",   "description": "Только чтение публичных данных" }
  ]
}
```

#### `POST /api/permissions/roles/`

Создать новую роль.

```json
{ "name": "moderator", "description": "Модератор контента" }
```

#### `PATCH /api/permissions/roles/<id>/`

Обновить роль. `DELETE /api/permissions/roles/<id>/` — удалить.

---

#### `GET /api/permissions/elements/`

Список бизнес-объектов (защищённых ресурсов системы).

```json
{
  "success": true,
  "elements": [
    { "id": 1, "code": "users",        "name": "Пользователи" },
    { "id": 2, "code": "products",     "name": "Товары" },
    { "id": 3, "code": "orders",       "name": "Заказы" },
    { "id": 4, "code": "shops",        "name": "Магазины" },
    { "id": 5, "code": "access_rules", "name": "Правила доступа" }
  ]
}
```

---

#### `GET /api/permissions/rules/?role_id=2`

Список правил доступа. Фильтр по `role_id` опционален.

```json
{
  "success": true,
  "rules": [
    {
      "id": 6,
      "role": { "id": 2, "name": "manager" },
      "element": { "id": 2, "code": "products" },
      "read": true,
      "read_all": true,
      "create": true,
      "update": true,
      "update_all": true,
      "delete": true,
      "delete_all": false
    }
  ]
}
```

#### `PATCH /api/permissions/rules/<id>/`

Изменить отдельные флаги правила.

```json
{ "read_all": true, "delete_all": false }
```

---

#### `POST /api/permissions/assign-role/`

Назначить роль пользователю.

```json
{ "user_id": 5, "role_id": 2 }
```

**Ответ:**
```json
{ "success": true, "message": "Роль \"manager\" назначена пользователю ivan@example.com." }
```

---

### Бизнес-объекты (mock-данные)

> Данные хранятся в памяти (`MOCK_PRODUCTS`, `MOCK_ORDERS`, `MOCK_SHOPS` в `business/views.py`).
> Создание/изменение/удаление имитируются — в БД не сохраняются. Это демонстрация работы RBAC.

---

#### `GET /api/business/products/`

Требует `read` или `read_all`. Возвращает все товары (при `read_all`) или только свои (при `read`).

```json
{
  "success": true,
  "count": 3,
  "products": [
    { "id": 1, "name": "Ноутбук Dell XPS",     "price": 1500.0, "owner_id": 2 },
    { "id": 2, "name": "Смартфон Samsung S24",  "price": 900.0,  "owner_id": 3 },
    { "id": 3, "name": "Монитор LG 27\"",       "price": 400.0,  "owner_id": 2 }
  ]
}
```

#### `POST /api/business/products/`

Требует `create`.

```json
{ "name": "Клавиатура Keychron", "price": 150.0 }
```

#### `GET /api/business/products/<id>/`

Требует `read` (свой) или `read_all` (любой).

#### `PATCH /api/business/products/<id>/`

Требует `update` (свой) или `update_all` (любой).

#### `DELETE /api/business/products/<id>/`

Требует `delete` (свой) или `delete_all` (любой).

---

#### `GET /api/business/orders/`

Требует `read` или `read_all` на ресурс `orders`.

```json
{
  "success": true,
  "count": 2,
  "orders": [
    { "id": 1, "product_id": 1, "status": "completed", "owner_id": 2 },
    { "id": 2, "product_id": 2, "status": "pending",   "owner_id": 3 }
  ]
}
```

---

#### `GET /api/business/shops/`

Требует `read` или `read_all` на ресурс `shops`.

```json
{
  "success": true,
  "count": 2,
  "shops": [
    { "id": 1, "name": "TechWorld", "city": "Москва",   "owner_id": 2 },
    { "id": 2, "name": "GadgetHub", "city": "Ташкент",  "owner_id": 3 }
  ]
}
```

---

## Frontend

React SPA с тёмной темой в стиле developer-tool.

### Страницы и функциональность

| Страница | Доступ | Возможности |
|---|---|---|
| **Вход** | Все | Форма логина с кнопками быстрого входа под каждую роль |
| **Регистрация** | Все | Полная форма, автоматический redirect после регистрации |
| **Товары** | Авторизованные | Список с фильтрацией по правам, создание (если есть право), удаление |
| **Заказы** | Авторизованные | Просмотр заказов в зависимости от роли |
| **Магазины** | Авторизованные | Карточки магазинов |
| **Профиль** | Авторизованные | Редактирование ФИО, смена пароля, деактивация аккаунта |
| **Роли** (admin) | Только admin | Список ролей, создание, удаление, назначение роли пользователю |
| **Права доступа** (admin) | Только admin | Интерактивная матрица RBAC с чекбоксами — изменения применяются сразу |

### Авто-обновление токена

`api.js` реализует прозрачное обновление токена:

```
Запрос → 401 Unauthorized
    → POST /api/auth/refresh/ с refresh_token
    → Получен новый access_token
    → Повтор исходного запроса с новым токеном
    → Пользователь ничего не заметил
```

Если refresh тоже истёк — пользователь автоматически перенаправляется на страницу входа.

### Docker-сборка фронтенда

Используется многоэтапная сборка (`frontend/Dockerfile`):

```dockerfile
# Этап 1: сборка
FROM node:20-alpine AS builder
RUN npm install && npm run build    # Vite компилирует React в статику

# Этап 2: раздача
FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
```

nginx настроен на:
- Проксирование `/api/` → `http://web:8000` (Django)
- SPA-роутинг: все прочие пути возвращают `index.html`
- Кэширование статики (JS/CSS) на 1 год

---

## База данных — схема

```
┌─────────────────────────────────────────┐
│                  roles                  │
│  id   name(unique)   description        │
└────────────────┬────────────────────────┘
                 │ FK role_id
                 ▼
┌─────────────────────────────────────────┐
│                  users                  │
│  id   last_name   first_name            │
│  patronymic   email(unique)             │
│  password_hash   is_active              │
│  created_at   updated_at               │
│  role_id → roles.id (SET NULL)         │
└──────────────────┬──────────────────────┘
                   │ FK user_id
          ┌────────┘
          ▼
┌──────────────────────────┐
│      refresh_tokens      │
│  id   token(unique)      │
│  expires_at              │
│  is_revoked   created_at │
│  user_id → users.id      │
└──────────────────────────┘

┌──────────────────────────────────────────────────────────┐
│                   business_elements                      │
│  id   code(unique)   name   description                  │
│  ("users","products","orders","shops","access_rules")    │
└───────────────────────────┬──────────────────────────────┘
                            │ FK element_id
                            ▼
┌──────────────────────────────────────────────────────────┐
│                    access_role_rules                     │
│  id   role_id → roles.id   element_id → business_elements│
│  read   read_all   create                                │
│  update   update_all   delete   delete_all               │
│  UNIQUE (role_id, element_id)                            │
└──────────────────────────────────────────────────────────┘
```

---

## Примеры запросов (curl)

```bash
# Регистрация
curl -X POST http://localhost:8000/api/auth/register/ \
  -H "Content-Type: application/json" \
  -d '{
    "last_name": "Петров",
    "first_name": "Пётр",
    "patronymic": "Петрович",
    "email": "petr@example.com",
    "password": "Petr1234!",
    "password_confirm": "Petr1234!"
  }'

# Вход
TOKEN=$(curl -s -X POST http://localhost:8000/api/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"Admin123!"}' \
  | python3 -c "import sys,json; print(json.load(sys.stdin)['access_token'])")

# Запрос с токеном
curl http://localhost:8000/api/business/products/ \
  -H "Authorization: Bearer $TOKEN"

# Назначить роль (admin)
curl -X POST http://localhost:8000/api/permissions/assign-role/ \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"user_id": 5, "role_id": 2}'

# Изменить право доступа (admin)
curl -X PATCH http://localhost:8000/api/permissions/rules/6/ \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"delete_all": true}'
```
