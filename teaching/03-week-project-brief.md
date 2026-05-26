# Week Project — Secure Task Board

**Due:** 7 calendar days after the auth lesson  
**Submit:** GitHub link + README + demo video (3–5 min) **or** live demo in class  
**Teams:** Individual (default) or pairs with approval  
**Starter allowed:** Fork `demo/` or add auth to your existing CRUD app  

---

## 1. What you are building

A **task board** where:

- Visitors **register** and **login**
- Each user sees and edits **only their tasks**
- An **admin** sees all users and all tasks and can delete any task
- The React app shows the correct screens for logged-in vs logged-out users

This is the same idea as the instructor `demo/`, but **you write and understand your own code**.

---

## 2. Learning outcomes (what we grade)

By submitting, you prove you can:

1. Hash passwords and never leak them in JSON  
2. Issue and verify JWTs  
3. Protect Express routes with middleware  
4. Enforce **ownership** on resources  
5. Enforce **role** for admin actions  
6. Store token in the browser and send `Authorization: Bearer` from React  
7. Block private pages when logged out (using **App state + props**, or equivalent you can explain)

You do **not** need React Context. If you use it, you must still explain your flow in the README.

---

## 3. Technical stack (required)

| Layer | Required |
|-------|----------|
| Database | MongoDB |
| API | Node.js + Express |
| Client | React (Vite recommended) |
| Password hashing | bcrypt or bcryptjs |
| Auth token | JWT in `Authorization: Bearer` header |

---

## 4. Backend API specification

### 4.1 Auth routes

| Method | Route | Who can call | Body / notes | Success |
|--------|-------|--------------|--------------|---------|
| POST | `/api/auth/register` | Anyone | `name`, `email`, `password` | 201 + user without password |
| POST | `/api/auth/login` | Anyone | `email`, `password` | 200 + `{ token, user }` |
| GET | `/api/auth/me` | Logged in | Header: Bearer token | 200 + user without password |

**Register errors**

- Missing fields → `400`  
- Email taken → `409`  
- Password &lt; 6 chars → `400` (recommended)  

**Login errors**

- Wrong email or password → `401` with **same** message (e.g. `Invalid credentials`)  

### 4.2 Task routes (all require login)

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/tasks` | List tasks where `owner === current user` |
| POST | `/api/tasks` | Create task; set `owner` from token **on server** |
| GET | `/api/tasks/:id` | One task if owner matches |
| PATCH | `/api/tasks/:id` | Update if owner matches |
| DELETE | `/api/tasks/:id` | Delete if owner matches |

**Task document (minimum)**

```js
{
  title: String,       // required
  description: String, // optional
  status: String,      // 'todo' | 'doing' | 'done'
  owner: ObjectId,     // ref User — required
  createdAt, updatedAt // timestamps
}
```

**Status codes**

- Not owner → `403`  
- Not found → `404`  
- Not logged in → `401`  

### 4.3 Admin routes (require `role: admin`)

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/admin/users` | All users, no passwords |
| GET | `/api/admin/tasks` | All tasks; populate owner `name` and `email` |
| DELETE | `/api/admin/tasks/:id` | Delete any task by id |

Non-admin → `403`.

### 4.4 Security rules (mandatory)

| Rule | Why |
|------|-----|
| Never return `password` in JSON | Basic security |
| Never set `owner` or `role` from `req.body` on create | Clients can lie |
| `JWT_SECRET` in `.env` only | Secrets not in Git |
| Use `requireAuth` before owner/role checks | AuthZ needs identity first |

---

## 5. Frontend specification (beginner-friendly)

### 5.1 Pages

| Route | Who sees it | Purpose |
|-------|-------------|---------|
| `/register` | Logged out | Create account |
| `/login` | Logged out | Get token |
| `/tasks` | Logged in | List/create/delete own tasks |
| `/admin` | Logged in **admin only** | All users + all tasks |

Redirect logged-in users away from `/login` and `/register` (optional but good UX).

### 5.2 State management — required pattern (choose one)

**Option A (recommended for class):** Same as `demo/client`

- `token` and `user` in `App.jsx` with `useState`  
- `authStorage.js` for `localStorage`  
- Pass `token` to pages as **props**  
- `PrivateRoute` component that checks `token`  

**Option B:** Small module + events (acceptable if documented)

**Option C:** React Context (acceptable only if README explains it clearly)

### 5.3 Files we expect (suggested structure)

```
client/src/
  App.jsx
  api.js              # all fetch calls
  authStorage.js      # get/save/clear token
  pages/
    LoginPage.jsx
    RegisterPage.jsx
    TasksPage.jsx
    AdminPage.jsx
  components/
    Navbar.jsx
```

### 5.4 React behavior checklist

- [ ] Controlled inputs on login/register forms  
- [ ] `e.preventDefault()` on submit  
- [ ] Show API error `message` to user (red text is fine)  
- [ ] Navbar shows user name + Logout when logged in  
- [ ] Admin link visible **only** if `user.role === 'admin'`  
- [ ] `/tasks` not accessible without token (redirect to login)  
- [ ] Page refresh keeps user logged in if token valid (`/api/auth/me`)  
- [ ] Logout clears token and user state  

### 5.5 `api.js` pattern (reference)

Every protected call must include:

```js
headers: {
  Authorization: `Bearer ${token}`,
}
```

Instructor will test with Postman **and** your UI.

---

## 6. README requirements

Your README must include:

1. **Project title and one-sentence description**  
2. **Install steps** — `npm install` in server and client folders  
3. **Environment** — copy `.env.example` to `.env` and list variables:
   - `MONGODB_URI`
   - `JWT_SECRET`
   - `PORT`  
4. **Run steps** — how to start API and React dev server  
5. **Test accounts** — emails/passwords OR how to create admin in MongoDB  
6. **Submission checklist** (copy section 8 below into README and check boxes)  
7. **Known issues** — honesty is fine  

---

## 7. Suggested 7-day plan

| Day | Focus | Deliverable |
|-----|-------|-------------|
| 1 | User model, register, login, JWT | Postman login works |
| 2 | `requireAuth`, task schema, POST/GET tasks | Create task with owner in DB |
| 3 | PATCH/DELETE + ownership checks | 403 test in Postman |
| 4 | Admin routes + seed admin user | Admin Postman tests pass |
| 5 | React: authStorage, api.js, App state | Login UI works |
| 6 | Tasks page + PrivateRoute + admin page | Full UI flow |
| 7 | README, test all flows, record demo | Submit |

---

## 8. Submission checklist (paste into README)

- [ ] Register works; duplicate email returns 409  
- [ ] Login returns JWT; `/api/auth/me` works  
- [ ] Tasks scoped to current user only  
- [ ] Cannot update/delete another user's task (403)  
- [ ] Admin routes blocked for normal user (403)  
- [ ] Admin can list/delete any task  
- [ ] React redirects when not logged in  
- [ ] Logout works; token removed from localStorage  
- [ ] No real secrets in Git (only `.env.example`)  
- [ ] Demo video or live demo ready  

---

## 9. Grading rubric (100 points)

| Criteria | Points | What we look for |
|----------|--------|------------------|
| AuthN | 25 | Register, login, bcrypt, JWT middleware |
| AuthZ | 25 | Owner checks; admin `requireRole` |
| API quality | 15 | Correct status codes; validation; no password in JSON |
| React | 20 | Login flow, protected routes, admin guard, errors shown |
| README + runs | 10 | We can follow your steps without fixing your code |
| Code clarity | 5 | Sensible file names; not one 800-line file |

### Deductions

| Issue | Penalty |
|-------|---------|
| Plain-text passwords in DB | −20 |
| Missing ownership checks on write routes | −15 |
| Real `.env` committed to GitHub | Cap at 50 until removed and rotated secrets |

### Grade bands

- **90–100:** All requirements + clean UX + good README  
- **75–89:** Core security works; minor UI/README gaps  
- **60–74:** Auth works but missing admin or weak ownership checks  
- **Below 60:** Login or middleware not working; major security holes  

---

## 10. How to create an admin user

**Method 1 — MongoDB Compass**

Find your user document → set `role` to `"admin"` → save → **log in again**.

**Method 2 — mongosh**

```js
db.users.updateOne(
  { email: "you@school.com" },
  { $set: { role: "admin" } }
)
```

**Method 3 — seed script (bonus)**

`node seed.js` that creates `admin@school.com` with hashed password.

Document which method you used in README.

---

## 11. Demo video script (3–5 minutes)

Record screen + voice. Show in order:

1. Register new user  
2. Login → open DevTools → Local Storage has token (blur if you want)  
3. Create 2 tasks  
4. Logout → login as second user → first user's tasks not visible  
5. Postman (optional on video): User 2 tries DELETE User 1 task → 403  
6. Login as admin → admin page → delete a task  
7. Compass: hashed password field (10 seconds)  

---

## 12. FAQ for students

**Q: Can I use the instructor demo and change colors?**  
A: You can use it as reference, but submission must be **your** implementation you can explain in a code review.

**Q: Do I need React Router?**  
A: Recommended. If you use one-page `if (page === 'login')` instead, README must document routes clearly.

**Q: What if my token expires during work?**  
A: Log in again. Optional bonus: show "Session expired" message on 401.

**Q: Can two students share one database?**  
A: Each student/pair should use their own database name or Atlas cluster to avoid deleting each other's data.

**Q: Is Context required?**  
A: No. Use App state + props like the lesson demo.

---

## 13. Instructor review notes

**Pass line:** All routes in sections 4.1–4.3 work; React cannot access `/tasks` without login; owner enforced on server.

**Frequent failures**

- `owner: req.body.owner` on create  
- Admin routes without `requireRole`  
- React sends token on GET but forgets on DELETE  
- Admin link shown but server returns 403 (OK if server is correct; fix UX)  

**Optional live review:** Day 6 — 5-minute spot check per student: explain `requireAuth` in their own words.

---

## 14. Academic integrity

Discussing concepts with classmates is encouraged. Copy-pasting a full auth boilerplate from the internet without understanding will not help in the technical interview or oral quiz.

Oral quiz examples:

- "What does `next()` do in middleware?"  
- "Where do we set `owner` for a new task?"  
- "What is the difference between 401 and 403?"
