# Split Bills

**Assessment ID:** INT-03 (jStack Full Stack Intern assignment)
**Database:** MongoDB (local)

A small app for splitting trip expenses between friends. Anyone in a group can pay for something, and the app shows who owes whom. Stack: Node.js + Express, MongoDB with Mongoose, JWT login, and React (Vite). All money is stored as integer paise and shown as rupees (₹900.00) in the UI.

## Live demo

- App: https://split-bills-git-main-shivkirar78-9727.vercel.app
- API: https://split-bills-xuks.onrender.com

The API runs on Render's free plan, so the first request after a while can take 30-50 seconds. The live demo uses MongoDB Atlas (free cluster). Local setup below uses a local MongoDB. Login with any demo user from the table below.

## Why MongoDB

- I am most comfortable with it, and an expense fits naturally as one document with its `shares` array inside.
- It runs locally, so you don't need a cloud account to try the project.
- `.env.example` already has the local connection string.

## Libraries I used

Backend:
- `express`: REST API
- `mongoose`: models and validation
- `jsonwebtoken`: sign and verify JWT
- `bcryptjs`: hash the seeded passwords
- `dotenv`: read `.env`
- `cors`: let the React dev server call the API
- `node:test`: built-in test runner, so no extra test library

Frontend:
- `react`, `react-router-dom`: pages and protected routes
- `lucide-react`: icons
- Plain CSS, no UI framework

## How to run

You need Node.js 18+ and MongoDB running on `127.0.0.1:27017`.

**Backend**

```powershell
cd backend
npm install
Copy-Item .env.example .env
npm run seed
npm run dev
```

`.env` looks like this (change `JWT_SECRET`):

```env
PORT=5001
MONGO_URI=mongodb://127.0.0.1:27017/splitbills
JWT_SECRET=change_this_to_something_long
```

The terminal should print `MongoDB connected` and `Server running on port 5001`. `npm run seed` can be run more than once, it updates users by email instead of creating duplicates.

**Frontend** (in a second terminal)

```powershell
cd frontend
npm install
npm run dev
```

Open the URL Vite prints (usually http://localhost:5173). The frontend talks to `http://127.0.0.1:5001` by default. If your backend runs elsewhere, copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL`.

**Tests**

```powershell
cd backend
npm test
```

## Demo users

Password for all of them is `password123`.

| Name | Email |
| ---- | ----- |
| Amit | amit@example.com |
| Riya | riya@example.com |
| Rahul | rahul@example.com |
| Neha | neha@example.com |
| Karan | karan@example.com |
| Pooja | pooja@example.com |
| Sneha | sneha@example.com |
| Vikram | vikram@example.com |

## API

Every route except `/health` and `/auth/login` needs the header `Authorization: Bearer <token>`.

| Method | Path | What it does |
| ------ | ---- | ------------ |
| GET | `/health` | health check |
| POST | `/auth/login` | `{ email, password }`, returns token and user |
| GET | `/auth/me` | current user |
| GET | `/auth/users` | all users (used to pick group members) |
| POST | `/groups` | `{ name, memberIds }`, creator is added automatically, minimum 2 members |
| GET | `/groups` | only the groups I belong to |
| GET | `/groups/:id` | expenses (newest first), balances, settlements, "who pays whom" suggestions |
| POST | `/groups/:id/expenses` | `{ description, amount, paidBy }`, amount in paise |
| POST | `/groups/:id/settlements` | bonus: `{ from, to, amount, note? }` |

Errors come back as `{ "message": "..." }` with status 400, 401, 403, 404 or 500. A user who is not in the group gets 403.

## Assumptions

- Amounts are integer paise. The allowed range for an expense is 100 to 10000000 (₹1 to ₹1,00,000).
- Expenses are always split equally between all members of the group.
- The creator is always a member, even if they are missing from `memberIds`.
- There is no registration. I seeded 8 users instead of 3 so that bigger groups can be tested.
- A settlement can be as small as 1 paisa, so even a leftover paisa can be cleared.
- Everything is in INR.

## Bonus features done

- Settle up (records a payment and updates balances)
- "Who pays whom" suggestions
- Unit tests for split, balances and settlement suggestions
- Works on mobile screens, with light and dark mode

## Answers to the questions

**1. How do you split an amount that doesn't divide equally, and why must the shares add up exactly?**

I take `base = floor(total / n)` and `remainder = total % n`. Everyone gets `base`, and the first `remainder` people get one extra paisa. So ₹100.00 (10000 paise) among 3 people becomes 3334 + 3333 + 3333.

The shares must add up to the exact total because otherwise paise go missing. If everyone paid 3333, the sum would be 9999 and balances across the group would no longer add up to zero. Over many expenses these small errors pile up and the ledger stops matching.

**2. Do you store balances or calculate them from expenses each time? What is the trade-off?**

I calculate them every time from the expenses (and settlements) when `GET /groups/:id` is called. The good part is that there is only one source of truth, so a balance can never get out of sync with the expenses. The bad part is that every request reads all expenses of the group, which would get slow for a very large group.

If I stored balances, reads would be faster, but every add, edit or delete would need to update the balances too, ideally in a transaction. For this size of app, calculating is simpler and safer.

## Design notes

I used a dark-first design with a light mode option, plain CSS variables, and the fonts Bricolage Grotesque, Instrument Sans and DM Mono (Google Fonts). Amounts use tabular numbers so they line up. Buttons are disabled while a request is running, and success and error messages are shown as toasts.

## What I skipped / would improve

- Unequal splits (by amount or percentage) and excluding a member from one bill.
- Editing or deleting expenses and settlements. Right now it is append-only.
- Pagination for groups and expenses.
- API integration tests (for example Supertest with an in-memory MongoDB). Only the calculation logic has tests now.
- The extra paise always go to the first members in the list. A fairer version would rotate who gets it.
- Registration and invite links.
