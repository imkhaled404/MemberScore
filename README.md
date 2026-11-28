# MPMS — Dynamic Member Performance Management & Scoring System

A full-stack, role-based, bilingual (English + বাংলা) **Responsive Web & Installable PWA** built with **Next.js (App Router)**, **PostgreSQL**, **Prisma ORM**, **NextAuth**, **Tailwind CSS**, and **Recharts**.

## Key Features
- **100% Dynamic Scoring Engine**: Categories (Heads), Activities (Sub-heads), Points, Caps, Bonus flags, Measurement periods (`DAILY` / `WEEKLY` / `MONTHLY`), Scoring methods (`FIXED`, `PER_UNIT`, `SUB_ITEMS` like `3+2` / `2+3`), Document upload policies (`REQUIRED` / `OPTIONAL` / `DISABLED`), and Approver roles are all stored in PostgreSQL and configurable from the Admin Panel.
- **Rule Versioning**: Updating an activity rule creates a new `ActivityRule` version so historical period scores never change.
- **Server-Side Calculation & RBAC**: Claimed points, caps, and role permissions are enforced on the server.
- **Member Portal**: Period selector, score & rating level summary, category progress bars, activity submission with proof upload, and performance history chart.
- **Approval Workflow**: Role-scoped queues for `DIRECTOR`, `MODERATOR`, `TREASURER`, `ORGANIZER`, and `ADMIN` with score adjustment, rejection reasons, notifications, and audit logs.
- **Reporting & Exports**: Organization KPIs, category & monthly charts, member ranking with area/rating/search filters, plus **Excel (.xlsx)** and **PDF** export.
- **Installable PWA**: Web app manifest (`src/app/manifest.ts`) and service worker (`public/sw.js`).

## Local Setup

1. Copy environment file and configure PostgreSQL & `NEXTAUTH_SECRET`:
   ```bash
   cp .env.example .env
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Generate Prisma Client & run database migration:
   ```bash
   npx prisma generate
   npx prisma migrate dev --name init
   ```
4. Seed default roles, users, rating bands, scoring periods, and the 5 KPI categories (100 points + bonus activities):
   ```bash
   npm run db:seed
   ```
5. Start the development server:
   ```bash
   npm run dev
   ```
6. Open `http://localhost:3000`.

## Seeded Accounts
- **Admin**: `admin@mpms.local` / `Admin@123!` (change password after first login)
- **Director**: `director@mpms.local` / `Member@123!`
- **Moderator**: `moderator@mpms.local` / `Member@123!`
- **Treasurer**: `treasurer@mpms.local` / `Member@123!`
- **Organizer**: `organizer@mpms.local` / `Member@123!`
- **Members**: `member1@mpms.local`, `member2@mpms.local` / `Member@123!`
