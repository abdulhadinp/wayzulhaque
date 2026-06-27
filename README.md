# Chemistry World - Teacher Portal

A complete teacher portfolio + student portal with CMS built for a Chemistry teacher in Nepal who teaches +2 (Class 11 & 12) students. Built with **Next.js** (App Router) and **Supabase** (Auth, Database, Storage).

## Features

### 🌐 Public Portfolio
- Beautiful landing page with hero, about, subjects, and contact sections
- Fully editable from the CMS panel
- Responsive design (desktop, tablet, mobile)

### 🔐 Authentication System
- Student sign up (goes to **Pending** status)
- Teacher approves or denies accounts from CMS
- Account states: **Pending** → **Approved** / **Blocked** (fully reversible)
- Blocked students see a "blocked" page
- Pending students see a "waiting for approval" page

### 📊 Teacher CMS Panel
- **Dashboard** with overview stats
- **Student Management**:
  - Pending requests (Approve / Deny)
  - Approved students (Block, Assign to groups)
  - Blocked students (Unblock / Re-approve)
- **Materials Management**:
  - Upload PDFs, PowerPoints, images
  - Add external links
  - Assign materials to groups for access control
  - Delete materials (removes from storage too)
- **Groups Management**:
  - Create groups (e.g., "Class 11", "Class 12", "Organic Chemistry")
  - Add/remove students from groups
  - Used to control material access per class
- **Portfolio Settings**:
  - Edit all portfolio sections from the CMS

### 📚 Student Dashboard
- View materials assigned to their groups
- Filter by group (Class 11 / Class 12 / etc.)
- Secure content viewer with watermark overlay
- Content protection (no right-click, no print, no copy)

### 🔒 Security
- Supabase Row Level Security (RLS) on all tables
- Cookie-based authentication via `@supabase/ssr`
- Middleware route protection
- Content protection measures (watermarks, print/copy blocking)
- Signed URLs with 1-hour expiry for file access

## Setup Instructions

### 1. Create Supabase Project
1. Go to [supabase.com](https://supabase.com) and create a new project
2. Wait for the project to be ready

### 2. Run Database Schema
1. Go to **SQL Editor** in your Supabase dashboard
2. Copy the contents of `supabase/schema.sql`
3. Paste and run the entire SQL file
4. This creates all tables, RLS policies, storage buckets, and triggers

### 3. Create Teacher Account
1. Go to **Authentication** > **Users** > **Add User**
2. Create a user with email and password (this will be the teacher)
3. Go to **SQL Editor** and run:
```sql
UPDATE public.profiles
SET role = 'teacher', status = 'approved'
WHERE email = 'your-teacher-email@example.com';
```

### 4. Configure Supabase Auth Settings
1. Go to **Authentication** > **Providers**
2. Make sure **Email** provider is enabled
3. IMPORTANT: Go to **Authentication** > **URL Configuration**
4. Set your site URL (e.g., `http://localhost:3000` for local, or your Vercel URL)
5. Optionally, go to **Authentication** > **Email Templates** and customize

### 5. Set Environment Variables
1. Copy `env.local.example` to `.env.local`
2. Get your Supabase URL and anon key from **Settings** > **API** in your dashboard
3. Fill in the values

### 6. Run Locally
```bash
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000)

### 7. Deploy to Vercel
1. Push to GitHub
2. Import the repo in [vercel.com](https://vercel.com)
3. Add environment variables in Vercel project settings
4. Deploy!
5. Update your Supabase **Site URL** to match the Vercel URL

## Tech Stack

| Technology | Purpose |
|-----------|---------|
| Next.js 16 (App Router) | Frontend framework |
| TypeScript | Type safety |
| Supabase Auth | Authentication (email/password) |
| Supabase Database | PostgreSQL with RLS |
| Supabase Storage | File storage for PDFs, PPTs, images |
| Vercel | Hosting and deployment |
| Vanilla CSS | Styling (no Tailwind) |

## Free Tier Limits (Supabase)

| Resource | Limit | Sufficient for ~100 students? |
|----------|-------|-------------------------------|
| Database | 500 MB | ✅ Yes |
| Storage | 1 GB | ✅ Yes (with efficient uploads) |
| Bandwidth | 5 GB | ✅ Yes |
| Auth Users | 50,000 MAU | ✅ Yes |
| Edge Functions | 500K invocations | ✅ Yes |

## Project Structure

```
src/
├── app/
│   ├── layout.tsx          # Root layout
│   ├── page.tsx            # Portfolio homepage
│   ├── globals.css         # Design system
│   ├── auth/
│   │   ├── login/          # Login page
│   │   ├── signup/         # Signup page
│   │   ├── callback/       # Auth callback
│   │   ├── pending/        # Pending approval page
│   │   └── blocked/        # Blocked status page
│   ├── dashboard/          # Student dashboard
│   ├── cms/                # Teacher CMS panel
│   │   ├── students/       # Student management
│   │   ├── materials/      # Materials management
│   │   ├── groups/         # Groups management
│   │   └── portfolio/      # Portfolio settings
│   └── actions/            # Server actions
├── components/             # Shared components
└── lib/supabase/           # Supabase client utilities
```
