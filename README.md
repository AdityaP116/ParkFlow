# ParkFlow — Smart Parking System

A production-ready smart parking system with a **Node.js/Express** backend and **React Native (Expo)** mobile app.

---

## Architecture

```
ParkFlow/
├── backend/        # REST API (Node.js + Express + Prisma + PostgreSQL)
└── mobile/         # React Native app (Expo)
```

---

## Backend Setup

### Prerequisites
- Node.js 20+
- PostgreSQL 14+
- Docker (optional but recommended)

### Quick Start (Docker)

```bash
# 1. Copy and configure environment
cp backend/.env.example backend/.env
# Edit backend/.env — set strong secrets for ENCRYPTION_KEY and HMAC_SECRET

# 2. Start Postgres + API
docker-compose up --build
```

### Manual Setup

```bash
cd backend

# Install dependencies
npm install

# Copy env and configure
cp .env.example .env

# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate dev --name init

# Start development server
npm run dev
```

---

## Generating Secure Secrets

```bash
# ENCRYPTION_KEY (64 hex chars)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# HMAC_SECRET (64 hex chars)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# JWT secrets (any strong random string)
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
```

---

## API Reference

Base URL: `http://localhost:3000/api/v1`

### Auth
| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| POST | `/auth/register` | `{ phone, password }` | Register — sends OTP |
| POST | `/auth/verify-otp` | `{ phone, otp }` | Verify OTP, returns tokens |
| POST | `/auth/login` | `{ phone, password }` | Login, returns tokens |
| POST | `/auth/refresh` | `{ refreshToken }` | Refresh access token |
| POST | `/auth/logout` | `{ refreshToken }` | Revoke refresh token |
| POST | `/auth/logout-all` | — (🔒) | Revoke all sessions |

### Vehicles (🔒 Authenticated)
| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| GET | `/vehicles` | — | List my vehicles |
| POST | `/vehicles` | `{ vehicleNumber, ownerName? }` | Add vehicle |
| DELETE | `/vehicles/:id` | — | Remove vehicle |

### Sessions (🔒 Authenticated)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/sessions` | `{ vehicleId }` — Start session |
| PATCH | `/sessions/:id/exit` | End session |
| GET | `/sessions/my-sessions` | Paginated history (`?page=1&limit=20&status=ACTIVE`) |
| GET | `/sessions/my-sessions/active` | Current active sessions |

---

## Example curl Flows

```bash
BASE="http://localhost:3000/api/v1"

# Register
curl -X POST $BASE/auth/register \
  -H "Content-Type: application/json" \
  -d '{"phone":"9876543210","password":"Secret123"}'

# Verify OTP (check server console for OTP in dev mode)
curl -X POST $BASE/auth/verify-otp \
  -H "Content-Type: application/json" \
  -d '{"phone":"9876543210","otp":"123456"}'

# Add vehicle
curl -X POST $BASE/vehicles \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"vehicleNumber":"MH12AB1234"}'

# Start parking session
curl -X POST $BASE/sessions \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"vehicleId":"<VEHICLE_UUID>"}'

# End session
curl -X PATCH $BASE/sessions/<SESSION_UUID>/exit \
  -H "Authorization: Bearer <ACCESS_TOKEN>"

# Get history
curl $BASE/sessions/my-sessions?page=1&limit=10 \
  -H "Authorization: Bearer <ACCESS_TOKEN>"
```

---

## Mobile App Setup

```bash
cd mobile

# Install dependencies
npm install

# Update API base URL in src/api/client.js
# Change 192.168.1.1 to your machine's local IP

# Start Expo
npx expo start

# Scan QR code with Expo Go (Android/iOS)
```

---

## Security Design

| Feature | Implementation |
|---------|---------------|
| Password hashing | bcrypt (12 rounds) |
| Sensitive data at rest | AES-256-GCM (phone, vehicle number) |
| Uniqueness lookup | HMAC-SHA256 fingerprint (separate column) |
| Authentication | JWT access (15m) + refresh tokens (7d) |
| Token rotation | Refresh tokens hashed in DB, revoked on use |
| OTP | bcrypt-hashed, time-limited (5 min), single-use |
| Rate limiting | 5 req/min on auth • 30 req/min global |
| HTTP headers | helmet (HSTS, CSP, X-Frame-Options, etc.) |
| Input validation | Zod on every endpoint (server-side) |
| Data isolation | All queries filtered by authenticated userId |

---

## Business Rules

- ✅ `entry_time` is **always server-generated** (`@default(now())`) — never accepted from client
- ✅ A vehicle can have **only one ACTIVE session** at a time
- ✅ `exit_time` must be **greater than** `entry_time` (enforced server-side)
- ✅ Once `COMPLETED`, a session **cannot be modified**
- ✅ Vehicle number has **global uniqueness** (HMAC index)
- ✅ All timestamps stored in **UTC**
- ✅ Users can only access **their own** data

---

## Vehicle Number Format

Indian vehicle number regex: `^[A-Z]{2}[0-9]{2}[A-Z]{1,3}[0-9]{4}$`

Examples: `MH12AB1234`, `DL4CAB1234`, `KA01MH9999`
