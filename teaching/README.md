# Auth & Authorization — Teaching Pack

Complete materials for teaching MongoDB + Node + React authentication to **beginners** (no React Context required).

## Files

| File | Purpose | Time |
|------|---------|------|
| [00-instructor-demo-guide.md](./00-instructor-demo-guide.md) | Minute-by-minute live demo using `demo/` | With lesson |
| [01-lesson-auth-step-by-step.md](./01-lesson-auth-step-by-step.md) | In-depth lesson + React basics recap | ~3 h |
| [02-peer-exercises-2-hours.md](./02-peer-exercises-2-hours.md) | Pair lab with checkpoints & answer key | 2 h |
| [03-week-project-brief.md](./03-week-project-brief.md) | Week homework, rubric, FAQ | 7 days |

## Runnable demo

```bash
# Terminal 1
cd demo/server
cp .env.example .env
npm install
npm run seed
npm run dev

# Terminal 2
cd demo/client
npm install
npm run dev
```

- API: http://localhost:5000  
- App: http://localhost:5173  
- Admin: `admin@demo.com` / `admin123`  

Details: [../demo/README.md](../demo/README.md)

## Teaching order

1. **Lesson** — follow `01-...` while screen-sharing `demo/`  
2. **Lab** — students use `02-...` with the same demo or their project  
3. **Project** — assign `03-...` due in one week  

## React approach (important)

The demo intentionally avoids **React Context**. Login state lives in `App.jsx` and flows via **props**. This matches students who only know `useState`, `useEffect`, and forms.

Context can be mentioned as a future improvement.
