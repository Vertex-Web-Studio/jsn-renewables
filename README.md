# JSN Renewable Energy — Node.js + PostgreSQL + Prisma Platform

**Approved Tagline:** *A new way to power*

Full-stack, database-driven solar EPC website and Admin Panel built with **Node.js**, **Express.js**, **PostgreSQL**, **Prisma ORM**, **EJS**, **Multer**, **bcrypt**, and **Tailwind CSS**.

## Prerequisites
- **Node.js** `>= 20.0.0`
- **PostgreSQL** `>= 14`

## 1. Install Dependencies
```bash
npm install
```

## 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your PostgreSQL connection string, `SESSION_SECRET`, and initial admin credentials:
```bash
cp .env.example .env
```

## 3. Create PostgreSQL Database
Create the database in PostgreSQL (e.g. via `psql` or pgAdmin):
```sql
CREATE DATABASE jsn_renewable_db;
```

## 4. Generate Prisma Client & Run Migrations
```bash
npm run prisma:generate
npm run prisma:migrate
```

## 5. Seed Initial Admin Account, Website Content & Verified Projects
```bash
npm run seed
```
*(Reads `ADMIN_EMAIL`, `ADMIN_NAME`, and `ADMIN_PASSWORD` from `.env` — no passwords are hardcoded.)*

## 6. Start the Node.js Server
```bash
# Production
npm start

# Development (auto-reload)
npm run dev
```
- Public Website: `http://localhost:3000`
- Admin Login: `http://localhost:3000/admin/login`
- Admin Dashboard: `http://localhost:3000/admin`

## 7. Run Automated Tests
```bash
npm test
```

## 8. Deployment Notes
1. Set `NODE_ENV=production` and a 64-character `SESSION_SECRET` in your hosting environment.
2. Ensure `public/uploads/` is writable (or mounted as persistent storage).
3. Run `npm run setup && npm start`.
