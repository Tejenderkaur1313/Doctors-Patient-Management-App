# 🏥 MediSync – Smart Doctor & Patient Management System

A production-grade Electron desktop application for healthcare management, featuring real-time communication, role-based access, and Firebase Firestore integration.

---

## 🧱 Tech Stack

| Layer | Technology |
|-------|-----------|
| Desktop Shell | Electron 30 |
| Frontend | React 18 + Vite + Tailwind CSS |
| State | Zustand |
| Charts | Recharts |
| Backend | Node.js + Express |
| Database | Firebase Firestore |
| Storage | Firebase Storage |
| Real-time | Socket.io |
| Auth | JWT + bcrypt |
| PDF/CSV | jsPDF + jspdf-autotable |

---

## 🚀 Setup Instructions

### 1. Firebase Project Setup

1. Go to [Firebase Console](https://console.firebase.google.com/)  
2. Create a new project (e.g., `medisync-app`)
3. Enable **Firestore Database** (Start in test mode initially)
4. Enable **Firebase Storage**
5. Go to **Project Settings → Service Accounts → Generate new private key**
6. Download the JSON and save it as:

```
medisync/firebase-service-account.json
```

### 2. Configure Environment

Edit `.env` file in the root:

```env
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project-id.iam.gserviceaccount.com  
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
FIREBASE_STORAGE_BUCKET=your-project-id.appspot.com
JWT_SECRET=medisync_super_secret_change_in_production_2024
ENCRYPTION_KEY=medisync_encrypt_key_32chars!!!
PORT=3001
```

Or simply place `firebase-service-account.json` in the root — the app will auto-detect it.

### 3. Install Dependencies

```powershell
# Root (Electron + backend global deps)
cd "AMD Slingshot\medisync"
npm install

# Backend
cd backend
npm install

# Frontend
cd ..\frontend
npm install
```

### 4. Run in Development

```powershell
# Terminal 1 — Start backend
cd medisync\backend
npm run dev

# Terminal 2 — Start frontend
cd medisync\frontend
npm run dev

# Terminal 3 — Start Electron (after both above are running)
cd medisync
npx electron .
```

Or simply from the root:
```powershell
npm run dev   # runs all three concurrently
```

### 5. Build for Production

```powershell
npm run build        # builds frontend + packages Electron
```

Installer output → `dist/` folder (`.exe` on Windows)

---

## 🗂️ Project Structure

```
medisync/
├── electron.js              ← Electron main process
├── preload.js               ← Secure IPC bridge
├── package.json             ← Root package (Electron + dev tools)
├── .env                     ← Environment variables
├── firebase-service-account.json  ← (you create this)
├── firebase.json            ← Firebase CLI config
├── firestore.rules          ← Firestore security rules
├── firestore.indexes.json   ← Composite indexes
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── firebase.js       ← Admin SDK init
│   │   ├── controllers/          ← Auth, Patients, Doctors, Appointments, etc.
│   │   ├── middleware/           ← Auth JWT, error handler
│   │   ├── routes/               ← Express routers
│   │   ├── services/
│   │   │   └── notificationService.js
│   │   ├── socket/
│   │   │   └── socketHandler.js  ← Real-time events
│   │   └── server.js             ← Express entry
│   └── tests/                    ← Jest integration tests
│
└── frontend/
    ├── src/
    │   ├── screens/          ← Login, Dashboard, Patients, Doctors, etc.
    │   ├── components/       ← Layout, Sidebar, Header
    │   ├── store/            ← Zustand stores (auth, patient, appointment, notification)
    │   ├── services/         ← Axios API client, Socket.io client
    │   ├── utils/            ← Formatters, validators
    │   ├── App.jsx           ← Router + route guards
    │   ├── main.jsx          ← React entry
    │   └── index.css         ← Complete design system
    └── vite.config.js
```

---

## 🔐 Authentication Flow

1. User lands on `/login` → selects role (**Doctor** or **Patient**)
2. Enters credentials → server validates role matches the Firestore user record
3. JWT token returned → stored in `localStorage`
4. All subsequent API calls send `Authorization: Bearer <token>`
5. Zustand persists session across page refreshes via `zustand/middleware/persist`

---

## ⚡ Real-Time Events (Socket.io)

| Event | Direction | Description |
|-------|-----------|-------------|
| `authenticate` | Client → Server | Register user ID with socket |
| `send_message` | Client → Server | Deliver chat message |
| `new_message` | Server → Client | Receive new message |
| `user_typing` | Client → Server | Broadcast typing indicator |
| `emergency_alert` | Client → Server | Broadcast emergency to all doctors |
| `emergency_broadcast` | Server → Client | Receive emergency notification |
| `appointment_status_changed` | Server → Client | Notify affected users |
| `online_users` | Server → Client | List of currently connected users |

---

## 🧪 Running Tests

```powershell
cd medisync\backend
npm test
```

> **Note:** Tests require Firebase access. Use a test Firebase project or Firebase emulators:
> ```powershell
> npx firebase emulators:start --only firestore,auth,storage
> ```

---

## 🔥 Firebase Indexes

Deploy composite indexes before first use:
```powershell
npx firebase-tools deploy --only firestore:indexes
```

---

## 📦 Key Scripts

| Script | Command | Description |
|--------|---------|-------------|
| Dev (all) | `npm run dev` | Backend + Frontend + Electron concurrently |
| Backend only | `npm run dev:backend` | Just the Express server |
| Frontend only | `npm run dev:frontend` | Just the Vite dev server |
| Build | `npm run build` | Production Electron installer |
| Tests | `npm run test` | Jest integration tests |
| Firebase MCP | `npm run firebase:mcp` | Launch Firebase MCP server |

---

## 🎨 Design System

Color palette defined in `frontend/src/index.css`:

| Token | Value | Usage |
|-------|-------|-------|
| `--primary` | `#4A90E2` | Buttons, links, nav active state |
| `--secondary` | `#50C878` | Success, available, confirm |
| `--accent` | `#FF6B6B` | Emergency, danger, alerts |
| `--warning` | `#F5A623` | Appointments pending, warnings |
| `--bg` | `#F7F9FC` | Page background |

Typography: **Inter** (body) + **Poppins** (headings)
