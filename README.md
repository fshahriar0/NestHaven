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
- Browse with filters (type, city, price, bedrooms)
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

### `react-frontend/.env`

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_API_URL` | **Yes** | `/api/v1` in dev (Vite proxy), full URL in production |

---

## API Reference

All routes prefixed `/api/v1`. See controller files for full parameter details.

**Auth:** register, login, logout, refresh (cookie), profile (GET/PUT), verify-email, forgot/reset-password  
**Listings:** CRUD + `/my` + public paginated list with filters  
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
**Institution:** Haaga-Helia University of Applied Sciences  
**Topic:** Web-Based Real Estate Marketplace — Design and Implementation  
**Year:** 2026
