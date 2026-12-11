# NestHaven — Web-Based Real Estate Marketplace

A production-quality MERN stack property marketplace built as a thesis project, demonstrating full-stack development with real-world features including JWT authentication, role-based access control, image uploads, email flows, and admin moderation.

![CI](https://github.com/fshahriar0/Thesis_Project/actions/workflows/ci.yml/badge.svg)

---

## Tech Stack

| Layer      | Technology |
|------------|------------|
| Frontend   | React 18, Vite, Tailwind CSS, React Router v6 |
| Backend    | Node.js, Express 5, Mongoose (MongoDB Atlas) |
| Auth       | JWT (1h access) + httpOnly cookie refresh tokens (30d) |
| Images     | Cloudinary v2 (with local disk fallback) |
| Email      | Nodemailer + Ethereal dev fallback |
| Testing    | Vitest + Supertest (backend), Vitest + jsdom (frontend) |
| Deployment | Vercel (frontend) + Render (backend) |

---

## Architecture

```
Thesis_Project/
├── backend/                    Express API
│   ├── config/                 Cloudinary + multer
│   ├── controllers/            auth, listings, enquiries, admin, reviews
│   ├── middleware/             JWT protect + authorizeRoles
│   ├── models/                 User, Listing, Enquiry, Favorite, Review
│   ├── routes/                 Express routers (/api/v1/*)
│   ├── utils/                  sendEmail (Nodemailer)
│   ├── __tests__/              Integration tests (Vitest + Supertest)
│   ├── render.yaml             Render deployment config
│   └── .env.example            Environment variable template
│
├── react-frontend/             Vite + React SPA
│   ├── src/
│   │   ├── api/               axios instance + normalizers
│   │   ├── components/        Navbar, Footer, PropertyCard, ConfirmModal, Skeletons…
│   │   ├── context/           AuthContext (httpOnly cookie auth), ToastContext
│   │   ├── pages/             All route-level pages
│   │   └── __tests__/         Unit tests
│   └── vercel.json            SPA rewrite rules
│
└── .github/workflows/ci.yml   GitHub Actions — test + build on every push
```

---

## Features

### Buyers
- **AI search:** describe a home in plain language and Claude turns it into filters (see below)
- Browse with filters (type, city, price, bedrooms, amenities)
- Property detail with image gallery and view counter
- Save favourites, send enquiries
- Review and rate agents (1–5 stars)

### Sellers / Agents
- Full listing CRUD with Cloudinary image upload
- Dashboard: listing management + received enquiries
- **Agent registration requires admin approval** before listing

### Admin
- Overview stats with pending action alerts
- User management: search, role change, deactivate, **approve/reject agents**
- **Listing moderation**: approve / reject submitted listings
- Paginated enquiries overview

### Security
- httpOnly cookie refresh tokens — not accessible via JavaScript
- JWT access tokens (1h) with automatic silent refresh
- Email verification enforced before sending enquiries
- Rate limiting on auth, enquiries, and password reset
- bcrypt (cost 12), ReDoS-safe regex, soft delete, Helmet headers

---

## Local Setup

### Prerequisites
- Node.js 20+, MongoDB Atlas (or local MongoDB)
- Cloudinary account (optional — falls back to local disk)

### 1. Install

```bash
cd backend        && npm install
cd react-frontend && npm install
```

### 2. Configure

```bash
cp backend/.env.example backend/.env
# Fill in MONGO_URI and JWT_SECRET at minimum

echo "VITE_API_URL=/api/v1" > react-frontend/.env
```

### 3. Run

```bash
# Terminal 1
cd backend && npm run dev          # http://localhost:5000

# Terminal 2
cd react-frontend && npm run dev   # http://localhost:5173
```

### 4. Test

```bash
cd react-frontend && npm test      # 12 frontend unit tests
cd backend        && npm test      # integration tests (needs local MongoDB)
```

---

## AI Search (Claude)

Buyers can type a request such as *"2-bedroom flat in Vaasa under €900 a month with a balcony"* instead of setting filters by hand.

**How it works**

```
React search box ──POST /api/v1/listings/ai-search──▶ Express
                                                       │ 1. validate input (≤300 chars, rate limited 20 / 15 min per IP)
                                                       │ 2. Claude API call with a forced tool: set_listing_filters
                                                       │ 3. whitelist-validate Claude's output (sanitizeFilters)
                                                       │ 4. same MongoDB query as the regular filter search
React ◀── { filters, content, totalElements, … } ──────┘
```

- **Claude never touches the database.** It can only fill in a fixed JSON schema (type, property type, city, price range, bedrooms, amenities, sort). `tool_choice` forces that tool, so the model cannot reply with free text.
- **Every value is re-validated** in `backend/utils/aiSearch.js` against allowed lists before it reaches MongoDB: unknown enums are dropped, city names must be plain letters, prices and bedroom counts are range-checked, and a reversed price range is swapped.
- **Shared query path.** `buildListingFilter()` is used by both the regular search and AI search, so moderation rules (only approved, active, non-deleted listings) can't be bypassed.
- **Graceful degradation.** Without `ANTHROPIC_API_KEY`, `GET /listings/ai-search/status` reports `{ available: false }` and the frontend hides the AI search box and the chat assistant entirely, so the site never shows a broken feature. Add the key and both appear automatically. If the key is set but the Claude API fails, the endpoint returns 502 and the regular filters keep working.
- **Transparent UI.** The page shows how the request was understood as filter chips (e.g. *For rent · Vaasa · Up to €900 · 2+ bedrooms · Balcony*), and the user can adjust them in the sidebar.

**Tests:** `backend/__tests__/aiSearch.test.js` (validation, prompt/tool setup with a fake client, error handling, and an end-to-end query against MongoDB) and `react-frontend/src/__tests__/aiSearch.test.js` (filter mapping and chip labels).

---

## Environment Variables

### `backend/.env`

| Variable | Required | Description |
|----------|----------|-------------|
| `MONGO_URI` | **Yes** | MongoDB Atlas URI |
| `JWT_SECRET` | **Yes** | 64-byte hex (`openssl rand -hex 64`) |
| `CLOUDINARY_CLOUD_NAME` | No | Falls back to local disk if absent |
| `CLOUDINARY_API_KEY` | No | |
| `CLOUDINARY_API_SECRET` | No | |
| `CLIENT_URL` | No | Frontend URL for email links |
| `CORS_ORIGIN` | No | Comma-separated allowed origins |
| `SMTP_HOST` | No | Leave blank → Ethereal dev catch-all |
| `SMTP_PORT` | No | Default 587 |
| `SMTP_USER` | No | Gmail address |
| `SMTP_PASS` | No | Gmail App Password |
| `FROM_EMAIL` | No | Sender display name + address |
| `ANTHROPIC_API_KEY` | No | Enables AI search. Without it, `/listings/ai-search` returns 503 |
| `AI_SEARCH_MODEL` | No | Claude model for AI search (default `claude-haiku-5-5`) |

### `react-frontend/.env`

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_API_URL` | **Yes** | `/api/v1` in dev (Vite proxy), full URL in production |

---

## API Reference

All routes prefixed `/api/v1`. See controller files for full parameter details.

**Auth:** register, login, logout, refresh (cookie), profile (GET/PUT), verify-email, forgot/reset-password  
**Listings:** CRUD + `/my` + public paginated list with filters (incl. `amenities=sauna,balcony`) + `POST /ai-search` (natural-language search) + `GET /ai-search/status`  
**Agents:** list, profile, listings, reviews (GET/POST)  
**Enquiries:** send, received, sent, mark-read, delete  
**Favourites:** toggle, list  
**Admin:** stats, users (list/role/verify/reject/delete), listings (list/approve/reject), enquiries  
**Health:** `GET /health`

---

## Deployment

### Frontend → Vercel
Set root directory to `react-frontend`. Add `VITE_API_URL=https://your-api.onrender.com/api/v1`.

### Backend → Render
Use `backend/render.yaml`. Add all env vars from `.env.example`. Set `CORS_ORIGIN` to your Vercel domain.

---

## Thesis

**Author:** Farhan Shahriar  
**Institution:** Vaasa University of Applied Sciences  
**Topic:** Web-Based Real Estate Marketplace — Design and Implementation  
**Year:** 2026
