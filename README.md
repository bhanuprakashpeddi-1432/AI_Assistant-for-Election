# ⚖️ Election Assistant — AI-Powered Civic Portal

> **Enterprise-grade, AI-powered election assistant** for Indian elections. Built with React, Node.js, MongoDB, Redis, and Google's Gemini AI. Helps citizens with voter registration, polling booth discovery, election timelines, and guided civic workflows.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-22+-green.svg)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB.svg)](https://react.dev)
[![MongoDB](https://img.shields.io/badge/MongoDB-8-47A248.svg)](https://mongodb.com)
[![Tests](https://img.shields.io/badge/Tests-Vitest-FCC72B.svg)](https://vitest.dev)

---

## 📋 Table of Contents

- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Architecture](#-architecture)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [API Documentation](#-api-documentation)
- [Testing](#-testing)
- [Security](#-security)
- [Google Services](#-google-services)
- [Performance](#-performance)
- [Accessibility](#-accessibility)
- [Deployment](#-deployment)
- [Screenshots](#-screenshots)
- [Future Enhancements](#-future-enhancements)

---

## ✨ Features

### 🤖 AI Chat Assistant
- **Gemini 2.5 Flash** powered conversational AI
- **Multi-language support** — English, Hindi (हिंदी), Telugu (తెలుగు)
- **AI-powered intent classification** with confidence scoring
- **Misinformation shield** — verifies facts against official election data
- **Conversation memory** with session persistence
- **Voice input/output** via Web Speech API
- **Conversation summarization** for long chats

### 🗳️ Guided Workflows
- Step-by-step voter registration workflow
- Candidate nomination process
- Document upload & verification pipeline
- Progress tracking with real-time percentage

### 📊 Admin Dashboard
- Analytics overview (users, voters, workflows, documents)
- Election management (create, update, activate)
- Document verification queue
- User management

### 🔔 Smart Notifications
- Deadline-based reminders
- Workflow progress alerts
- Redis-backed queue with Bull (fallback: in-memory)

### 🌐 Multilingual UI
- Full i18n with 3 languages
- Dynamic `<html lang="">` attribute
- Language-aware AI responses

### 📱 Progressive Web App
- Offline-first with IndexedDB queue
- Auto-sync when back online
- Installable via PWA manifest

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 19, Vite 8, Tailwind CSS 4, Lucide Icons |
| **Backend** | Node.js 22, Express 4, ES Modules |
| **Database** | MongoDB 8 (Mongoose ODM) |
| **Cache/Queue** | Redis (ioredis) + Bull queue |
| **AI** | Google Gemini 2.5 Flash |
| **Auth** | JWT (access + refresh tokens), bcryptjs |
| **Security** | Helmet (CSP), CORS restriction, input sanitization, rate limiting |
| **Testing** | Vitest, Supertest, React Testing Library, mongodb-memory-server |
| **PWA** | vite-plugin-pwa, Web Speech API |
| **Deployment** | Docker, Google Cloud Run |

---

## 🏗️ Architecture

```mermaid
graph TB
    subgraph "Frontend (React + Vite)"
        A[NavigationBar] --> B[UniversalStepper]
        B --> C[ElectionDetails]
        C --> D[ChatInterface]
        D --> E[WorkflowView]
        E --> F[AdminDashboard]
        G[AuthContext] --> A
        H[I18nContext] --> A
        I[API Client] --> D
        I --> E
        I --> F
    end

    subgraph "Backend (Node.js + Express)"
        J[Security Layer] --> K[Routes]
        J --> |Helmet, CORS, Rate Limit| K
        K --> L[Auth Routes]
        K --> M[Chat Routes]
        K --> N[Workflow Routes]
        K --> O[Admin Routes]
        K --> P[Election Routes]
        K --> Q[Document Routes]
        K --> R[Location Routes]
        K --> S[Notification Routes]
        
        M --> T[Misinformation Shield]
        M --> U[Intent Classifier - Gemini AI]
        M --> V[Chat Service]
        
        L --> W[Auth Service]
        N --> X[Workflow Service]
    end

    subgraph "Data Layer"
        Y[(MongoDB)]
        Z[(Redis Cache)]
        AA[Gemini AI API]
    end

    I --> J
    V --> Y
    V --> Z
    V --> AA
    U --> AA
    W --> Y
    X --> Y
```

```mermaid
sequenceDiagram
    participant U as User
    participant FE as Frontend
    participant API as Express API
    participant AI as Gemini AI
    participant DB as MongoDB
    participant C as Redis

    U->>FE: Types chat message
    FE->>API: POST /api/chat
    API->>API: Rate limit + sanitize
    API->>API: Misinformation shield check
    API->>AI: Classify intent (Gemini)
    API->>C: Check FAQ cache
    alt Cache hit
        C-->>API: Cached response
    else Cache miss
        API->>DB: Get election data + user context
        API->>AI: Generate response (with context)
        AI-->>API: AI response
        API->>DB: Save to chat session
        API->>C: Cache if FAQ
    end
    API-->>FE: JSON response
    FE-->>U: Display + speak response
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** 22+ (LTS)
- **MongoDB** 7+ (or MongoDB Atlas)
- **Redis** (optional — app degrades gracefully)
- **Gemini API Key** ([Get one here](https://aistudio.google.com/apikey))

### Installation

```bash
# Clone the repository
git clone https://github.com/your-username/election-assistant.git
cd election-assistant

# ─── Backend Setup ─────────────────────────────────────
cd server
npm install

# Configure environment
cp .env.example .env.local
# Edit .env.local with your credentials

# Seed the database
npm run seed

# Start the server
npm run dev
# Server runs at http://localhost:5000

# ─── Frontend Setup ────────────────────────────────────
cd ../client
npm install

# Start the dev server
npm run dev
# Frontend runs at http://localhost:5173
```

### Quick Test
```bash
# Run backend tests
cd server
npm test

# With coverage report
npm run test:coverage
```

---

## 🔑 Environment Variables

### Server (`.env.local`)

| Variable | Required | Description | Default |
|----------|----------|-------------|---------|
| `PORT` | No | Server port | `5000` |
| `NODE_ENV` | No | Environment | `development` |
| `MONGODB_URI` | ✅ | MongoDB connection string | — |
| `JWT_SECRET` | ✅ | JWT signing secret (32+ chars in prod) | — |
| `JWT_EXPIRES_IN` | No | Access token expiry | `15m` |
| `GEMINI_API_KEY` | ✅ | Google Gemini API key | — |
| `REDIS_URL` | No | Redis connection URL | — |
| `FRONTEND_URL` | No | Frontend URL for CORS | `http://localhost:5173` |
| `UPLOAD_DIR` | No | File upload directory | `./uploads` |
| `MAX_FILE_SIZE_MB` | No | Max upload size | `10` |

### Client (`.env`)

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_API_URL` | Backend API base URL | `http://localhost:5000/api` |

---

## 📡 API Documentation

### Authentication
| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/api/auth/register` | POST | No | Register new user |
| `/api/auth/login` | POST | No | Login with email/password |
| `/api/auth/refresh` | POST | No | Refresh access token |
| `/api/auth/me` | GET | ✅ | Get current user profile |
| `/api/auth/profile` | PUT | ✅ | Update profile |

### Chat
| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/api/chat` | POST | Optional | Send chat message |
| `/api/chat/history` | GET | ✅ | Get chat history |

### Workflows
| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/api/workflows` | GET | ✅ | List available workflows |
| `/api/workflows/:id` | GET | ✅ | Get workflow with steps |
| `/api/workflows/:id/start` | POST | ✅ | Start a workflow |
| `/api/workflows/:id/progress` | PUT | ✅ | Advance to next step |

### Elections (Public)
| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/api/elections` | GET | No | List active elections |
| `/api/elections/:id` | GET | No | Get election details |

### Admin
| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/api/admin/analytics` | GET | Admin | Dashboard analytics |
| `/api/admin/elections` | GET/POST | Admin | Manage elections |
| `/api/admin/users` | GET | Admin | List users |
| `/api/admin/documents/:id/verify` | PUT | Admin | Verify document |

---

## 🧪 Testing

### Backend Tests
```bash
cd server

# Run all tests
npm test

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage
```

### Test Structure
```
server/tests/
├── setup.js                    # MongoDB Memory Server + env setup
├── services/
│   ├── auth.test.js            # Auth service (register, login, profile)
│   ├── workflow.test.js        # Workflow engine (CRUD, advancement)
│   └── intent.test.js          # Intent classifier (language detection)
└── middleware/
    └── security.test.js        # Input sanitization + validators
```

### Coverage Targets
- **Lines:** 80%+
- **Branches:** 70%+
- **Functions:** 70%+

---

## 🔒 Security

### Implemented Protections

| Protection | Implementation |
|-----------|---------------|
| **JWT Security** | No fallback secrets; env validation crashes on missing `JWT_SECRET` |
| **Access + Refresh Tokens** | Short-lived access (15m) + long-lived refresh (7d) |
| **Password Policy** | Min 8 chars, uppercase, lowercase, number, special character |
| **CORS** | Restricted to configured `FRONTEND_URL` only |
| **Helmet CSP** | Content Security Policy with strict directives |
| **Input Sanitization** | Recursive HTML/JS stripping on all request data |
| **Rate Limiting** | Per-IP: 100/15min (general), 20/15min (auth), 30/min (chat) |
| **XSS Prevention** | HTML tag stripping, `javascript:` protocol removal |
| **SQL/NoSQL Injection** | Mongoose ODM + input sanitization |
| **File Upload** | Type whitelist (JPG, PNG, PDF, WebP), 10MB limit |
| **Secret Protection** | API keys never logged; env validation on startup |
| **HSTS** | Strict-Transport-Security with 1-year max-age |
| **Graceful Shutdown** | Clean process termination on SIGTERM/SIGINT |

---

## 🌍 Google Services

| Service | Status | Usage |
|---------|--------|-------|
| **Gemini AI** | ✅ Active | Chat responses + intent classification |
| **Google Maps** | 🔧 Ready | Polling booth finder (mock data, configurable) |
| **Cloud Storage** | 🔧 Ready | Document uploads (local fallback) |
| **Cloud Translation** | 🔧 Ready | Language detection (heuristic fallback) |
| **Firebase Auth** | 🔧 Ready | Google Sign-In integration point |

---

## ⚡ Performance

| Optimization | Description |
|-------------|-------------|
| **Redis Caching** | Election data (10min TTL), FAQ responses (5min TTL), intent classification (5min TTL) |
| **MongoDB Indexes** | Compound indexes on frequently queried fields |
| **Atomic Operations** | `findOneAndUpdate` with upsert for session creation |
| **Query Projections** | `select()` to fetch only needed fields |
| **Conversation Summarization** | Summarizes 20+ message conversations to maintain context window |
| **Background Jobs** | Bull queue for notifications (Redis-backed) |
| **Connection Pooling** | Mongoose default pool (5 connections) |

---

## ♿ Accessibility (WCAG 2.1 AA)

| Feature | Implementation |
|---------|---------------|
| **Skip-to-content** | Keyboard-accessible skip link at page top |
| **Focus Trap** | Modal dialogs trap focus within |
| **Focus Indicators** | Gold outline (3px) on all focusable elements |
| **Color Contrast** | All text meets 4.5:1 contrast ratio |
| **Touch Targets** | Min 48px for all interactive elements |
| **Screen Reader** | `aria-label`, `role`, `aria-live`, `aria-modal` |
| **Reduced Motion** | `prefers-reduced-motion` media query |
| **Dynamic Language** | `<html lang="">` updates with user selection |
| **Semantic HTML** | `<main>`, `<nav>`, `<section>`, `<article>`, `<time>` |
| **Keyboard Navigation** | Full Tab/Shift-Tab/Escape support |

---

## 🚢 Deployment (Google Cloud Run)

### Prerequisites
```bash
# Install Google Cloud SDK
# https://cloud.google.com/sdk/docs/install

# Authenticate
gcloud auth login
gcloud config set project YOUR_PROJECT_ID

# Enable required APIs
gcloud services enable run.googleapis.com \
  containerregistry.googleapis.com \
  cloudbuild.googleapis.com
```

### Backend Deployment
```bash
cd server

# Build and push Docker image
gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/election-api

# Deploy to Cloud Run
gcloud run deploy election-api \
  --image gcr.io/YOUR_PROJECT_ID/election-api \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --port 5000 \
  --memory 512Mi \
  --cpu 1 \
  --min-instances 0 \
  --max-instances 10 \
  --set-env-vars "NODE_ENV=production" \
  --set-env-vars "MONGODB_URI=mongodb+srv://..." \
  --set-env-vars "JWT_SECRET=your-production-secret-min-32-chars" \
  --set-env-vars "GEMINI_API_KEY=your-api-key" \
  --set-env-vars "FRONTEND_URL=https://your-frontend-url.com"
```

### Frontend Deployment
```bash
cd client

# Option A: Cloud Run
gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/election-web \
  --build-arg VITE_API_URL=https://election-api-xxxxx.run.app/api

gcloud run deploy election-web \
  --image gcr.io/YOUR_PROJECT_ID/election-web \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --port 8080

# Option B: Firebase Hosting (recommended for static)
npm install -g firebase-tools
firebase init hosting
VITE_API_URL=https://election-api-xxxxx.run.app/api npm run build
firebase deploy --only hosting
```

### IAM & Service Account
```bash
# Create service account for Cloud Run
gcloud iam service-accounts create election-sa \
  --display-name "Election Assistant Service Account"

# Grant required roles
gcloud projects add-iam-policy-binding YOUR_PROJECT_ID \
  --member "serviceAccount:election-sa@YOUR_PROJECT_ID.iam.gserviceaccount.com" \
  --role "roles/secretmanager.secretAccessor"

# Optional: Custom domain mapping
gcloud run domain-mappings create \
  --service election-api \
  --domain api.yourdomain.com \
  --region us-central1
```

---

## 📸 Screenshots

> Screenshots will be added once the application is deployed. For now, run locally to see the UI.

| View | Description |
|------|-------------|
| Home | Election timeline + AI chat |
| Chat | Multi-language AI assistant |
| Workflow | Step-by-step guided process |
| Admin | Analytics dashboard |

---

## 🔮 Future Enhancements

- [ ] **Google Maps integration** — Real polling booth finder with geocoding
- [ ] **Cloud Translation API** — Replace heuristic language detection
- [ ] **Firebase Auth** — Google/Phone sign-in
- [ ] **Google Calendar API** — Election reminder calendar events
- [ ] **Analytics dashboard** — Real-time usage metrics with charts
- [ ] **Offline ML model** — Local intent classification for faster response
- [ ] **WebSocket** — Real-time notifications
- [ ] **Admin workflow builder** — Drag-and-drop workflow creation UI
- [ ] **OCR document scanning** — Auto-extract info from uploaded documents
- [ ] **Multi-region deployment** — Edge deployment for low latency
- [ ] **End-to-end encryption** — For sensitive document uploads
- [ ] **Playwright E2E tests** — Full user journey testing

---

## 📄 License

MIT License. See [LICENSE](LICENSE) for details.

---

<div align="center">

**Built with ❤️ for Democracy**

*Empowering citizens with AI-powered election assistance*

</div>
