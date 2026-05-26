# Instructor Guide — Live Demo Script

Use the runnable project in `demo/`. This guide assumes students know basic CRUD but **not** React Context, custom hooks, or advanced patterns.

**Before class:** Start MongoDB, run server + client, run `npm run seed`, test admin login once.

---

## Part A — Backend demo (60–75 min)

### A1. Show the big picture (5 min)

Draw on board:

```
Browser → JSON + Bearer token → Express → MongoDB
```

Say: *"Today we add a gate. Without the right token, the API says no."*

Open `demo/server/src/index.js` — point at three route groups: `/api/auth`, `/api/tasks`, `/api/admin`.

### A2. User model (5 min)

Open `demo/server/src/models/User.js`.

- `email` unique → no duplicate accounts  
- `password` will store hash, not plain text  
- `role` → used later for admin  

### A3. Register + bcrypt (10 min)

Open `demo/server/src/routes/auth.js` → `POST /register`.

Live: Postman or Thunder Client → register `alice@test.com`.

Open Compass → show `$2a$10$...` password field.

**Ask class:** "Why can't we save `password123` directly?"

### A4. Login + JWT (15 min)

Same file → `POST /login` → returns `{ token, user }`.

Open `demo/server/src/utils/token.js` — explain payload: `sub` = user id, `role`.

Paste token into https://jwt.io — show header.payload.signature.

**Ask class:** "Is the password inside the JWT?" (No.)

### A5. Middleware (15 min)

Open `demo/server/src/middleware/auth.js`.

Walk line by line:

1. Read `Authorization` header  
2. Must start with `Bearer `  
3. `jwt.verify` → `req.user`  
4. `next()` or return 401  

Open `demo/server/src/routes/tasks.js` — `router.use(requireAuth)`.

Demo: `GET /api/tasks` without header → 401. With Bearer token → list.

**Important teaching moment:** `owner: req.user.id` on create — never from `req.body`.

### A6. Authorization (10 min)

Show delete with ownership check in `tasks.js`.

Show `demo/server/src/routes/admin.js` — `requireRole('admin')`.

Login as normal user → try admin URL in Postman → 403.

Login as admin → works.

---

## Part B — React demo (45–60 min)

**Tell students:** "We will not use Context today. We keep login state in `App.jsx` and pass it down with props."

### B1. React building blocks recap (10 min)

On board:

| Idea | In our demo |
|------|-------------|
| `useState` | `token`, `user` in App |
| `useEffect` | Load `/api/auth/me` when app starts |
| Props | `token` passed to `TasksPage` |
| Controlled input | `value` + `onChange` on login form |
| `fetch` | All calls in `api.js` |

### B2. localStorage (5 min)

Open `demo/client/src/authStorage.js`.

Explain: HTTP is stateless; browser must remember token between refreshes.

**Caution:** Fine for teaching; production has more secure options (mention briefly).

### B3. api.js (10 min)

Open `demo/client/src/api.js` → `login` and `fetchTasks`.

Highlight one line:

```js
Authorization: `Bearer ${token}`
```

Same string the Postman header uses.

### B4. App.jsx (15 min)

Open `demo/client/src/App.jsx`.

Order to explain:

1. `useState(() => getToken())` — read saved token on first render  
2. `useEffect` + `fetchMe` — validate token, set `user`  
3. `handleLogin` — save token, update state  
4. `handleLogout` — clear everything  
5. `PrivateRoute` — if no token, `<Navigate to="/login" />`  

### B5. LoginPage + TasksPage (10 min)

`LoginPage.jsx`: form → `login()` → `onLogin(token, user)` from props.

`TasksPage.jsx`: `useEffect` loads tasks when `token` exists.

Live: login → create task → logout → try `/tasks` → redirect.

### B6. Admin UI guard (5 min)

`Navbar.jsx`: only show Admin link if `user.role === 'admin'`.

`App.jsx` route: double-check role before rendering `AdminPage`.

**Ask class:** "Why check on server AND client?"  
(Client hide button = UX; server = real security.)

---

## Part C — End-to-end checklist (5 min)

Run through quickly:

- [ ] Register  
- [ ] Login → token in Application tab → Local Storage  
- [ ] Create task  
- [ ] Second user cannot see tasks  
- [ ] 403 on wrong delete (Postman)  
- [ ] Admin sees all  
- [ ] Refresh stays logged in  
- [ ] Logout clears access  

---

## Troubleshooting during demo

| Problem | Fix |
|---------|-----|
| Cannot connect MongoDB | Check `MONGODB_URI`, is mongod running? |
| CORS error | Client must use Vite proxy (`/api` in fetch) — use `npm run dev`, not opening `index.html` directly |
| 401 always | Typo in Bearer, expired token, wrong JWT_SECRET |
| Admin link missing | `npm run seed`, login again |
| Empty tasks | Wrong user logged in |

---

## Files to open side-by-side when teaching React

1. `demo/client/src/App.jsx`  
2. `demo/client/src/pages/LoginPage.jsx`  
3. `demo/client/src/pages/TasksPage.jsx`  
4. `demo/client/src/api.js`  

Students can clone `demo/` and trace every file while you speak.
