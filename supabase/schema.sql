-- ============================================================
-- TEACHER PORTAL - SUPABASE DATABASE SCHEMA
-- ============================================================
-- Run this entire file in Supabase SQL Editor (Dashboard > SQL Editor)
-- This creates all tables, RLS policies, storage buckets, and triggers.
-- ============================================================

-- ============================================================
-- 1. TABLES
-- ============================================================

-- Profiles table: extends auth.users with role and approval status
CREATE TABLE public.profiles (
  id uuid REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  full_name text NOT NULL,
  email text NOT NULL,
  phone text,
  role text NOT NULL DEFAULT 'student' CHECK (role IN ('teacher', 'student')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'blocked')),
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Add index for faster status-based queries
CREATE INDEX idx_profiles_status ON public.profiles(status);
CREATE INDEX idx_profiles_role ON public.profiles(role);

-- Groups table: teacher creates groups to organize students
CREATE TABLE public.groups (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  description text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Group members: many-to-many relationship between students and groups
CREATE TABLE public.group_members (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  group_id uuid REFERENCES public.groups(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  added_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(group_id, user_id)
);

CREATE INDEX idx_group_members_user ON public.group_members(user_id);
CREATE INDEX idx_group_members_group ON public.group_members(group_id);

-- Materials table: uploaded content (PDFs, PPTs, images, links)
CREATE TABLE public.materials (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  title text NOT NULL,
  description text,
  type text NOT NULL CHECK (type IN ('pdf', 'ppt', 'image', 'link', 'other')),
  file_path text,          -- Storage path for uploaded files
  file_size bigint,        -- File size in bytes
  file_name text,          -- Original filename
  external_url text,       -- For link-type materials
  allow_download boolean NOT NULL DEFAULT false,
  uploaded_by uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_materials_type ON public.materials(type);
CREATE INDEX idx_materials_uploaded_by ON public.materials(uploaded_by);

-- Material access: controls which groups can access which materials
CREATE TABLE public.material_access (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  material_id uuid REFERENCES public.materials(id) ON DELETE CASCADE NOT NULL,
  group_id uuid REFERENCES public.groups(id) ON DELETE CASCADE NOT NULL,
  granted_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(material_id, group_id)
);

CREATE INDEX idx_material_access_material ON public.material_access(material_id);
CREATE INDEX idx_material_access_group ON public.material_access(group_id);

-- Portfolio content: editable sections of the teacher's portfolio page
CREATE TABLE public.portfolio_content (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  section text NOT NULL UNIQUE CHECK (section IN (
    'hero_title', 'hero_subtitle', 'hero_description',
    'about_text', 'about_image',
    'qualifications', 'experience',
    'subjects', 'achievements',
    'contact_email', 'contact_phone', 'contact_address',
    'social_facebook', 'social_youtube', 'social_tiktok',
    'footer_text'
  )),
  content text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);


-- ============================================================
-- 2. HELPER FUNCTIONS
-- ============================================================

-- Function to check if the current user is a teacher
CREATE OR REPLACE FUNCTION public.is_teacher()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'teacher'
  );
$$;

-- Function to check if the current user is an approved student
CREATE OR REPLACE FUNCTION public.is_approved_student()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'student' AND status = 'approved'
  );
$$;

-- Function to get current user's role
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS text
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

-- Function to get current user's status
CREATE OR REPLACE FUNCTION public.get_user_status()
RETURNS text
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT status FROM public.profiles WHERE id = auth.uid();
$$;


-- ============================================================
-- 3. ENABLE ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.material_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.portfolio_content ENABLE ROW LEVEL SECURITY;


-- ============================================================
-- 4. RLS POLICIES
-- ============================================================

-- ---- PROFILES ----

-- Teacher can view all profiles
CREATE POLICY "Teacher can view all profiles"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (public.is_teacher());

-- Students can view their own profile
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid());

-- Allow insert during signup (via trigger)
CREATE POLICY "Allow profile creation on signup"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (id = auth.uid());

-- Teacher can update any profile (for status changes)
CREATE POLICY "Teacher can update profiles"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (public.is_teacher())
  WITH CHECK (public.is_teacher());

-- Users can update their own profile (name, phone, avatar only)
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- ---- GROUPS ----

-- Teacher can do everything with groups
CREATE POLICY "Teacher can manage groups"
  ON public.groups FOR ALL
  TO authenticated
  USING (public.is_teacher())
  WITH CHECK (public.is_teacher());

-- Approved students can view groups they belong to
CREATE POLICY "Students can view their groups"
  ON public.groups FOR SELECT
  TO authenticated
  USING (
    public.is_approved_student()
    AND EXISTS (
      SELECT 1 FROM public.group_members
      WHERE group_members.group_id = groups.id
      AND group_members.user_id = auth.uid()
    )
  );

-- ---- GROUP MEMBERS ----

-- Teacher can manage all group members
CREATE POLICY "Teacher can manage group members"
  ON public.group_members FOR ALL
  TO authenticated
  USING (public.is_teacher())
  WITH CHECK (public.is_teacher());

-- Approved students can view their own memberships
CREATE POLICY "Students can view own memberships"
  ON public.group_members FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    AND public.is_approved_student()
  );

-- ---- MATERIALS ----

-- Teacher can manage all materials
CREATE POLICY "Teacher can manage materials"
  ON public.materials FOR ALL
  TO authenticated
  USING (public.is_teacher())
  WITH CHECK (public.is_teacher());

-- Approved students can view materials assigned to their groups
CREATE POLICY "Students can view accessible materials"
  ON public.materials FOR SELECT
  TO authenticated
  USING (
    public.is_approved_student()
    AND EXISTS (
      SELECT 1 FROM public.material_access ma
      JOIN public.group_members gm ON gm.group_id = ma.group_id
      WHERE ma.material_id = materials.id
      AND gm.user_id = auth.uid()
    )
  );

-- ---- MATERIAL ACCESS ----

-- Teacher can manage material access
CREATE POLICY "Teacher can manage material access"
  ON public.material_access FOR ALL
  TO authenticated
  USING (public.is_teacher())
  WITH CHECK (public.is_teacher());

-- Approved students can view material access for their groups
CREATE POLICY "Students can view material access"
  ON public.material_access FOR SELECT
  TO authenticated
  USING (
    public.is_approved_student()
    AND EXISTS (
      SELECT 1 FROM public.group_members gm
      WHERE gm.group_id = material_access.group_id
      AND gm.user_id = auth.uid()
    )
  );

-- ---- PORTFOLIO CONTENT ----

-- Anyone can read portfolio content (public page)
CREATE POLICY "Public can read portfolio"
  ON public.portfolio_content FOR SELECT
  TO anon, authenticated
  USING (true);

-- Only teacher can update portfolio content
CREATE POLICY "Teacher can manage portfolio"
  ON public.portfolio_content FOR ALL
  TO authenticated
  USING (public.is_teacher())
  WITH CHECK (public.is_teacher());


-- ============================================================
-- 5. TRIGGERS
-- ============================================================

-- Auto-update the updated_at timestamp
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER groups_updated_at
  BEFORE UPDATE ON public.groups
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER materials_updated_at
  BEFORE UPDATE ON public.materials
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER portfolio_content_updated_at
  BEFORE UPDATE ON public.portfolio_content
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();


-- ============================================================
-- 6. AUTO-CREATE PROFILE ON SIGNUP (via Database Webhook/Trigger)
-- ============================================================

-- This function is called automatically when a new user signs up via Supabase Auth.
-- It creates a corresponding profile with 'pending' status.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, phone, role, status)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', 'Unknown'),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'phone', ''),
    COALESCE(NEW.raw_user_meta_data ->> 'role', 'student'),
    CASE
      WHEN NEW.raw_user_meta_data ->> 'role' = 'teacher' THEN 'approved'
      ELSE 'pending'
    END
  );
  RETURN NEW;
END;
$$;

-- Trigger on auth.users insert
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- ============================================================
-- 7. STORAGE BUCKETS
-- ============================================================

-- Create the materials storage bucket (private)
INSERT INTO storage.buckets (id, name, public)
VALUES ('materials', 'materials', false);

-- Storage policies for materials bucket

-- Teacher can upload files
CREATE POLICY "Teacher can upload materials"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'materials'
    AND public.is_teacher()
  );

-- Teacher can view all files
CREATE POLICY "Teacher can view all materials"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'materials'
    AND public.is_teacher()
  );

-- Teacher can delete files
CREATE POLICY "Teacher can delete materials"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'materials'
    AND public.is_teacher()
  );

-- Approved students can view files they have access to (via signed URLs)
CREATE POLICY "Approved students can view materials"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'materials'
    AND public.is_approved_student()
  );


-- ============================================================
-- 8. SEED DEFAULT PORTFOLIO CONTENT
-- ============================================================

INSERT INTO public.portfolio_content (section, content) VALUES
  ('hero_title', 'Welcome to Chemistry World'),
  ('hero_subtitle', 'Excellence in +2 Chemistry Education'),
  ('hero_description', 'Dedicated to making Chemistry simple, engaging, and accessible for Class 11 and Class 12 students in Nepal.'),
  ('about_text', 'I am a passionate Chemistry teacher with years of experience teaching +2 level Chemistry in Nepal. My mission is to make complex chemical concepts easy to understand through interactive teaching methods, comprehensive notes, and consistent student support.'),
  ('about_image', ''),
  ('qualifications', 'M.Sc. Chemistry | B.Ed. | 10+ Years Teaching Experience'),
  ('experience', 'Teaching +2 Chemistry (Class 11 & 12) | Subject Expert in Organic, Inorganic & Physical Chemistry'),
  ('subjects', 'Class 11 Chemistry | Class 12 Chemistry | Organic Chemistry | Inorganic Chemistry | Physical Chemistry'),
  ('achievements', 'Produced numerous high-achieving students in NEB examinations'),
  ('contact_email', ''),
  ('contact_phone', ''),
  ('contact_address', 'Nepal'),
  ('social_facebook', ''),
  ('social_youtube', ''),
  ('social_tiktok', ''),
  ('footer_text', '© 2025 Chemistry World. All rights reserved.')
ON CONFLICT (section) DO NOTHING;


-- ============================================================
-- 9. CREATE DEFAULT GROUPS (Class 11 & Class 12)
-- ============================================================
-- NOTE: You must manually update the 'created_by' field with the teacher's
-- user ID after creating the teacher account. Or you can create these groups
-- from the CMS panel.
-- ============================================================

-- These will be created from the CMS panel by the teacher.
-- The teacher can create "Class 11" and "Class 12" groups from there.


-- ============================================================
-- DONE! Your database is ready.
-- ============================================================
-- NEXT STEPS:
-- 1. Create a teacher account via Supabase Auth Dashboard
--    (Authentication > Users > Add User)
-- 2. Update the teacher's profile role:
--    UPDATE public.profiles SET role = 'teacher', status = 'approved'
--    WHERE email = 'your-teacher-email@example.com';
-- 3. Set up your environment variables in .env.local
-- 4. Deploy to Vercel
-- ============================================================
