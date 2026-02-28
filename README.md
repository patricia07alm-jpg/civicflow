# 🏛️ CivicFlow — AI-Driven Grievance Resolution System

A full-stack civic complaint management platform built with **React + Vite**, **Gemini AI**, and **Supabase**.

## ✨ Features

- **Citizen Flow** — Register → File Complaint → AI Categorization → Track Status
- **Gemini AI** — Automatically categorizes complaints by department, priority (Urgent/High/Normal/Low), and estimated SLA
- **Authority Dashboard** — Dept-specific views with complaint queue, status management, officer assignment
- **Department Pages** — Water Supply, Electricity, Roads & Infrastructure, Public Services
- **GPS Location** — Auto-captures citizen location for faster field response
- **Photo Evidence** — Upload or capture images with complaint
- **Supabase Backend** — Auth, database, and file storage

---

## 🚀 Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.example .env.local
```

Edit `.env.local`:
```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_GEMINI_API_KEY=your_gemini_api_key
```

### 3. Run development server
```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

---

## 🗂️ Project Structure

```
src/
├── pages/
│   ├── Home/             # Landing page
│   ├── Auth/             # Register & Login
│   ├── Complaint/        # ComplaintForm + AIAutoCategorisation
│   ├── Dashboard/        # CitizenDashboard + AuthorityDashboard
│   └── Department/       # Water, Electricity, Roads, Public Services
├── context/
│   └── AuthContext.jsx   # Auth state management
├── lib/
│   ├── supabaseClient.js # Supabase client
│   └── gemini.js         # Gemini AI helper + keyword fallback
├── routes/
│   └── ProtectedRoute.jsx
└── styles/               # CSS files per feature
```

---

## 🔑 Getting API Keys

### Gemini AI
1. Go to [Google AI Studio](https://aistudio.google.com/)
2. Create a new API key
3. Add to `.env.local` as `VITE_GEMINI_API_KEY`

### Supabase
1. Go to [supabase.com](https://supabase.com) and create a project
2. Go to Settings → API
3. Copy the Project URL and `anon` key
4. Add to `.env.local`

---

## 🗄️ Supabase Database Schema

Run these SQL queries in your Supabase SQL editor:

```sql
-- Departments
create table departments (
  id uuid default gen_random_uuid() primary key,
  name text not null
);

insert into departments (name) values
  ('Water Supply'), ('Electricity'), ('Road & Infrastructure'),
  ('Public Services'), ('Sanitation'), ('Public Safety');

-- Profiles
create table profiles (
  id uuid references auth.users primary key,
  full_name text,
  email text,
  role text default 'Citizen',
  address text,
  department_id uuid references departments(id),
  contact_number text,
  created_at timestamptz default now()
);

-- Categories
create table categories (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  department_id uuid references departments(id)
);

-- Complaints
create table complaints (
  id uuid default gen_random_uuid() primary key,
  complaint_uuid text generated always as ('CF-' || substring(id::text, 1, 8)) stored,
  user_id uuid,
  citizen_name text,
  email text,
  contact_number text,
  address text,
  gps_lat float,
  gps_lng float,
  description text,
  category_id uuid references categories(id),
  department_id uuid references departments(id),
  priority text default 'Normal',
  status text default 'Submitted',
  images text[],
  supporting_documents text[],
  assigned_officer text,
  expected_resolution_date date,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Complaint history
create table complaint_history (
  id uuid default gen_random_uuid() primary key,
  complaint_id uuid references complaints(id),
  actor_id uuid,
  from_status text,
  to_status text,
  note text,
  images text[],
  created_at timestamptz default now()
);

-- Storage buckets
-- Create these in Supabase Storage:
-- complaint-images (public)
-- supporting-documents (public)
-- resolution-images (public)
```

---

## 🧪 Demo Mode

Without Supabase/Gemini configured, the app runs in **demo mode**:
- Registration/login uses `localStorage`
- Complaint categorization uses keyword-based fallback
- No data is saved to a database

Use the **"Demo as Citizen"** or **"Demo as Authority"** buttons on the login page.

---

## 📦 Build for Production

```bash
npm run build
```

Output is in the `dist/` folder — deploy to Vercel, Netlify, or any static host.
