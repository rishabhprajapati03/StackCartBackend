# Ecommerce Backend

Backend API for React + TypeScript ecommerce frontend.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Copy `.env.example` to `.env` and fill in your values:
   - Get Firebase credentials from Firebase Console > Project Settings > Service Accounts > Generate New Private Key
   - Set your MongoDB connection string (local or MongoDB Atlas)

3. Start development server:
```bash
npm run dev
```

4. Health check:
```bash
curl http://localhost:5000/api/health
```

## Authentication

Frontend sends Firebase ID token in header:
```
Authorization: Bearer <firebase-token>
```

Backend verifies token and automatically creates/finds user in MongoDB.

## Environment Variables

- `PORT` - Server port (default: 5000)
- `MONGODB_URI` - MongoDB connection string
- `FIREBASE_PROJECT_ID` - Firebase project ID
- `FIREBASE_PRIVATE_KEY` - Firebase private key (with \n preserved)
- `FIREBASE_CLIENT_EMAIL` - Firebase service account email
- `NODE_ENV` - Environment (development/production)

## Deployment

Compatible with Render, Railway, Fly.io, or any Node.js hosting platform.

Set environment variables in your hosting platform's dashboard.
