# Authentication & Authorization — Step-by-Step Lesson (In-Depth)

**Audience:** Students who built basic CRUD with Express + MongoDB and simple React (forms, `useState`, `fetch`).  
**Not assumed:** React Context, Redux, custom hooks, advanced routing patterns.  
**Runnable demo:** See `demo/` in this repo — teach alongside this document.  
**Instructor script:** See [00-instructor-demo-guide.md](./00-instructor-demo-guide.md).

---

## How this course is organized

| Piece | File / folder |
|-------|----------------|
| Live code you run | `demo/server` + `demo/client` |
| This lesson | `teaching/01-lesson-auth-step-by-step.md` |
| 2-hour pair lab | `teaching/02-peer-exercises-2-hours.md` |
| Week homework | `teaching/03-week-project-brief.md` |

---

## 0. Vocabulary and mental model (15 minutes)

### 0.1 Two different questions

| Question | Name | Who answers it |
|----------|------|----------------|
| Who are you? | **Authentication (AuthN)** | Login (email + password) → JWT |
| What may you do? | **Authorization (AuthZ)** | Server checks owner or role |

**Analogy:** A concert venue.  
- **AuthN:** Show your ticket at the door (prove identity).  
- **AuthZ:** Your ticket says "Floor" — security stops you from entering VIP (permission).

### 0.2 Key terms

| Term | Plain English | In our project |
|------|---------------|----------------|
| Credential | Secret only the user knows | Password |
| Hash | One-way scramble of password | `$2a$10$...` in MongoDB |
| JWT | Signed string proving login | Sent as `Authorization: Bearer ...` |
| Middleware | Code that runs *before* your route handler | `requireAuth` |
| Owner | User who created a resource | `task.owner` |
| Role | Type of account | `user` or `admin` |

### 0.3 HTTP status codes you must know

| Code | Meaning | Example in auth |
|------|---------|-----------------|
| 400 | Bad request (client sent invalid data) | Missing email on register |
| 401 | Not authenticated | No token, wrong password, expired JWT |
| 403 | Authenticated but not allowed | User B deletes User A's task |
| 404 | Resource not found | Task id does not exist |
| 409 | Conflict | Email already registered |

**Teaching tip:** Students often mix up 401 and 403. Drill: *401 = we don't know who you are; 403 = we know you, but you can't do that.*

### 0.4 Architecture diagram (draw first)

```
┌─────────────┐     POST /login      ┌─────────────┐     ┌──────────┐
│   React     │ ──────────────────►  │   Express   │ ──► │ MongoDB  │
│  (browser)  │ ◄── { token, user }  │   (API)     │     │  users,  │
└─────────────┘                      └─────────────┘     │  tasks   │
       │                                    ▲             └──────────┘
       │   GET /api/tasks                   │
       │   Header: Authorization: Bearer JWT  │
       └────────────────────────────────────┘
                    requireAuth → req.user.id
```

---

## 1. Backend — User model (20 minutes)

### 1.1 Why a separate `User` collection?

Your products/tasks/notes should **not** store passwords. Users are their own collection.

**Demo file:** `demo/server/src/models/User.js`

```js
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,      // database enforces one account per email
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: true, minlength: 6 },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
```

### 1.2 Field-by-field explanation

- **`unique: true` on email** — second register with same email fails (we return 409).
- **`lowercase: true`** — `Alice@Mail.com` and `alice@mail.com` are treated the same.
- **`password` in schema** — stores the **hash**, never the typed password.
- **`role`** — defaults to `user`; admins are promoted manually or via seed script.

### 1.3 Task model with owner

**Demo file:** `demo/server/src/models/Task.js`

Every protected resource needs a link to the user who owns it:

```js
owner: {
  type: mongoose.Schema.Types.ObjectId,
  ref: 'User',
  required: true,
},
```

Later: `Task.find({ owner: req.user.id })` returns only that user's rows.

---

## 2. Backend — Password hashing with bcrypt (25 minutes)

### 2.1 Why hash?

If someone steals your database, they must not read real passwords.

- Hashing is **one-way** (you cannot get `hello123` back from the hash).
- Same password → different hash each time (salt) — rainbow tables don't work.

```bash
npm install bcryptjs
```

### 2.2 Register route — line by line

**Demo file:** `demo/server/src/routes/auth.js` → `POST /register`

```js
router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;

  // 1) Validate input
  if (!name || !email || !password) {
    return res.status(400).json({ message: 'All fields are required' });
  }

  // 2) Check duplicate email
  const exists = await User.findOne({ email });
  if (exists) {
    return res.status(409).json({ message: 'Email already in use' });
  }

  // 3) Hash password BEFORE save
  const hashed = await bcrypt.hash(password, 10);

  // 4) Create user
  const user = await User.create({ name, email, password: hashed });

  // 5) Respond WITHOUT password field
  res.status(201).json({ id: user._id, name: user.name, email: user.email, role: user.role });
});
```

### 2.3 Classroom demo steps

1. Register `student1@test.com` / `pass1234`  
2. Open MongoDB Compass → `users` collection  
3. Point at `password`: starts with `$2a$` — that is bcrypt  

### 2.4 Common student mistakes

| Mistake | Why it's wrong |
|---------|----------------|
| Save `req.body.password` directly | Anyone with DB access sees real passwords |
| Return full `user` object after create | Might include `password` field |
| Different error for "email taken" vs "invalid email" on login | OK on register; on **login** keep messages generic |

---

## 3. Backend — Login and bcrypt.compare (20 minutes)

### 3.1 Login flow

```js
const user = await User.findOne({ email });
if (!user) {
  return res.status(401).json({ message: 'Invalid credentials' });
}

const match = await bcrypt.compare(password, user.password);
if (!match) {
  return res.status(401).json({ message: 'Invalid credentials' });
}
```

### 3.2 Why `bcrypt.compare` and not `===`?

On register you ran `hash(plain)`. You **cannot** hash the login password and compare strings — the salt differs each time.

`compare(plain, storedHash)` runs the correct algorithm internally.

### 3.3 Security: same message for wrong email and wrong password

Do **not** say "email not found" vs "wrong password" — attackers could discover which emails exist.

---

## 4. Backend — JWT tokens (30 minutes)

### 4.1 Problem JWT solves

After login, the server must recognize the user on the **next** requests without sending password again.

**JWT approach:** Server signs a small JSON payload. Client sends it back. Server verifies signature.

### 4.2 Install and configure

```bash
npm install jsonwebtoken
```

**`.env`**

```
JWT_SECRET=use_a_long_random_string_at_least_32_characters
```

Never commit real `.env` to Git. Commit `.env.example` only.

### 4.3 Sign token — demo file `demo/server/src/utils/token.js`

```js
function signToken(user) {
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '2h' }
  );
}
```

| Payload field | Meaning |
|---------------|---------|
| `sub` | Subject = user id (standard JWT name) |
| `role` | For admin checks (see caveats in section 6) |

**Do NOT put in JWT:** password, credit card, private messages.

### 4.4 Return token on login

```js
const token = signToken(user);
res.json({
  token,
  user: { id: user._id, name: user.name, email: user.email, role: user.role },
});
```

### 4.5 Classroom activity — jwt.io

1. Copy token from Postman response  
2. Paste at https://jwt.io  
3. Show three parts: header, payload, signature  
4. Change one character → signature invalid → server returns 401  

---

## 5. Backend — Authentication middleware (25 minutes)

### 5.1 What is middleware?

In Express, middleware is a function `(req, res, next)`.

- Can read/modify `req`  
- Can end the response (error)  
- Or call `next()` to continue to the route handler  

Chain example:

```
Request → requireAuth → your route handler → Response
```

### 5.2 Full middleware — `demo/server/src/middleware/auth.js`

```js
function requireAuth(req, res, next) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'No token provided' });
  }

  const token = header.split(' ')[1];

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}
```

**Explain each line in class:**

1. `authorization` header — convention for JWT APIs  
2. `Bearer ` prefix — type of token (there are others; we use Bearer)  
3. `split(' ')[1]` — extract token after the space  
4. `jwt.verify` — checks signature + expiry  
5. `req.user` — attach identity for routes below  
6. `next()` — allow the route to run  

### 5.3 Protect task routes

**Demo:** `demo/server/src/routes/tasks.js`

```js
router.use(requireAuth);  // every route in this file needs login

router.get('/', async (req, res) => {
  const tasks = await Task.find({ owner: req.user.id });
  res.json(tasks);
});

router.post('/', async (req, res) => {
  const task = await Task.create({
    title: req.body.title,
    owner: req.user.id,   // FROM TOKEN — never req.body.owner
  });
  res.status(201).json(task);
});
```

### 5.4 Postman demo script

| Step | Action | Expected |
|------|--------|----------|
| 1 | GET `/api/tasks` no header | 401 |
| 2 | Login → copy token | 200 + token |
| 3 | GET `/api/tasks` with `Authorization: Bearer <token>` | 200 + array |
| 4 | POST task with title | 201, `owner` matches your user id in Compass |

---

## 6. Backend — Authorization (30 minutes)

### 6.1 Ownership check (most common)

Authentication already set `req.user.id`. Now compare to document owner:

```js
if (task.owner.toString() !== req.user.id) {
  return res.status(403).json({ message: 'Not your task' });
}
```

**Why `.toString()`?** `owner` is an ObjectId object; `req.user.id` from JWT is a string. Both must be same type to compare.

### 6.2 Role middleware

```js
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    next();
  };
}
```

**Demo:** `demo/server/src/routes/admin.js`

```js
router.use(requireAuth, requireRole('admin'));
```

### 6.3 `/api/auth/me` — who am I?

After page refresh, React has token but might not have `user` object in memory. Route:

```js
router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.user.id).select('-password');
  res.json({ id: user._id, name: user.name, email: user.email, role: user.role });
});
```

`.select('-password')` — Mongoose excludes password field from query result.

### 6.4 Important caveat (mention to advanced students)

Role in JWT is set at **login time**. If you change role in MongoDB, user must **log in again** unless you re-read role from DB in middleware.

For the week project, document this behavior in README.

### 6.5 Create admin for demos

In `demo/server`:

```bash
npm run seed
```

Logs: `admin@demo.com` / `admin123`

---

## 7. React prerequisites — what students must understand (20 minutes)

**Say explicitly:** "We are not using Context today. That is a later topic."

### 7.1 Concepts map

| React idea | Simple explanation | Where in demo |
|------------|-------------------|---------------|
| Component | Function that returns UI | `LoginPage.jsx` |
| `useState` | Variable that triggers re-render when changed | `const [email, setEmail] = useState('')` |
| `useEffect` | Run code after render (e.g. load data) | `TasksPage` loads tasks |
| Props | Data passed parent → child | `token` passed to `TasksPage` |
| Controlled input | React owns input value | `value={email}` + `onChange` |
| Conditional render | Show A or B | `error && <p>...</p>` |
| React Router | Different URLs show different pages | `/login`, `/tasks` |

### 7.2 Controlled input pattern (review)

```jsx
const [email, setEmail] = useState('');

<input
  type="email"
  value={email}
  onChange={(e) => setEmail(e.target.value)}
/>
```

Every keystroke: `onChange` → `setEmail` → React re-renders → input shows new value.

### 7.3 Form submit pattern (review)

```jsx
async function handleSubmit(e) {
  e.preventDefault();  // stop full page reload
  try {
    const data = await login({ email, password });
    // success...
  } catch (err) {
    setError(err.message);
  }
}

<form onSubmit={handleSubmit}>...</form>
```

### 7.4 `useEffect` for loading data (review)

```jsx
useEffect(() => {
  fetchTasks(token).then(setTasks).catch(...);
}, [token]);
```

**Read aloud:** "When `token` changes, run this again."

Dependency array `[token]` — students forget this and get stale data.

---

## 8. React — Storing the token (15 minutes)

### 8.1 Why localStorage?

HTTP does not remember login between requests. Browser must store the token somewhere.

**Demo file:** `demo/client/src/authStorage.js`

```js
const TOKEN_KEY = 'auth_demo_token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}
```

**Show in DevTools:** Application → Local Storage → see key after login.

### 8.2 Security note (one slide)

`localStorage` is OK for teaching. In production, teams often prefer httpOnly cookies to reduce XSS risk. Server security (ownership checks) matters more than where token is stored for this course.

---

## 9. React — API module (20 minutes)

**Demo file:** `demo/client/src/api.js`

Keep **all** `fetch` calls in one file so students see the pattern once.

```js
export async function fetchTasks(token) {
  const res = await fetch('/api/tasks', {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}
```

### 9.1 Vite proxy — why `/api` not `http://localhost:5000`

**Demo file:** `demo/client/vite.config.js`

```js
proxy: { '/api': { target: 'http://localhost:5000' } }
```

Browser thinks API is same origin → avoids CORS confusion for beginners.

---

## 10. React — App.jsx owns login state (30 minutes)

**Demo file:** `demo/client/src/App.jsx`

This is the **center** of the frontend lesson.

### 10.1 State we keep

```jsx
const [token, setToken] = useState(() => getToken());
const [user, setUser] = useState(null);
```

- `token` — string or null  
- `user` — `{ name, email, role }` for navbar  

### 10.2 On app load — validate token

```jsx
useEffect(() => {
  if (!token) return;
  fetchMe(token)
    .then(setUser)
    .catch(() => handleLogout());
}, [token]);
```

**Story for students:** "User refreshed page. We still have token in localStorage. We ask server `/me` — are you still valid?"

### 10.3 Login success handler

```jsx
function handleLogin(newToken, newUser) {
  saveToken(newToken);
  setToken(newToken);
  setUser(newUser);
}
```

Passed to `LoginPage` as prop: `<LoginPage onLogin={handleLogin} />`

### 10.4 Logout

```jsx
function handleLogout() {
  clearToken();
  setToken(null);
  setUser(null);
}
```

### 10.5 PrivateRoute — guard pages

```jsx
function PrivateRoute({ token, children }) {
  if (!token) return <Navigate to="/login" replace />;
  return children;
}
```

Usage:

```jsx
<Route
  path="/tasks"
  element={
    <PrivateRoute token={token}>
      <TasksPage token={token} user={user} />
    </PrivateRoute>
  }
/>
```

**Props flow diagram:**

```
App (token, user, handleLogin, handleLogout)
 ├── Navbar (user, onLogout)
 ├── LoginPage (onLogin)
 └── TasksPage (token, user)
```

### 10.6 Why we skip Context for now

Context solves "pass props through many levels." Our app is small — props from `App` are enough.

When students master this, you can say: "Context stores the same `token`/`user` without prop drilling."

---

## 11. React — LoginPage and TasksPage (25 minutes)

### 11.1 LoginPage

**Demo file:** `demo/client/src/pages/LoginPage.jsx`

Flow:

1. User fills form  
2. `handleSubmit` calls `login({ email, password })` from `api.js`  
3. On success: `onLogin(data.token, data.user)` — parent updates state  
4. `navigate('/tasks')` — React Router changes URL  

### 11.2 TasksPage

**Demo file:** `demo/client/src/pages/TasksPage.jsx`

1. `useEffect` → `fetchTasks(token)`  
2. Render list  
3. Create form → `createTask(token, { title })`  
4. Delete button → `deleteTask(token, id)`  

### 11.3 Admin UI — client-side guard only for UX

**Navbar:** show Admin link only if `user.role === 'admin'`.

**Server still enforces** `requireRole('admin')` — never trust the UI alone.

---

## 12. End-to-end student checklist

Students should verify each item themselves:

1. [ ] Register — password hashed in MongoDB  
2. [ ] Duplicate email — 409  
3. [ ] Login — receive `token` and `user`  
4. [ ] JWT decodes on jwt.io — has `sub`, no password  
5. [ ] API without token — 401  
6. [ ] Create task — `owner` is your user id  
7. [ ] Another user cannot see your tasks  
8. [ ] Delete someone else's task — 403  
9. [ ] Admin routes — 403 for normal user  
10. [ ] React refresh — still logged in  
11. [ ] Logout — `/tasks` redirects to login  

---

## 13. Common mistakes — class discussion (15 minutes)

| Mistake | Symptom | Fix |
|---------|---------|-----|
| Forgot `Bearer ` | Always 401 | Header must be `Bearer <token>` |
| `owner` from `req.body` | Users can steal others' data | Set `owner: req.user.id` |
| Password in API response | Security fail | `.select('-password')` |
| Token not sent from React | 401 on tasks | Check `api.js` headers |
| No `e.preventDefault()` | Page reload, state lost | On form submit |
| Compare ObjectId to string wrong | Ownership check fails | Use `.toString()` |
| `useEffect` missing `[token]` | Stale task list | Add dependency |

---

## 14. Suggested lesson timeline (~3 hours with demo)

| Time | Topic | Demo files |
|------|-------|------------|
| 0:00 | Vocabulary + diagram | Board |
| 0:20 | User + Task models | `models/*.js` |
| 0:40 | Register + bcrypt | `routes/auth.js` |
| 1:00 | Login + JWT | `utils/token.js`, jwt.io |
| 1:30 | Middleware + tasks | `middleware/auth.js`, `routes/tasks.js` |
| 1:55 | AuthZ + admin | `routes/admin.js` |
| 2:10 | React recap (useState, useEffect, props) | Board |
| 2:25 | authStorage + api.js | `client/src/api.js` |
| 2:45 | App.jsx + pages | `App.jsx`, `LoginPage`, `TasksPage` |
| 3:10 | Live E2E + Q&A | Full app |

---

## 15. Optional stretch topics

- httpOnly cookies instead of localStorage  
- Refresh tokens  
- Rate limiting login attempts  
- Email verification (not in scope)  

---

## 16. Homework pointer

After this lesson + 2-hour lab, assign [03-week-project-brief.md](./03-week-project-brief.md). Students may fork `demo/` or add auth to their own CRUD project.
