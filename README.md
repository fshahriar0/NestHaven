# NestHaven

![Status](https://img.shields.io/badge/status-in%20development-yellow)
![Node](https://img.shields.io/badge/node-18+-green)
![License](https://img.shields.io/badge/license-MIT-blue)

A full-stack property marketplace web application targeting the Finnish real estate market. Built as a thesis project, NestHaven allows buyers to browse and save listings, sellers and agents to manage properties, and administrators to oversee the entire platform.

---

## Tech Stack

### Backend
| Technology | Version | Role |
|---|---|---|
| Node.js | 18+ | Runtime |
| Express | 5 | HTTP framework |
| MongoDB Atlas | — | Database |
| Mongoose | 9 | ODM |
| JSON Web Token | 9 | Authentication |
| bcryptjs | 3 | Password hashing |
| Cloudinary | 2 | Image storage |
| Multer | 2 | Multipart file handling |
| express-validator | 7 | Request validation |
| dotenv | 17 | Environment config |
| nodemon | 3 | Dev hot-reload |

### Frontend
| Technology | Version | Role |
|---|---|---|
| React | 18 | UI library |
| Vite | 5 | Build tool & dev server |
| React Router | 6 | Client-side routing |
| Tailwind CSS | 3 | Utility-first styling |
| Axios | 1 | HTTP client |

---

## Folder Structure

```
NestHaven/
├── backend/                        # Express API
│   ├── config/
│   │   └── cloudinary.js           # Cloudinary + Multer storage config
│   ├── controllers/
│   │   ├── authController.js       # Register, login, profile
│   │   ├── listingController.js    # Listing CRUD
│   │   ├── enquiryController.js    # Buyer enquiries
│   │   ├── favoriteController.js   # Save / unsave listings
│   │   └── adminController.js      # Platform management
│   ├── middleware/
│   │   └── authMiddleware.js       # JWT verification + role guard
│   ├── models/
│   │   ├── User.js
│   │   ├── Listing.js
│   │   ├── Enquiry.js
│   │   └── Favorite.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── listingRoutes.js
│   │   ├── enquiryRoutes.js
│   │   ├── favoriteRoutes.js
│   │   ├── agentRoutes.js
│   │   └── adminRoutes.js
│   ├── server.js                   # Entry point
│   ├── package.json
│   └── .env                        # Secrets (not committed)
│
└── react-frontend/                 # Vite + React SPA
    ├── src/
    │   ├── api/
    │   │   ├── axios.js            # Axios instance (baseURL /api)
    │   │   └── normalize.js        # Flatten MongoDB response shape
    │   ├── components/
    │   │   ├── Navbar.jsx
    │   │   ├── Footer.jsx
    │   │   ├── PropertyCard.jsx
    │   │   ├── FilterSidebar.jsx
    │   │   ├── ImageGallery.jsx
    │   │   ├── Pagination.jsx
    │   │   ├── LoadingSpinner.jsx
    │   │   └── ProtectedRoute.jsx
    │   ├── context/
    │   │   ├── AuthContext.jsx      # JWT + user state
    │   │   └── ToastContext.jsx     # Global toast notifications
    │   ├── pages/
    │   │   ├── Home.jsx
    │   │   ├── Login.jsx
    │   │   ├── Register.jsx
    │   │   ├── PropertyList.jsx
    │   │   ├── PropertyDetail.jsx
    │   │   ├── Dashboard.jsx
    │   │   ├── AddEditProperty.jsx
    │   │   ├── AgentList.jsx
    │   │   ├── AgentProfile.jsx
    │   │   ├── Favorites.jsx
    │   │   └── AdminPanel.jsx
    │   ├── App.jsx
    │   └── main.jsx
    ├── tailwind.config.js
    ├── vite.config.js
    └── package.json
```

---

## Running Locally

### Prerequisites
- Node.js 18+
- A [MongoDB Atlas](https://cloud.mongodb.com) cluster
- A [Cloudinary](https://cloudinary.com) account

### 1. Clone the repository

```bash
git clone https://github.com/fshahriar0/NestHaven.git
cd NestHaven
```

### 2. Configure the backend environment

Create `backend/.env`:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/nesthaven
JWT_SECRET=your_jwt_secret_here
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

### 3. Install dependencies

```bash
# Backend — legacy flag required due to multer-storage-cloudinary peer conflict
cd backend
npm install --legacy-peer-deps

# Frontend
cd ../react-frontend
npm install
```

### 4. Start the servers

Open two terminals:

```bash
# Terminal 1 — Backend (http://localhost:5000)
cd backend
npm run dev

# Terminal 2 — Frontend (http://localhost:5173)
cd react-frontend
npm run dev
```

Vite automatically proxies all `/api` requests to `http://localhost:5000`.

### 5. Create the first admin account

Register via the UI, then promote the account directly in MongoDB Atlas:

```js
db.users.updateOne({ email: "you@example.com" }, { $set: { role: "admin" } })
```

---

## User Roles

| Role | Permissions |
|---|---|
| `buyer` | Browse listings, save favorites, send enquiries |
| `seller` | All buyer permissions + create and manage own listings |
| `agent` | All seller permissions + public agent profile |
| `admin` | Full platform access — manage users, listings, and enquiries |

---

## API Overview

Base URL: `http://localhost:5000/api`

| Prefix | Module | Auth Required |
|---|---|---|
| `/auth` | Register, login, profile | Partial |
| `/listings` | Browse and manage properties | Partial |
| `/enquiries` | Buyer–seller messaging | Yes |
| `/favorites` | Save and unsave listings | Yes |
| `/agents` | Agent directory and profiles | No |
| `/admin` | Platform statistics and moderation | Admin only |

---

## Backend Modules

The backend is developed across isolated feature branches, each scoped to a single module:

### `feature/auth`
JWT-based authentication middleware with role enforcement. Guards routes by verifying the bearer token and checking the user's role (`buyer`, `seller`, `agent`, `admin`) against the required permission level.

**Files:** `middleware/authMiddleware.js`

---

### `feature/listings`
Full CRUD for property listings with multipart image upload via Cloudinary. Supports filtering by type, property category, city, and price range, with cursor-based pagination.

**Files:** `controllers/listingController.js`, `models/Listing.js`, `routes/listingRoutes.js`, `config/cloudinary.js`

**Listing types:** `sale` · `rent` · `new`

**Property types:** `apartment` · `house` · `villa` · `townhouse` · `cottage` · `studio` · `commercial`

---

### `feature/admin-favorites`
Three sub-modules shipped together:
- **Admin** — platform statistics, user role management, and listing moderation
- **Favorites** — toggle-based save/unsave for buyer wishlists
- **Agents** — public read-only directory of agent profiles and their active listings

**Files:** `controllers/adminController.js`, `controllers/favoriteController.js`, `models/Favorite.js`, `routes/adminRoutes.js`, `routes/favoriteRoutes.js`, `routes/agentRoutes.js`

---

### `feature/core`
Server entry point and dependency manifest. Mounts all route modules, connects to MongoDB, and starts the Express listener.

**Files:** `server.js`, `package.json`, `package-lock.json`

---

## Design System

NestHaven uses a dark luxury aesthetic inspired by premium Scandinavian real estate platforms.

| Token | Value | Usage |
|---|---|---|
| Gold | `#c9a96e` | Primary accent, CTAs |
| Ink | `#0f0f0d` | Page background |
| Cream | `#f5f0e8` | Body text, cards |
| Sage | — | Secondary accent |
| Rust | — | Warning states |

**Fonts:** Cormorant Garamond (headings) · DM Sans (body)
