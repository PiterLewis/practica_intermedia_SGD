# BildyApp API — Práctica Intermedia

API REST para la gestión de usuarios de BildyApp (gestión de albaranes). Cubre T1–T7 del curso webII.

## Stack

| Tecnología | Descripción |
|------------|-------------|
| Node.js 22+ | Runtime con ESM |
| Express 5 | Framework HTTP |
| MongoDB Atlas + Mongoose | Base de datos y ODM |
| Zod | Validación con `.transform()` y `.refine()` |
| JWT | Access token (15 min) + Refresh token (7 días) |
| bcryptjs | Cifrado de contraseñas |
| Multer | Subida de logo (disk storage, 5 MB) |
| Helmet | Cabeceras de seguridad HTTP |
| express-rate-limit | Limitación de peticiones |
| express-mongo-sanitize | Sanitización NoSQL |
| EventEmitter | Notificaciones del ciclo de vida del usuario |

## Estructura

```
src/
├── config/index.js             # Configuración centralizada
├── controllers/
│   └── user.controller.js      # Lógica de negocio
├── middleware/
│   ├── auth.middleware.js       # Verificación JWT
│   ├── error-handler.js        # Manejador centralizado de errores
│   ├── role.middleware.js       # Autorización por roles
│   ├── upload.js               # Configuración Multer
│   └── validate.js             # Wrapper Zod con transforms
├── models/
│   ├── User.js                 # Modelo con virtual, indexes y soft delete
│   └── Company.js              # Modelo de empresa
├── plugins/
│   └── softDelete.plugin.js    # Plugin Mongoose de borrado lógico
├── routes/
│   └── user.routes.js
├── services/
│   └── notification.service.js # EventEmitter — user:registered/verified/invited/deleted
├── utils/
│   └── AppError.js             # Clase de errores con métodos factoría
├── validators/
│   └── user.validator.js       # Schemas Zod (discriminatedUnion, refine, transform)
├── docs/
│   └── swagger.js              # Swagger UI
├── app.js                      # Configuración Express (sin listen)
└── index.js                    # Punto de entrada (listen)
uploads/                        # Logos subidos con Multer
```

## Instalación

```bash
npm install
cp .env.example .env
# Editar .env con tu MONGODB_URI y secretos JWT
npm run dev
```

## Variables de entorno

| Variable | Descripción | Por defecto |
|----------|-------------|-------------|
| `PORT` | Puerto del servidor | `3000` |
| `MONGODB_URI` | URI de MongoDB Atlas | — |
| `JWT_SECRET` | Clave para access token | — |
| `JWT_ACCESS_EXPIRES` | Duración access token | `15m` |
| `JWT_REFRESH_SECRET` | Clave para refresh token | — |
| `JWT_REFRESH_EXPIRES` | Duración refresh token | `7d` |
| `BCRYPT_ROUNDS` | Rounds de bcrypt | `10` |

## Endpoints

| Método | Ruta | Auth | Descripción |
|--------|------|------|-------------|
| POST | /api/user/register | No | Registro + tokens |
| PUT | /api/user/validation | JWT | Validar email (6 dígitos) |
| POST | /api/user/login | No | Login + tokens |
| PUT | /api/user/register | JWT | Onboarding — datos personales |
| PATCH | /api/user/company | JWT | Onboarding — empresa o autónomo |
| PATCH | /api/user/logo | JWT | Subir logo de empresa |
| GET | /api/user | JWT | Perfil con populate Company |
| POST | /api/user/refresh | No | Renovar access token |
| POST | /api/user/logout | JWT | Cerrar sesión |
| DELETE | /api/user | JWT | Eliminar usuario (hard/soft) |
| PUT | /api/user/password | JWT | Cambiar contraseña *(bonus)* |
| POST | /api/user/invite | JWT + admin | Invitar compañero *(bonus)* |
| GET | /api-docs | — | Swagger UI |

## Tests

```bash
npm test
```

Los tests se conectan a la base de datos configurada en `MONGODB_URI` usando una colección de test.
