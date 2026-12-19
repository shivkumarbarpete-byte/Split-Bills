# Split Bills

**Assessment ID:** `INT-03` (jStack Full Stack Intern Assignment)

A full-stack expense-splitting web app built with **Node.js + Express (CommonJS)**, **MongoDB (local) + Mongoose**, **JWT auth**, and **React (Vite, JavaScript)**. All money calculations happen in **integer paise** on the backend and are formatted cleanly as **rupees (₹900.00)** in the UI.

---

## Why MongoDB (Local)?

- **Natural fit for expenses:** Each expense embeds its `shares` array (`[{ userId, amount }]`), so reading a group's expense history needs zero complex joins.
- **Fast local setup:** Runs directly on `mongodb://127.0.0.1:27017/splitbills` with no external cloud account or network dependency during evaluation.
- **Simple schema evolution:** Adding optional bonus features like `Settlement` records and notes is quick and clean with Mongoose models.

---

## Libraries Used (and Why)

### Backend
- `express` — lightweight REST API framework.
- `mongoose` — MongoDB object modeling and schema validation.
- `cors` — allows the Vite dev server to call the backend API.
- `dotenv` — loads `PORT`, `MONGO_URI`, and `JWT_SECRET` from `backend/.env`.
- `bcryptjs` — hashes demo user passwords before storing in MongoDB.
- `jsonwebtoken` — signs and verifies JWT Bearer tokens.
- `node:test` + `node:assert` (built-in) — runs unit tests with zero extra dev dependencies.

### Frontend
- `react` & `react-dom` — component-based UI.
- `react-router-dom` — client-side routing (`/login`, `/groups`, `/groups/:id`) and protected routes.
- `lucide-react` — crisp lightweight line icons for navigation, toast statuses, and expense category circles.
- **Plain CSS (`src/styles.css`)** — no heavy UI library (no MUI/Bootstrap/Tailwind). Modern fintech design system (dark-mode default) using CSS custom properties for dark & light themes, Google Fonts (**Bricolage Grotesque**, **Instrument Sans**, **DM Mono**), and responsive mobile-first layouts.

---

## Prerequisites

- **Node.js** (v18+ recommended)
- **MongoDB** running locally on `127.0.0.1:27017`
- **Windows PowerShell** (note: use `;` instead of `&&` to chain commands in PowerShell 5.1)

---

## Setup & Run (Windows PowerShell)

### 1. Backend

```powershell
Set-Location C:\Users\91789\split-bills\backend; npm install
```

Create `backend/.env` by copying `backend/.env.example`:

```powershell
Copy-Item .env.example .env
```

Update `JWT_SECRET` in `backend/.env` with a strong local secret. Example values:

```env
PORT=5001
MONGO_URI=mongodb://127.0.0.1:27017/splitbills
JWT_SECRET=replace_with_a_long_random_secret
```

Seed the demo users (safe to run multiple times — uses upsert by email):

```powershell
npm run seed
```

Start the backend server:

```powershell
npm run dev
```

You should see:

```text
MongoDB connected
Server running on port 5001
```

### 2. Frontend

Open a second PowerShell window:

```powershell
Set-Location C:\Users\91789\split-bills\frontend; npm install; npm run dev
```

Optional: copy `frontend/.env.example` to `frontend/.env` if your backend runs on a different URL. By default the frontend connects to `http://127.0.0.1:5001`.

Open the URL printed by Vite (usually `http://localhost:5173`).

### 3. Production Build (Frontend)

```powershell
Set-Location C:\Users\91789\split-bills\frontend; npm run build
```

---

## Demo Users

All 8 seeded accounts share the password **`password123`**:

| Name   | Email                | Password      |
| ------ | -------------------- | ------------- |
| Amit   | `amit@example.com`   | `password123` |
| Riya   | `riya@example.com`   | `password123` |
| Rahul  | `rahul@example.com`  | `password123` |
| Neha   | `neha@example.com`   | `password123` |
| Karan  | `karan@example.com`  | `password123` |
| Pooja  | `pooja@example.com`  | `password123` |
| Sneha  | `sneha@example.com`  | `password123` |
| Vikram | `vikram@example.com` | `password123` |

---

## Running Unit Tests

```powershell
Set-Location C:\Users\91789\split-bills\backend; npm test
```

Tests cover:
- `src/utils/split.test.js` — equal split, remainder distribution (`10000 / 3 = [3334, 3333, 3333]`), sum invariant, invalid inputs.
- `src/utils/balances.test.js` — single & multiple expenses, sum-to-zero invariant, settlements updating balances.
- `src/utils/settlements.test.js` — greedy "who pays whom" algorithm (all settled, single creditor, remainder split, 4-person settlement).

---

## API Endpoints

All routes except `GET /health` and `POST /auth/login` require header:
`Authorization: Bearer <token>`

| Method | Path                       | Auth | Description |
| ------ | -------------------------- | ---- | ----------- |
| `GET`  | `/health`                  | No   | Simple health check (`{ status: "ok" }`). |
| `POST` | `/auth/login`              | No   | Body: `{ email, password }`. Returns `{ token, user }`. |
| `GET`  | `/auth/me`                 | Yes  | Returns the currently logged-in user. |
| `GET`  | `/auth/users`              | Yes  | Lists all users (used to pick members when creating a group). |
| `POST` | `/groups`                  | Yes  | Body: `{ name, memberIds }`. Creator is auto-added; minimum 2 unique valid users required. |
| `GET`  | `/groups`                  | Yes  | Lists only groups where the logged-in user is a member, with `expenseCount`, `totalSpent`, and `myBalance`. |
| `GET`  | `/groups/:id`              | Yes  | Returns `{ group, expenses, settlements, balances, suggestions, totalSpent }` (expenses newest first). Non-members get `403`. |
| `POST` | `/groups/:id/expenses`     | Yes  | Body: `{ description, amount, paidBy }`. `amount` must be an integer in paise (`100` to `10000000`), `paidBy` must be a group member. Splits equally with remainder paise given to first members. |
| `POST` | `/groups/:id/settlements`  | Yes  | Bonus: Body: `{ from, to, amount, note? }`. Records a settle-up payment between two distinct group members (`amount` integer `1..10000000` paise). |

Error responses use consistent JSON: `{ "message": "..." }` with proper HTTP status codes (`400`, `401`, `403`, `404`, `500`).

---

## Design Decisions

- **Modern fintech aesthetic (Linear + Revolut inspired):** Deep navy dark mode default (`#0B1220`) with a subtle single-corner primary radial glow, clean light mode (`#EEF1F6`), `16px` cards with `1px` low-opacity ink borders and soft layered shadows, `12px` controls, and `999px` strictly for circular avatars and status badges.
- **Disciplined gradients & glass:** Gradients are used only on primary buttons (`#2B4CFF → #5B7CFF` with inner top highlight and soft glow), the Group **Your balance** hero card, and deterministic circular user avatars. Frosted glass (`backdrop-filter: blur(12px)`) is reserved strictly for the sidebar/mobile bottom bar and modal backdrops.
- **High-contrast semantic palette:** Lime (`#C6F432` at 12% tint in dark mode, high-contrast olive text in light mode) for *gets back*, and Coral Red (`#FF5A4E` at 12% tint) for *owes*.
- **Typography:** `Bricolage Grotesque` (700/800) for headings, `Instrument Sans` for readable UI text, and `DM Mono` (`tabular-nums`) for aligned `₹` figures.
- **Bento layout & components:** Split-screen login (branded balance preview card on desktop left, form on right; mobile shows form only). Group page features a **Your balance** hero card with count-up animation above a 2-column bento grid: animated diverging balance bars, Who-pays-whom arrow rows, tabbed Add expense / Settle up card, and hover-lift expense rows with `lucide-react` category icon circles.
- **Motion & accessibility:** Smooth `150–300ms` transitions, staggered fade/slide-up entry, `scale(0.98)` button press, shimmer skeleton loaders, slide-in toasts with icon + progress bar, primary glow focus rings, mobile bottom-sheet modal (`360px`+ safe), and full `prefers-reduced-motion` support.

---

## Key Assumptions

- **Integer paise everywhere:** Storing ₹100.00 as `10000` avoids JavaScript floating-point bugs (like `0.1 + 0.2 = 0.30000000000000004`).
- **Equal split only:** Every expense is split equally among all current members of the group.
- **Expense bounds:** Between `100` paise (₹1.00) and `10000000` paise (₹1,00,000.00). Settlements allow down to `1` paisa (₹0.01) so even exact remainder balances can be cleared.
- **Creator is auto-member:** Creating a group always includes the logged-in user even if omitted from `memberIds`.
- **Single currency:** INR (₹) formatted using `en-IN` locale.
- **No self-registration:** Demo users are pre-seeded via `npm run seed`.

---

## Design Questions (In Short, Simple Words)

### 1. Barabar na bant-ne wali amount kaise split hoti hai, aur shares ka sum exact kyun hona chahiye?
Hum pehle integer division se base share nikalte hain (`base = Math.floor(total / n)`) aur remainder (`rem = total % n`) ko pehle `rem` members mein `+1` paisa karke baant dete hain. Jaise `10000` paise (₹100.00) ko `3` logon mein split karne par shares `[3334, 3333, 3333]` bante hain.
**Sum exact hona kyun zaroori hai:** Agar har koi `3333` deta to sum `9999` hota aur **1 paisa gayab** ho jata — isse poore group ke balances ka sum kabhi `0` nahi aata aur ledger hamesha mismatch rehta.

### 2. Balances store karte ho ya har baar expenses se calculate? Trade-off kya hai?
Is app mein hum balances **store nahi karte** — har baar `GET /groups/:id` par expenses aur settlements se `computeBalances()` ke through fresh calculate karte hain.
**Trade-off:**
- *Calculate on the fly (yahan use kiya):* Simple aur 100% consistent — stale/out-of-sync balance hone ka chance zero hota hai. Lekin agar ek group mein lakhon expenses ho jayein to har request par sab read karna slow ho sakta hai.
- *Store in DB:* Reads bahut fast hote hain, par har expense/settlement/edit/delete par balance ko safely update (transaction ke saath) karna padta hai, warna data mismatch ho sakta hai.

---

## What Was Skipped / What I'd Improve With More Time

- **Custom / unequal splits:** Exact-amount, percentage, and "exclude a member from this bill" options.
- **Edit / delete expenses & settlements:** Currently append-only for simplicity and audit safety.
- **Pagination:** Expenses and groups lists load all records; pagination would help very large groups.
- **User signup & invite links:** Currently uses pre-seeded demo users to keep the assignment focused.
- **Integration tests:** Adding Supertest + an in-memory MongoDB (`mongodb-memory-server`) for end-to-end API route tests alongside the existing unit tests.
- **Server-side member ordering / tie-breaking:** Tracking who received extra remainder paise across bills so the same first member doesn't always pay the extra ₹0.01.
- **Export / print receipt:** A clean print/PDF stylesheet or CSV export for trips.
