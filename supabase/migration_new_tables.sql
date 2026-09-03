-- ============================================================
-- MIGRATION: New tables for notices, attendance, exams,
-- billing, HR, and payroll
-- Run this in Supabase Dashboard > SQL Editor
-- ============================================================


-- 1. Notices
CREATE TABLE IF NOT EXISTS public.notices (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  title text NOT NULL,
  content text NOT NULL,
  group_id uuid REFERENCES public.groups(id) ON DELETE CASCADE,
  created_by uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notices_group ON public.notices(group_id);


-- 2. Attendance
CREATE TABLE IF NOT EXISTS public.attendance (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  group_id uuid REFERENCES public.groups(id) ON DELETE CASCADE NOT NULL,
  date date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL CHECK (status IN ('present', 'absent', 'late')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(student_id, group_id, date)
);

CREATE INDEX IF NOT EXISTS idx_attendance_student ON public.attendance(student_id);
CREATE INDEX IF NOT EXISTS idx_attendance_group ON public.attendance(group_id);
CREATE INDEX IF NOT EXISTS idx_attendance_date ON public.attendance(date);


-- 3. Exams
CREATE TABLE IF NOT EXISTS public.exams (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  group_id uuid REFERENCES public.groups(id) ON DELETE CASCADE NOT NULL,
  exam_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_exams_group ON public.exams(group_id);


-- 4. Exam Results
CREATE TABLE IF NOT EXISTS public.exam_results (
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

CREATE INDEX IF NOT EXISTS idx_exam_results_exam ON public.exam_results(exam_id);
CREATE INDEX IF NOT EXISTS idx_exam_results_student ON public.exam_results(student_id);


-- 5. Invoices (IRD compliant)
CREATE TABLE IF NOT EXISTS public.invoices (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  invoice_number text NOT NULL UNIQUE,
  student_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  amount numeric NOT NULL,
  description text NOT NULL,
  status text NOT NULL DEFAULT 'issued' CHECK (status IN ('issued', 'paid', 'cancelled')),
  issued_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now()
);


-- 6. Credit Notes
CREATE TABLE IF NOT EXISTS public.credit_notes (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  invoice_id uuid REFERENCES public.invoices(id) ON DELETE RESTRICT NOT NULL,
  reason text NOT NULL,
  amount numeric NOT NULL,
  issued_date date NOT NULL DEFAULT CURRENT_DATE,
  created_by uuid REFERENCES public.profiles(id) ON DELETE RESTRICT NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);


-- 7. Staff
CREATE TABLE IF NOT EXISTS public.staff (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  full_name text NOT NULL,
  position text NOT NULL,
  base_salary numeric NOT NULL,
  joined_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);


-- 8. Payroll
CREATE TABLE IF NOT EXISTS public.payroll (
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
-- ENABLE RLS ON ALL NEW TABLES
-- ============================================================

ALTER TABLE public.notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payroll ENABLE ROW LEVEL SECURITY;


-- ============================================================
-- RLS POLICIES
-- ============================================================

-- Notices
CREATE POLICY "Teacher can manage notices"
  ON public.notices FOR ALL TO authenticated
  USING (public.is_teacher()) WITH CHECK (public.is_teacher());

CREATE POLICY "Students can view global or group notices"
  ON public.notices FOR SELECT TO authenticated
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

-- Attendance
CREATE POLICY "Teacher can manage attendance"
  ON public.attendance FOR ALL TO authenticated
  USING (public.is_teacher()) WITH CHECK (public.is_teacher());

CREATE POLICY "Students can view own attendance"
  ON public.attendance FOR SELECT TO authenticated
  USING (student_id = auth.uid() AND public.is_approved_student());

-- Exams
CREATE POLICY "Teacher can manage exams"
  ON public.exams FOR ALL TO authenticated
  USING (public.is_teacher()) WITH CHECK (public.is_teacher());

CREATE POLICY "Students can view exams for their groups"
  ON public.exams FOR SELECT TO authenticated
  USING (
    public.is_approved_student()
    AND EXISTS (
      SELECT 1 FROM public.group_members
      WHERE group_members.group_id = exams.group_id
      AND group_members.user_id = auth.uid()
    )
  );

-- Exam Results
CREATE POLICY "Teacher can manage exam results"
  ON public.exam_results FOR ALL TO authenticated
  USING (public.is_teacher()) WITH CHECK (public.is_teacher());

CREATE POLICY "Students can view own exam results"
  ON public.exam_results FOR SELECT TO authenticated
  USING (student_id = auth.uid() AND public.is_approved_student());

-- Invoices
CREATE POLICY "Teacher can manage invoices"
  ON public.invoices FOR ALL TO authenticated
  USING (public.is_teacher()) WITH CHECK (public.is_teacher());

CREATE POLICY "Students can view own invoices"
  ON public.invoices FOR SELECT TO authenticated
  USING (student_id = auth.uid());

-- Credit Notes
CREATE POLICY "Teacher can manage credit notes"
  ON public.credit_notes FOR ALL TO authenticated
  USING (public.is_teacher()) WITH CHECK (public.is_teacher());

-- Staff
CREATE POLICY "Teacher can manage staff"
  ON public.staff FOR ALL TO authenticated
  USING (public.is_teacher()) WITH CHECK (public.is_teacher());

-- Payroll
CREATE POLICY "Teacher can manage payroll"
  ON public.payroll FOR ALL TO authenticated
  USING (public.is_teacher()) WITH CHECK (public.is_teacher());


-- ============================================================
-- TRIGGERS
-- ============================================================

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

CREATE TRIGGER staff_updated_at
  BEFORE UPDATE ON public.staff
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
