# Peer-to-Peer Lab — Authentication & Authorization (2 hours, in-depth)

**Format:** Pairs (driver + navigator). Rotate roles every exercise.  
**Starter code:** Use `demo/` from this repo, or your own half-finished CRUD project.  
**React level:** Beginners — use `App.jsx` + props pattern from the lesson (no Context required).

---

## Before the lab — instructor checklist

- [ ] MongoDB reachable for all pairs  
- [ ] `demo/server` runs (`npm run dev`)  
- [ ] `demo/client` runs (`npm run dev`)  
- [ ] `npm run seed` created admin user  
- [ ] Postman/Thunder Client collection optional (see requests below)  
- [ ] Project screen or handout with **401 vs 403** definitions  

---

## Setup (5 minutes)

1. Each pair clones or copies `demo/`.  
2. Pair creates **two** test emails: `pairA@test.com`, `pairB@test.com`.  
3. Driver opens server terminal; navigator opens client + Compass/Atlas.  
4. Read rules aloud:

**P2P rules**

- Navigator explains *what* to do; driver types.  
- Switch roles when timer rings.  
- Stuck 5+ minutes → ask neighbor pair, then instructor.  
- Do not skip checkpoints — they are the learning outcome.

---

## Exercise 1 — Register and inspect the database (20 min)

### Learning goal

Understand that passwords are **hashed at register** and emails are **unique**.

### Steps

1. Open `demo/server/src/routes/auth.js` — find `POST /register`.  
2. Register `pairA@test.com` with password `test1234` via UI or Postman:

```
POST http://localhost:5000/api/auth/register
Content-Type: application/json

{
  "name": "Pair A",
  "email": "pairA@test.com",
  "password": "test1234"
}
```

3. Register `pairB@test.com` — expect `201`.  
4. Register `pairA@test.com` again — expect **`409`** and message about email.  
5. In MongoDB, open the `users` document:
   - `password` starts with `$2a$` or `$2b$`  
   - `role` is `user`  

### Pair checkpoint (write answer in notebook)

1. Why can't we use `===` to compare password on login?  
2. What HTTP code means "email already taken"?

**Expected answers**

1. Because register stored a **hash** with salt; login must use `bcrypt.compare(plain, hash)`.  
2. **409 Conflict**

### Stretch

- Add validation: password shorter than 6 → `400` with clear message.  
- Try registering with missing `name` → `400`.

### If using Postman only (no UI)

Same requests as above; skip UI steps.

---

## Exercise 2 — Login, JWT, and token failure (25 min)

### Learning goal

Issue a token, read its payload, see what happens when secret changes or token is missing.

### Steps

1. `POST /api/auth/login` with `pairA@test.com` / `test1234`.  
2. Copy `token` from JSON response.  
3. Go to https://jwt.io — paste token — find:
   - `sub` (user id)  
   - `role`  
   - `exp` (expiry timestamp)  
4. Wrong password login → **`401`**, message `Invalid credentials`.  
5. Wrong email login → **same** `401` message (why?).  
6. `GET http://localhost:5000/api/tasks` **without** header → `401`.  
7. Same request with header:

```
Authorization: Bearer PASTE_TOKEN_HERE
```

→ `200` and `[]` or list of tasks.

8. **Break the token:** change one character in the token → `401` again.

### Pair checkpoint

1. Is the password inside the JWT? (Yes/No)  
2. What header name and format does our API expect?

**Expected:** No password in JWT. Header: `Authorization: Bearer <token>`.

### Role swap — 12 min mark

### Stretch

- Stop server, change `JWT_SECRET` in `.env`, restart.  
- Old token should fail `jwt.verify` → `401`.  
- Login again → new token works.

**Discuss:** Why must React user log in again after secret change?

---

## Exercise 3 — Protected tasks and owner field (30 min)

### Learning goal

`requireAuth` attaches `req.user.id`; create/list only own tasks.

### Steps

1. Open `demo/server/src/routes/tasks.js`.  
2. As User A (token A), create 3 tasks via UI or:

```
POST /api/tasks
Authorization: Bearer TOKEN_A
Content-Type: application/json

{ "title": "Task 1" }
```

3. `GET /api/tasks` with token A → see 3 tasks.  
4. Login as User B — `GET /api/tasks` with token B → **must not** see User A's tasks.  
5. In Compass, open a `tasks` document — `owner` should equal User A's `_id`.  

### Pair challenge

Navigator predicts User B's task count before driver sends request. Driver runs request. Compare.

### Debug scenarios (instructor can assign one if pair finishes early)

| Symptom | Likely cause |
|---------|----------------|
| User B sees A's tasks | `find()` not filtering by `owner` |
| Empty list for A | Created tasks without `owner` or wrong id |
| 401 on create | Forgot Bearer on POST |

### Stretch

- `GET /api/tasks/:id` for another user's id → `403`.  
- Trace code path: which line returns 403?

---

## Exercise 4 — Authorization: 403 in two flavors (25 min)

### Learning goal

Distinguish **ownership** vs **role** authorization.

### Part A — Ownership (15 min)

1. User A creates one task; copy task `_id`.  
2. User B sends:

```
DELETE /api/tasks/TASK_ID
Authorization: Bearer TOKEN_B
```

→ **`403`** `Not your task`  

3. User A deletes same task with token A → **`200`**.

### Part B — Role (10 min)

1. Run `npm run seed` or set `pairA@test.com` role to `admin` in MongoDB.  
2. User A must **log in again** to get admin role inside JWT.  
3. User B (normal user) calls:

```
GET /api/admin/users
Authorization: Bearer TOKEN_B
```

→ **`403` Forbidden**  

4. User A admin token → **`200`** list of users.

### Pair checkpoint (say out loud)

Fill in the blanks:

- "401 means __________."  
- "403 means __________."  
- "Our DELETE returned 403 because __________."

**Sample answers**

- Not authenticated / bad token  
- Authenticated but not allowed  
- Task belongs to another user (or not admin for admin route)

---

## Exercise 5 — React: token, fetch, refresh (15 min)

### Learning goal

Connect UI to the same Bearer header used in Postman — **without Context**.

### Steps

1. Open `demo/client/src/App.jsx` — find `token` state and `handleLogin`.  
2. Open `demo/client/src/pages/LoginPage.jsx` — trace: submit → `login()` → `onLogin`.  
3. Login in browser → DevTools → Application → Local Storage → see token key.  
4. Create a task on `/tasks` — confirm it appears.  
5. Refresh page (F5) — still on tasks, still logged in. Why? (`getToken()` on startup + `fetchMe`)  
6. Click Logout — try to open `/tasks` manually → redirected to `/login`.  

### Stretch

- In `api.js`, temporarily remove `Authorization` header from `fetchTasks` — see error in UI.  
- Restore header — works again.  
- Add `console.log(token)` in `TasksPage` — confirm prop arrives.

### Beginner help card (print or slide)

```
LoginPage does NOT store token itself.
It calls onLogin(token, user) → App saves token → passes token to TasksPage as prop.
```

---

## Wrap-up (5 min)

Each pair shares **one sentence** (30 sec):

- Biggest bug you fixed, **or**  
- One rule you will not forget (e.g. "never trust owner from body")

---

## Instructor answer key

| Test | Expected |
|------|----------|
| Duplicate email | 409 |
| Bad login | 401, `Invalid credentials` |
| No Bearer | 401 |
| B deletes A's task | 403 |
| B hits admin route | 403 |
| Admin hits admin route | 200 |
| bcrypt | compare on login, hash on register |

---

## Timing summary

| Time | Exercise |
|------|----------|
| 0:00–0:05 | Setup |
| 0:05–0:25 | Ex 1 Register |
| 0:25–0:50 | Ex 2 JWT |
| 0:50–1:20 | Ex 3 Tasks + owner |
| 1:20–1:45 | Ex 4 AuthZ |
| 1:45–2:00 | Ex 5 React |
| 2:00–2:05 | Wrap-up |

---

## After the lab

Assign the week project: [03-week-project-brief.md](./03-week-project-brief.md).

Pairs who finished early: start README outline for the project, do not implement full project in class.
