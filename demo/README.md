# Instructor Demo — Auth + Task Board

Runnable full-stack example for teaching. React uses **beginner patterns only** (no Context): `useState` in `App.jsx`, props, and a small `authStorage.js` file.

## Prerequisites

- Node.js 18+
- MongoDB running locally **or** MongoDB Atlas connection string

## Quick start

### 1. Server

```bash
cd demo/server
cp .env.example .env
# Edit .env — set MONGODB_URI and JWT_SECRET
npm install
npm run seed
npm run dev
```

Server: http://localhost:5000  
Health check: http://localhost:5000/api/health

### 2. Client (new terminal)

```bash
cd demo/client
npm install
npm run dev
```

App: http://localhost:5173

### Demo accounts

| Email | Password | Role |
|-------|----------|------|
| admin@demo.com | admin123 | admin |
| (register any) | your choice | user |

Run `npm run seed` in `server` to create/reset the admin user.

## What to show in class

1. Register a normal user → login → add tasks  
2. Open MongoDB Compass → hashed password, `owner` on tasks  
3. Register second user → they do not see first user's tasks  
4. Login as admin → Admin page → delete any task  
5. Postman: call `DELETE /api/tasks/:id` with wrong user's token → `403`  
6. Refresh browser while logged in → still logged in (token in localStorage)  
7. Logout → protected `/tasks` redirects to login  

## Project layout

```
demo/
  server/src/
    index.js          # Express app
    models/           # User, Task
    middleware/auth.js
    routes/           # auth, tasks, admin
  client/src/
    App.jsx           # token + user state (teach here)
    authStorage.js    # localStorage helpers
    api.js            # fetch with Bearer token
    pages/            # Login, Register, Tasks, Admin
```

See `teaching/00-instructor-demo-guide.md` for a minute-by-minute demo script.
