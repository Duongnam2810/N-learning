-- ============================================================================
-- N-learning — Phase 1 Clean Schema (0001_core_lms_schema.sql)
-- Architecture: Self-paced Informatics LMS for Grades 6-9 (4 Course Pillars)
-- Clean reset: removes legacy exam-room proctoring, passwords, and fixed variants.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Private schema for RLS helpers & internal triggers (not exposed via PostgREST)
CREATE SCHEMA IF NOT EXISTS app_private;
REVOKE ALL ON SCHEMA app_private FROM PUBLIC;
GRANT USAGE ON SCHEMA app_private TO authenticated, service_role;

-- ============================================================================
-- 1. ENUMS
-- ============================================================================
CREATE TYPE public.user_role AS ENUM ('student', 'teacher', 'admin');
CREATE TYPE public.student_type AS ENUM ('school', 'external');
CREATE TYPE public.account_status AS ENUM ('active', 'pending', 'locked');

CREATE TYPE public.course_pillar AS ENUM (
  'sgk_kntt',
  'python',
  'ai_for_students',
  'office_skills'
);

CREATE TYPE public.course_level AS ENUM ('basic', 'intermediate', 'advanced');

CREATE TYPE public.lesson_block_type AS ENUM (
  'rich_text',
  'video',
  'ispring',
  'attachments',
  'callout_enrichment',
  'quick_exercise',
  'python_playground',
  'practice_assignment',
  'prompt_lab',
  'nocode_ai_lab'
);

CREATE TYPE public.lesson_completion_rule AS ENUM ('manual', 'all_exercises');

CREATE TYPE public.question_type AS ENUM (
  'single_choice',
  'multi_choice',
  'true_false_group',
  'short_answer',
  'drag_match',
  'drag_order',
  'fill_blank',
  'python_practice'
);

CREATE TYPE public.question_difficulty AS ENUM (
  'nhan_biet',
  'thong_hieu',
  'van_dung',
  'van_dung_cao'
);

CREATE TYPE public.tf_scoring_mode AS ENUM ('gdpt_stepped', 'equal_25');
CREATE TYPE public.announcement_scope AS ENUM ('public', 'school', 'grade', 'class');

-- ============================================================================
-- 2. CORE IDENTITY & SCHOOL TABLES
-- ============================================================================
CREATE TABLE public.schools (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  platform_name TEXT NOT NULL DEFAULT 'N-learning',
  logo_url TEXT,
  address TEXT,
  contact_email TEXT,
  certificate_issuer_name TEXT NOT NULL DEFAULT 'Tổ Tin học — N-learning',
  allow_external_register BOOLEAN NOT NULL DEFAULT true,
  settings_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  grade_level SMALLINT NOT NULL CHECK (grade_level BETWEEN 6 AND 9),
  join_code TEXT UNIQUE NOT NULL,
  homeroom_teacher_name TEXT,
  school_year TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (school_id, name)
);

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  role public.user_role NOT NULL DEFAULT 'student',
  student_type public.student_type,
  status public.account_status NOT NULL DEFAULT 'active',
  username TEXT NOT NULL,
  auth_email TEXT UNIQUE NOT NULL,
  student_code TEXT,
  full_name TEXT NOT NULL,
  avatar_url TEXT,
  contact_email TEXT,
  date_of_birth DATE,
  class_id UUID REFERENCES public.classes(id) ON DELETE SET NULL,
  grade_level SMALLINT CHECK (grade_level BETWEEN 6 AND 9),
  must_change_password BOOLEAN NOT NULL DEFAULT false,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (school_id, username),
  CONSTRAINT chk_profiles_student_type CHECK (
    (role = 'student' AND student_type IS NOT NULL)
    OR (role <> 'student' AND student_type IS NULL)
  )
);

CREATE UNIQUE INDEX idx_profiles_school_student_code
  ON public.profiles (school_id, student_code)
  WHERE student_code IS NOT NULL;

CREATE TABLE public.teacher_classes (
  teacher_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (teacher_id, class_id)
);

-- ============================================================================
-- 3. COURSES, MODULES, LESSONS & BLOCKS
-- ============================================================================
CREATE TABLE public.course_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  pillar public.course_pillar NOT NULL,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  short_description TEXT,
  icon_name TEXT NOT NULL DEFAULT 'BookOpen',
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (school_id, slug),
  UNIQUE (school_id, pillar)
);

CREATE TABLE public.courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.course_categories(id) ON DELETE RESTRICT,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT,
  description_html TEXT,
  cover_image_url TEXT,
  grade_level SMALLINT CHECK (grade_level BETWEEN 6 AND 9),
  level public.course_level NOT NULL DEFAULT 'basic',
  track_tag TEXT,
  estimated_hours NUMERIC(4,1) NOT NULL DEFAULT 4.0,
  cert_min_lesson_percent SMALLINT NOT NULL DEFAULT 80 CHECK (cert_min_lesson_percent BETWEEN 0 AND 100),
  cert_min_test_percent SMALLINT NOT NULL DEFAULT 80 CHECK (cert_min_test_percent BETWEEN 0 AND 100),
  xp_completion_bonus INT NOT NULL DEFAULT 150 CHECK (xp_completion_bonus >= 0),
  sort_order INT NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT false,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (school_id, slug)
);

CREATE TABLE public.course_modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  sort_order INT NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  module_id UUID NOT NULL REFERENCES public.course_modules(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT,
  estimated_minutes SMALLINT NOT NULL DEFAULT 15 CHECK (estimated_minutes > 0),
  has_enrichment BOOLEAN NOT NULL DEFAULT false,
  completion_rule public.lesson_completion_rule NOT NULL DEFAULT 'manual',
  xp_reward INT NOT NULL DEFAULT 20 CHECK (xp_reward >= 0),
  sort_order INT NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT false,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (course_id, slug)
);

-- ============================================================================
-- 4. QUESTION BANK (STAFF-ONLY DIRECT SELECT; STUDENTS VIA SECURITY DEFINER RPC)
-- ============================================================================
CREATE TABLE public.questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  pillar public.course_pillar NOT NULL DEFAULT 'sgk_kntt',
  grade_level SMALLINT CHECK (grade_level BETWEEN 6 AND 9),
  question_type public.question_type NOT NULL,
  difficulty public.question_difficulty NOT NULL DEFAULT 'thong_hieu',
  prompt_html TEXT NOT NULL,
  prompt_json JSONB,
  options_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  answer_key_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  explanation_html TEXT,
  tags TEXT[] NOT NULL DEFAULT '{}',
  is_archived BOOLEAN NOT NULL DEFAULT false,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.lesson_blocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  block_type public.lesson_block_type NOT NULL,
  title TEXT,
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  question_id UUID REFERENCES public.questions(id) ON DELETE SET NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.lesson_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  attachment_role TEXT NOT NULL DEFAULT 'reference'
    CHECK (attachment_role IN ('starter_file', 'solution_file', 'reference')),
  title TEXT NOT NULL,
  file_url TEXT NOT NULL,
  storage_key TEXT NOT NULL,
  mime_type TEXT NOT NULL DEFAULT 'application/octet-stream',
  file_size_bytes BIGINT NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.lesson_progress (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  is_completed BOOLEAN NOT NULL DEFAULT false,
  completed_at TIMESTAMPTZ,
  is_bookmarked BOOLEAN NOT NULL DEFAULT false,
  exercises_state_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  last_viewed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, lesson_id)
);

-- ============================================================================
-- 5. COURSE FINAL TESTS & ATTEMPTS
-- ============================================================================
CREATE TABLE public.course_final_tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  course_id UUID UNIQUE NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  pass_percent SMALLINT NOT NULL DEFAULT 80 CHECK (pass_percent BETWEEN 1 AND 100),
  time_limit_minutes SMALLINT CHECK (time_limit_minutes IS NULL OR time_limit_minutes > 0),
  shuffle_questions BOOLEAN NOT NULL DEFAULT true,
  shuffle_options BOOLEAN NOT NULL DEFAULT true,
  tf_scoring_mode public.tf_scoring_mode NOT NULL DEFAULT 'gdpt_stepped',
  xp_reward INT NOT NULL DEFAULT 100 CHECK (xp_reward >= 0),
  is_published BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.final_test_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id UUID NOT NULL REFERENCES public.course_final_tests(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE RESTRICT,
  points NUMERIC(5,2) NOT NULL DEFAULT 1.00 CHECK (points > 0),
  sort_order INT NOT NULL DEFAULT 0,
  UNIQUE (test_id, question_id)
);

CREATE TABLE public.test_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  test_id UUID NOT NULL REFERENCES public.course_final_tests(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  attempt_number INT NOT NULL CHECK (attempt_number > 0),
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'submitted')),
  question_snapshot_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  answers_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  submitted_at TIMESTAMPTZ,
  earned_points NUMERIC(6,2),
  max_points NUMERIC(6,2),
  score_percent NUMERIC(5,2),
  is_passed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (test_id, student_id, attempt_number)
);

CREATE TABLE public.attempt_question_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  attempt_id UUID NOT NULL REFERENCES public.test_attempts(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  earned_points NUMERIC(5,2) NOT NULL,
  max_points NUMERIC(5,2) NOT NULL,
  is_correct BOOLEAN NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (attempt_id, question_id)
);

-- ============================================================================
-- 6. ANNOUNCEMENTS, NOTIFICATIONS & AUDIT LOGS
-- ============================================================================
CREATE TABLE public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content_html TEXT NOT NULL,
  attachment_url TEXT,
  target_scope public.announcement_scope NOT NULL DEFAULT 'school',
  target_grade SMALLINT CHECK (target_grade BETWEEN 6 AND 9),
  target_class_id UUID REFERENCES public.classes(id) ON DELETE CASCADE,
  is_pinned BOOLEAN NOT NULL DEFAULT false,
  is_published BOOLEAN NOT NULL DEFAULT true,
  published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.user_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT,
  category TEXT NOT NULL DEFAULT 'general',
  link_url TEXT,
  is_read BOOLEAN NOT NULL DEFAULT false,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role public.user_role,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 7. INDEXES FOR QUERY & RLS PERFORMANCE
-- ============================================================================
CREATE INDEX idx_classes_school_grade ON public.classes (school_id, grade_level);
CREATE INDEX idx_profiles_school_role_type ON public.profiles (school_id, role, student_type);
CREATE INDEX idx_profiles_class_id ON public.profiles (class_id) WHERE class_id IS NOT NULL;
CREATE INDEX idx_teacher_classes_class ON public.teacher_classes (class_id);

CREATE INDEX idx_courses_school_cat_pub ON public.courses (school_id, category_id, is_published, sort_order);
CREATE INDEX idx_course_modules_course_order ON public.course_modules (course_id, sort_order);
CREATE INDEX idx_lessons_course_module_order ON public.lessons (course_id, module_id, sort_order);
CREATE INDEX idx_lesson_blocks_lesson_order ON public.lesson_blocks (lesson_id, sort_order);
CREATE INDEX idx_lesson_blocks_question ON public.lesson_blocks (question_id) WHERE question_id IS NOT NULL;
CREATE INDEX idx_lesson_attachments_lesson ON public.lesson_attachments (lesson_id, sort_order);
CREATE INDEX idx_lesson_progress_user_course ON public.lesson_progress (user_id, course_id);

CREATE INDEX idx_questions_school_pillar_type ON public.questions (school_id, pillar, question_type) WHERE is_archived = false;
CREATE INDEX idx_final_test_questions_test_order ON public.final_test_questions (test_id, sort_order);
CREATE INDEX idx_test_attempts_student_course ON public.test_attempts (student_id, course_id, submitted_at DESC);
CREATE INDEX idx_test_attempts_test_student ON public.test_attempts (test_id, student_id, status);
CREATE INDEX idx_attempt_q_results_student ON public.attempt_question_results (student_id, question_id);

CREATE INDEX idx_announcements_school_scope ON public.announcements (school_id, target_scope, is_published, is_pinned DESC, published_at DESC);
CREATE INDEX idx_user_notifications_user_unread ON public.user_notifications (user_id, is_read, created_at DESC);
CREATE INDEX idx_audit_logs_school_created ON public.audit_logs (school_id, created_at DESC);
