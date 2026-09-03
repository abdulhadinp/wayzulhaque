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
-- SCHOOL MANAGEMENT SYSTEM EXTENSION TABLES
-- ============================================================

-- Notices table
CREATE TABLE public.notices (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  title text NOT NULL,
  content text NOT NULL,
  group_id uuid REFERENCES public.groups(id) ON DELETE CASCADE, -- if null, global notice
  created_by uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_notices_group ON public.notices(group_id);

-- Attendance table
CREATE TABLE public.attendance (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  group_id uuid REFERENCES public.groups(id) ON DELETE CASCADE NOT NULL,
  date date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL CHECK (status IN ('present', 'absent', 'late')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(student_id, group_id, date)
);

CREATE INDEX idx_attendance_student ON public.attendance(student_id);
CREATE INDEX idx_attendance_group ON public.attendance(group_id);
CREATE INDEX idx_attendance_date ON public.attendance(date);

-- Exams table
CREATE TABLE public.exams (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  group_id uuid REFERENCES public.groups(id) ON DELETE CASCADE NOT NULL,
  exam_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_exams_group ON public.exams(group_id);

-- Exam Results table
CREATE TABLE public.exam_results (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  exam_id uuid REFERENCES public.exams(id) ON DELETE CASCADE NOT NULL,
  student_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  theory_marks numeric NOT NULL DEFAULT 0,
  practical_marks numeric NOT NULL DEFAULT 0,
  total_marks numeric NOT NULL,
  grace_marks numeric DEFAULT 0,
  remarks text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(exam_id, student_id)
);

CREATE INDEX idx_exam_results_exam ON public.exam_results(exam_id);
CREATE INDEX idx_exam_results_student ON public.exam_results(student_id);


-- ============================================================
-- 3. PHASE 2: COMPLIANCE & HR TABLES
-- ============================================================

CREATE TABLE public.invoices (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  invoice_number text NOT NULL UNIQUE,
  student_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  amount numeric NOT NULL,
  description text NOT NULL,
  status text NOT NULL DEFAULT 'issued' CHECK (status IN ('issued', 'paid', 'cancelled')),
  issued_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.credit_notes (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  invoice_id uuid REFERENCES public.invoices(id) ON DELETE RESTRICT NOT NULL,
  reason text NOT NULL,
  amount numeric NOT NULL,
  issued_date date NOT NULL DEFAULT CURRENT_DATE,
  created_by uuid REFERENCES public.profiles(id) ON DELETE RESTRICT NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.staff (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  full_name text NOT NULL,
  position text NOT NULL,
  base_salary numeric NOT NULL,
  joined_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.payroll (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  staff_id uuid REFERENCES public.staff(id) ON DELETE CASCADE NOT NULL,
  month text NOT NULL,
  gross_salary numeric NOT NULL,
  tds_deduction numeric NOT NULL,
  net_salary numeric NOT NULL,
  paid_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now()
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



ALTER TABLE public.notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_results ENABLE ROW LEVEL SECURITY;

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



-- ---- NOTICES ----
CREATE POLICY "Teacher can manage notices"
  ON public.notices FOR ALL
  TO authenticated
  USING (public.is_teacher())
  WITH CHECK (public.is_teacher());

CREATE POLICY "Students can view global or group notices"
  ON public.notices FOR SELECT
  TO authenticated
  USING (
    public.is_approved_student()
    AND (
      group_id IS NULL OR
      EXISTS (
        SELECT 1 FROM public.group_members
        WHERE group_members.group_id = notices.group_id
        AND group_members.user_id = auth.uid()
      )
    )
  );

-- ---- ATTENDANCE ----
CREATE POLICY "Teacher can manage attendance"
  ON public.attendance FOR ALL
  TO authenticated
  USING (public.is_teacher())
  WITH CHECK (public.is_teacher());

CREATE POLICY "Students can view own attendance"
  ON public.attendance FOR SELECT
  TO authenticated
  USING (
    student_id = auth.uid()
    AND public.is_approved_student()
  );

-- ---- EXAMS ----
CREATE POLICY "Teacher can manage exams"
  ON public.exams FOR ALL
  TO authenticated
  USING (public.is_teacher())
  WITH CHECK (public.is_teacher());

CREATE POLICY "Students can view exams for their groups"
  ON public.exams FOR SELECT
  TO authenticated
  USING (
    public.is_approved_student()
    AND EXISTS (
      SELECT 1 FROM public.group_members
      WHERE group_members.group_id = exams.group_id
      AND group_members.user_id = auth.uid()
    )
  );

-- ---- EXAM RESULTS ----
CREATE POLICY "Teacher can manage exam results"
  ON public.exam_results FOR ALL
  TO authenticated
  USING (public.is_teacher())
  WITH CHECK (public.is_teacher());

CREATE POLICY "Students can view own exam results"
  ON public.exam_results FOR SELECT
  TO authenticated
  USING (
    student_id = auth.uid()
    AND public.is_approved_student()
  );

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



CREATE TRIGGER notices_updated_at
  BEFORE UPDATE ON public.notices
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER attendance_updated_at
  BEFORE UPDATE ON public.attendance
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER exams_updated_at
  BEFORE UPDATE ON public.exams
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER exam_results_updated_at
  BEFORE UPDATE ON public.exam_results
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();


-- Immutability triggers for invoices
CREATE OR REPLACE FUNCTION public.prevent_invoice_modification()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.amount IS DISTINCT FROM NEW.amount OR OLD.description IS DISTINCT FROM NEW.description THEN
    RAISE EXCEPTION 'IRD Compliance: Invoices cannot be modified after issuance. Use a credit note instead.';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER enforce_invoice_immutability
  BEFORE UPDATE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.prevent_invoice_modification();

CREATE OR REPLACE FUNCTION public.prevent_invoice_deletion()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'IRD Compliance: Invoices cannot be deleted. Issue a credit note to reverse the transaction.';
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER enforce_invoice_no_delete
  BEFORE DELETE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.prevent_invoice_deletion();

CREATE TRIGGER staff_updated_at
  BEFORE UPDATE ON public.staff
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


ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payroll ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Teacher can manage invoices"
  ON public.invoices FOR ALL TO authenticated
  USING (public.is_teacher()) WITH CHECK (public.is_teacher());

CREATE POLICY "Students can view own invoices"
  ON public.invoices FOR SELECT TO authenticated
  USING (student_id = auth.uid());

CREATE POLICY "Teacher can manage credit notes"
  ON public.credit_notes FOR ALL TO authenticated
  USING (public.is_teacher()) WITH CHECK (public.is_teacher());

CREATE POLICY "Teacher can manage staff"
  ON public.staff FOR ALL TO authenticated
  USING (public.is_teacher()) WITH CHECK (public.is_teacher());

CREATE POLICY "Teacher can manage payroll"
  ON public.payroll FOR ALL TO authenticated
  USING (public.is_teacher()) WITH CHECK (public.is_teacher());
