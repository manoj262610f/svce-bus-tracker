# SVCE Bus Tracker

**Every Bus. Every Route. Every Journey. Live.**

Multi-college smart campus transportation platform starting with **Sri Venkateshwara College of Engineering (SVCE), Karnataka, India**.

## Monorepo & Workspace Structure

```text
svce-bus-tracker/
├── src/                         # Web SPA (React + TypeScript + Vite + Tailwind CSS + React Router)
│   ├── components/              # BrandLogo, ProtectedRoute, ErrorBoundary
│   ├── context/                 # AuthContext (Firebase Auth + live Firestore role sync)
│   ├── layouts/                 # DashboardLayout (deep navy sidebar + responsive top bar)
│   ├── pages/
│   │   ├── auth/                # Login, Register, Forgot Password, Email Verification
│   │   ├── student/             # Student Dashboard
│   │   ├── driver/              # Driver Console
│   │   ├── admin/               # College Administrator Control Panel
│   │   ├── super-admin/         # Platform Super-Admin Multi-College Panel
│   │   └── shared/              # Role sub-views, Profile & Notification Preferences
│   └── services/                # Firebase SDK init, Auth service, Firestore service
├── apps/
│   └── mobile/                  # Android React Native + Expo Router foundation
├── packages/
│   └── shared/                  # Shared domain types, validation schemas, role constants
├── functions/                   # Firebase Cloud Functions (server-side role review & audit)
├── firebase/                    # Firestore composite indexes & Storage rules
├── docs/                        # Stage setup & testing guides
├── firebase-blueprint.json      # Firestore schema Intermediate Representation
├── firestore.rules              # Hardened Eight-Pillar Firestore security rules
├── firestore.rules.test.ts      # Dirty Dozen adversarial rules test suite
└── security_spec.md             # Security invariants & attack test matrix
```

## Stage 1 Run Commands

### Web Application
```bash
npm install
npm run dev       # Runs Vite on http://localhost:3000
npm run lint      # TypeScript type-check
npm run build     # Production build
npx eslint firestore.rules
```

### Android Expo Foundation (`apps/mobile`)
```bash
cd apps/mobile
npm install
npx expo start --android
```

### Cloud Functions (`functions`)
```bash
cd functions
npm install
npm run build
```

See `docs/STAGE1_SETUP_AND_TESTING.md` for Firebase Console configuration (including enabling Email/Password Auth) and the Stage 1 verification checklist.
