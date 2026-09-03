import re

with open("supabase/schema.sql", "r") as f:
    content = f.read()

# SQL additions
tables_sql = """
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
  marks_obtained numeric NOT NULL,
  total_marks numeric NOT NULL,
  remarks text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(exam_id, student_id)
);

CREATE INDEX idx_exam_results_exam ON public.exam_results(exam_id);
CREATE INDEX idx_exam_results_student ON public.exam_results(student_id);
"""

rls_enable_sql = """
ALTER TABLE public.notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_results ENABLE ROW LEVEL SECURITY;
"""

policies_sql = """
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
"""

triggers_sql = """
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
"""

# Insert before 2. HELPER FUNCTIONS for tables
helper_idx = content.find("-- ============================================================\n-- 2. HELPER FUNCTIONS")
content = content[:helper_idx] + tables_sql + "\n" + content[helper_idx:]

# Insert after existing ENABLE ROW LEVEL SECURITY
rls_policy_idx = content.find("-- ============================================================\n-- 4. RLS POLICIES")
content = content[:rls_policy_idx] + rls_enable_sql + "\n" + content[rls_policy_idx:]

# Insert at the end of RLS POLICIES (before 5. TRIGGERS)
trigger_idx = content.find("-- ============================================================\n-- 5. TRIGGERS")
content = content[:trigger_idx] + policies_sql + "\n" + content[trigger_idx:]

# Insert at the end of TRIGGERS (before 6. AUTO-CREATE PROFILE)
auto_create_idx = content.find("-- ============================================================\n-- 6. AUTO-CREATE PROFILE ON SIGNUP")
content = content[:auto_create_idx] + triggers_sql + "\n" + content[auto_create_idx:]

with open("supabase/schema.sql", "w") as f:
    f.write(content)
