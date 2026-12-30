-- ============================================================================
-- N-learning — Phase 1 Helpers, RLS, Hardened Grants, RPCs & Curriculum Seed
-- File: 0002_core_rls_grants_rpc.sql
-- ============================================================================

-- ============================================================================
-- 1. APP_PRIVATE HELPERS & TRIGGERS
-- ============================================================================
CREATE OR REPLACE FUNCTION app_private.touch_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION app_private.current_user_role()
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid() AND status = 'active' LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION app_private.current_school_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT school_id FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION app_private.current_student_class_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT class_id FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION app_private.current_student_grade()
RETURNS SMALLINT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT grade_level FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION app_private.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin' AND status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION app_private.is_teacher_or_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role IN ('teacher', 'admin') AND status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION app_private.is_teacher_of_class(p_class_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.status = 'active'
      AND (
        p.role = 'admin'
        OR (
          p.role = 'teacher'
          AND EXISTS (
            SELECT 1 FROM public.teacher_classes tc
            WHERE tc.teacher_id = p.id AND tc.class_id = p_class_id
          )
        )
      )
  );
$$;

-- Guard profile sensitive columns against privilege escalation
CREATE OR REPLACE FUNCTION app_private.guard_profile_sensitive_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_class_grade SMALLINT;
  v_jwt_role TEXT := COALESCE(current_setting('request.jwt.claim.role', true), '');
BEGIN
  -- Sync grade_level & student_type when class_id is assigned
  IF NEW.role = 'student' AND NEW.class_id IS NOT NULL THEN
    SELECT grade_level INTO v_class_grade FROM public.classes WHERE id = NEW.class_id;
    IF v_class_grade IS NOT NULL THEN
      NEW.grade_level := v_class_grade;
      NEW.student_type := 'school';
    END IF;
  END IF;

  -- Allow service_role / postgres migrations / trusted SECURITY DEFINER RPCs
  IF v_jwt_role = 'authenticated'
     AND COALESCE(current_setting('app.bypass_profile_guard', true), '') <> 'true'
     AND NOT app_private.is_admin() THEN
    IF NEW.role IS DISTINCT FROM OLD.role
       OR NEW.school_id IS DISTINCT FROM OLD.school_id
       OR NEW.status IS DISTINCT FROM OLD.status
       OR NEW.student_type IS DISTINCT FROM OLD.student_type
       OR NEW.class_id IS DISTINCT FROM OLD.class_id
       OR NEW.username IS DISTINCT FROM OLD.username
       OR NEW.auth_email IS DISTINCT FROM OLD.auth_email
       OR NEW.student_code IS DISTINCT FROM OLD.student_code THEN
      RAISE EXCEPTION 'Không có quyền thay đổi trường thông tin bảo mật của tài khoản.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_guard_sensitive
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION app_private.guard_profile_sensitive_columns();

-- Updated_at triggers
CREATE TRIGGER trg_schools_updated_at BEFORE UPDATE ON public.schools FOR EACH ROW EXECUTE FUNCTION app_private.touch_updated_at();
CREATE TRIGGER trg_classes_updated_at BEFORE UPDATE ON public.classes FOR EACH ROW EXECUTE FUNCTION app_private.touch_updated_at();
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION app_private.touch_updated_at();
CREATE TRIGGER trg_courses_updated_at BEFORE UPDATE ON public.courses FOR EACH ROW EXECUTE FUNCTION app_private.touch_updated_at();
CREATE TRIGGER trg_course_modules_updated_at BEFORE UPDATE ON public.course_modules FOR EACH ROW EXECUTE FUNCTION app_private.touch_updated_at();
CREATE TRIGGER trg_lessons_updated_at BEFORE UPDATE ON public.lessons FOR EACH ROW EXECUTE FUNCTION app_private.touch_updated_at();
CREATE TRIGGER trg_lesson_blocks_updated_at BEFORE UPDATE ON public.lesson_blocks FOR EACH ROW EXECUTE FUNCTION app_private.touch_updated_at();
CREATE TRIGGER trg_questions_updated_at BEFORE UPDATE ON public.questions FOR EACH ROW EXECUTE FUNCTION app_private.touch_updated_at();
CREATE TRIGGER trg_course_final_tests_updated_at BEFORE UPDATE ON public.course_final_tests FOR EACH ROW EXECUTE FUNCTION app_private.touch_updated_at();
CREATE TRIGGER trg_announcements_updated_at BEFORE UPDATE ON public.announcements FOR EACH ROW EXECUTE FUNCTION app_private.touch_updated_at();

-- Fan-out announcement notifications to matching students
CREATE OR REPLACE FUNCTION app_private.fanout_announcement_notifications()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.is_published = true AND (TG_OP = 'INSERT' OR COALESCE(OLD.is_published, false) = false) THEN
    INSERT INTO public.user_notifications (school_id, user_id, title, body, category, link_url)
    SELECT
      NEW.school_id,
      p.id,
      NEW.title,
      LEFT(regexp_replace(NEW.content_html, '<[^>]+>', ' ', 'g'), 180),
      'announcement',
      '/notifications'
    FROM public.profiles p
    WHERE p.school_id = NEW.school_id
      AND p.role = 'student'
      AND p.status = 'active'
      AND (
        NEW.target_scope IN ('public', 'school')
        OR (NEW.target_scope = 'grade' AND p.grade_level = NEW.target_grade)
        OR (NEW.target_scope = 'class' AND p.class_id = NEW.target_class_id)
      );
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_announcements_fanout
  AFTER INSERT OR UPDATE ON public.announcements
  FOR EACH ROW
  EXECUTE FUNCTION app_private.fanout_announcement_notifications();

-- ============================================================================
-- 2. ENABLE RLS ON ALL PUBLIC TABLES
-- ============================================================================
ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_final_tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.final_test_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attempt_question_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 3. RLS POLICIES (USING (SELECT ...) FOR POSTGRES INITPLAN PERFORMANCE)
-- ============================================================================

-- schools
CREATE POLICY schools_public_select ON public.schools
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY schools_admin_update ON public.schools
  FOR UPDATE TO authenticated
  USING ((SELECT app_private.is_admin()) AND id = (SELECT app_private.current_school_id()))
  WITH CHECK ((SELECT app_private.is_admin()) AND id = (SELECT app_private.current_school_id()));

-- classes
CREATE POLICY classes_select ON public.classes
  FOR SELECT TO authenticated
  USING (
    school_id = (SELECT app_private.current_school_id())
    AND (
      (SELECT app_private.is_teacher_or_admin())
      OR id = (SELECT app_private.current_student_class_id())
    )
  );
CREATE POLICY classes_staff_write ON public.classes
  FOR ALL TO authenticated
  USING ((SELECT app_private.is_teacher_or_admin()) AND school_id = (SELECT app_private.current_school_id()))
  WITH CHECK ((SELECT app_private.is_teacher_or_admin()) AND school_id = (SELECT app_private.current_school_id()));

-- profiles
CREATE POLICY profiles_select ON public.profiles
  FOR SELECT TO authenticated
  USING (
    id = (SELECT auth.uid())
    OR (
      (SELECT app_private.is_teacher_or_admin())
      AND school_id = (SELECT app_private.current_school_id())
    )
  );
CREATE POLICY profiles_update_self ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));
CREATE POLICY profiles_admin_all ON public.profiles
  FOR ALL TO authenticated
  USING ((SELECT app_private.is_admin()) AND school_id = (SELECT app_private.current_school_id()))
  WITH CHECK ((SELECT app_private.is_admin()) AND school_id = (SELECT app_private.current_school_id()));

-- teacher_classes
CREATE POLICY teacher_classes_select ON public.teacher_classes
  FOR SELECT TO authenticated
  USING (
    teacher_id = (SELECT auth.uid())
    OR (SELECT app_private.is_admin())
  );
CREATE POLICY teacher_classes_admin_write ON public.teacher_classes
  FOR ALL TO authenticated
  USING ((SELECT app_private.is_admin()))
  WITH CHECK ((SELECT app_private.is_admin()));

-- course_categories (public read for catalog)
CREATE POLICY course_categories_public_select ON public.course_categories
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY course_categories_staff_write ON public.course_categories
  FOR ALL TO authenticated
  USING ((SELECT app_private.is_admin()) AND school_id = (SELECT app_private.current_school_id()))
  WITH CHECK ((SELECT app_private.is_admin()) AND school_id = (SELECT app_private.current_school_id()));

-- courses (published visible to anon & authenticated; drafts visible to staff)
CREATE POLICY courses_public_select ON public.courses
  FOR SELECT TO anon
  USING (is_published = true);
CREATE POLICY courses_auth_select ON public.courses
  FOR SELECT TO authenticated
  USING (
    school_id = (SELECT app_private.current_school_id())
    AND (is_published = true OR (SELECT app_private.is_teacher_or_admin()))
  );
CREATE POLICY courses_staff_write ON public.courses
  FOR ALL TO authenticated
  USING ((SELECT app_private.is_teacher_or_admin()) AND school_id = (SELECT app_private.current_school_id()))
  WITH CHECK ((SELECT app_private.is_teacher_or_admin()) AND school_id = (SELECT app_private.current_school_id()));

-- course_modules (syllabus public read for published courses)
CREATE POLICY course_modules_public_select ON public.course_modules
  FOR SELECT TO anon
  USING (
    is_published = true
    AND EXISTS (SELECT 1 FROM public.courses c WHERE c.id = course_id AND c.is_published = true)
  );
CREATE POLICY course_modules_auth_select ON public.course_modules
  FOR SELECT TO authenticated
  USING (
    school_id = (SELECT app_private.current_school_id())
    AND (is_published = true OR (SELECT app_private.is_teacher_or_admin()))
  );
CREATE POLICY course_modules_staff_write ON public.course_modules
  FOR ALL TO authenticated
  USING ((SELECT app_private.is_teacher_or_admin()) AND school_id = (SELECT app_private.current_school_id()))
  WITH CHECK ((SELECT app_private.is_teacher_or_admin()) AND school_id = (SELECT app_private.current_school_id()));

-- lessons (syllabus titles visible to anon on published courses; content lives in lesson_blocks)
CREATE POLICY lessons_public_select ON public.lessons
  FOR SELECT TO anon
  USING (
    is_published = true
    AND EXISTS (SELECT 1 FROM public.courses c WHERE c.id = course_id AND c.is_published = true)
  );
CREATE POLICY lessons_auth_select ON public.lessons
  FOR SELECT TO authenticated
  USING (
    school_id = (SELECT app_private.current_school_id())
    AND (is_published = true OR (SELECT app_private.is_teacher_or_admin()))
  );
CREATE POLICY lessons_staff_write ON public.lessons
  FOR ALL TO authenticated
  USING ((SELECT app_private.is_teacher_or_admin()) AND school_id = (SELECT app_private.current_school_id()))
  WITH CHECK ((SELECT app_private.is_teacher_or_admin()) AND school_id = (SELECT app_private.current_school_id()));

-- lesson_blocks (NO anon access: enforces login required for all lessons!)
CREATE POLICY lesson_blocks_auth_select ON public.lesson_blocks
  FOR SELECT TO authenticated
  USING (
    school_id = (SELECT app_private.current_school_id())
    AND (
      (SELECT app_private.is_teacher_or_admin())
      OR EXISTS (SELECT 1 FROM public.lessons l WHERE l.id = lesson_id AND l.is_published = true)
    )
  );
CREATE POLICY lesson_blocks_staff_write ON public.lesson_blocks
  FOR ALL TO authenticated
  USING ((SELECT app_private.is_teacher_or_admin()) AND school_id = (SELECT app_private.current_school_id()))
  WITH CHECK ((SELECT app_private.is_teacher_or_admin()) AND school_id = (SELECT app_private.current_school_id()));

-- lesson_attachments (NO anon access)
CREATE POLICY lesson_attachments_auth_select ON public.lesson_attachments
  FOR SELECT TO authenticated
  USING (
    school_id = (SELECT app_private.current_school_id())
    AND (
      (SELECT app_private.is_teacher_or_admin())
      OR EXISTS (SELECT 1 FROM public.lessons l WHERE l.id = lesson_id AND l.is_published = true)
    )
  );
CREATE POLICY lesson_attachments_staff_write ON public.lesson_attachments
  FOR ALL TO authenticated
  USING ((SELECT app_private.is_teacher_or_admin()) AND school_id = (SELECT app_private.current_school_id()))
  WITH CHECK ((SELECT app_private.is_teacher_or_admin()) AND school_id = (SELECT app_private.current_school_id()));

-- lesson_progress
CREATE POLICY lesson_progress_select ON public.lesson_progress
  FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR ((SELECT app_private.is_teacher_or_admin()) AND school_id = (SELECT app_private.current_school_id()))
  );
CREATE POLICY lesson_progress_insert_self ON public.lesson_progress
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND school_id = (SELECT app_private.current_school_id()));
CREATE POLICY lesson_progress_update_self ON public.lesson_progress
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()) AND school_id = (SELECT app_private.current_school_id()));

-- questions (STRICT STAFF ONLY — students NEVER read answer_key_json directly)
CREATE POLICY questions_staff_all ON public.questions
  FOR ALL TO authenticated
  USING ((SELECT app_private.is_teacher_or_admin()) AND school_id = (SELECT app_private.current_school_id()))
  WITH CHECK ((SELECT app_private.is_teacher_or_admin()) AND school_id = (SELECT app_private.current_school_id()));

-- course_final_tests
CREATE POLICY course_final_tests_select ON public.course_final_tests
  FOR SELECT TO authenticated
  USING (
    school_id = (SELECT app_private.current_school_id())
    AND (is_published = true OR (SELECT app_private.is_teacher_or_admin()))
  );
CREATE POLICY course_final_tests_staff_write ON public.course_final_tests
  FOR ALL TO authenticated
  USING ((SELECT app_private.is_teacher_or_admin()) AND school_id = (SELECT app_private.current_school_id()))
  WITH CHECK ((SELECT app_private.is_teacher_or_admin()) AND school_id = (SELECT app_private.current_school_id()));

-- final_test_questions
CREATE POLICY final_test_questions_select ON public.final_test_questions
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.course_final_tests t
      WHERE t.id = test_id
        AND t.school_id = (SELECT app_private.current_school_id())
        AND (t.is_published = true OR (SELECT app_private.is_teacher_or_admin()))
    )
  );
CREATE POLICY final_test_questions_staff_write ON public.final_test_questions
  FOR ALL TO authenticated
  USING (
    (SELECT app_private.is_teacher_or_admin())
    AND EXISTS (
      SELECT 1 FROM public.course_final_tests t
      WHERE t.id = test_id AND t.school_id = (SELECT app_private.current_school_id())
    )
  )
  WITH CHECK (
    (SELECT app_private.is_teacher_or_admin())
    AND EXISTS (
      SELECT 1 FROM public.course_final_tests t
      WHERE t.id = test_id AND t.school_id = (SELECT app_private.current_school_id())
    )
  );

-- test_attempts
CREATE POLICY test_attempts_select ON public.test_attempts
  FOR SELECT TO authenticated
  USING (
    student_id = (SELECT auth.uid())
    OR ((SELECT app_private.is_teacher_or_admin()) AND school_id = (SELECT app_private.current_school_id()))
  );
CREATE POLICY test_attempts_update_draft ON public.test_attempts
  FOR UPDATE TO authenticated
  USING (student_id = (SELECT auth.uid()) AND status = 'in_progress')
  WITH CHECK (student_id = (SELECT auth.uid()) AND status = 'in_progress');

-- attempt_question_results
CREATE POLICY attempt_question_results_select ON public.attempt_question_results
  FOR SELECT TO authenticated
  USING (
    student_id = (SELECT auth.uid())
    OR ((SELECT app_private.is_teacher_or_admin()) AND school_id = (SELECT app_private.current_school_id()))
  );

-- announcements
CREATE POLICY announcements_public_select ON public.announcements
  FOR SELECT TO anon
  USING (target_scope = 'public' AND is_published = true);
CREATE POLICY announcements_auth_select ON public.announcements
  FOR SELECT TO authenticated
  USING (
    school_id = (SELECT app_private.current_school_id())
    AND (
      (SELECT app_private.is_teacher_or_admin())
      OR (
        is_published = true
        AND (
          target_scope IN ('public', 'school')
          OR (target_scope = 'grade' AND target_grade = (SELECT app_private.current_student_grade()))
          OR (target_scope = 'class' AND target_class_id = (SELECT app_private.current_student_class_id()))
        )
      )
    )
  );
CREATE POLICY announcements_staff_write ON public.announcements
  FOR ALL TO authenticated
  USING ((SELECT app_private.is_teacher_or_admin()) AND school_id = (SELECT app_private.current_school_id()))
  WITH CHECK ((SELECT app_private.is_teacher_or_admin()) AND school_id = (SELECT app_private.current_school_id()));

-- user_notifications
CREATE POLICY user_notifications_select_self ON public.user_notifications
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY user_notifications_update_self ON public.user_notifications
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

-- audit_logs
CREATE POLICY audit_logs_admin_select ON public.audit_logs
  FOR SELECT TO authenticated
  USING ((SELECT app_private.is_admin()) AND school_id = (SELECT app_private.current_school_id()));

-- ============================================================================
-- 4. HARDENED DATA API GRANTS (EXPLICIT LEAST PRIVILEGE)
-- ============================================================================
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC, anon, authenticated;

GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- anon: strictly public catalog/syllabus & public announcements (NEVER lesson_blocks / questions)
GRANT SELECT ON
  public.schools,
  public.course_categories,
  public.courses,
  public.course_modules,
  public.lessons,
  public.announcements
TO anon;

-- authenticated: explicit table permissions (further guarded by RLS above)
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.schools,
  public.classes,
  public.profiles,
  public.teacher_classes,
  public.course_categories,
  public.courses,
  public.course_modules,
  public.lessons,
  public.lesson_blocks,
  public.lesson_attachments,
  public.lesson_progress,
  public.questions,
  public.course_final_tests,
  public.final_test_questions,
  public.announcements
TO authenticated;

GRANT SELECT, UPDATE ON
  public.test_attempts,
  public.user_notifications
TO authenticated;

GRANT SELECT ON
  public.attempt_question_results,
  public.audit_logs
TO authenticated;

-- ============================================================================
-- 5. SERVER-SIDE GRADING ENGINE & PUBLIC RPCs (SECURITY DEFINER)
-- ============================================================================

-- Unified grading helper for all 7 Phase-1 question types -> ratio [0.0000 .. 1.0000]
CREATE OR REPLACE FUNCTION app_private.grade_question_answer(
  p_type public.question_type,
  p_options JSONB,
  p_answer_key JSONB,
  p_student_answer JSONB,
  p_tf_mode public.tf_scoring_mode DEFAULT 'gdpt_stepped'
)
RETURNS NUMERIC
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public, pg_temp
AS $$
DECLARE
  v_total INT := 0;
  v_matched INT := 0;
  v_key TEXT;
  v_expected_val TEXT;
  v_actual_val TEXT;
  v_case_sensitive BOOLEAN := COALESCE((p_options->>'case_sensitive')::boolean, false);
  v_accepted JSONB;
  v_cand TEXT;
  v_found BOOLEAN;
  v_expected_arr TEXT[];
  v_actual_arr TEXT[];
BEGIN
  IF p_student_answer IS NULL OR jsonb_typeof(p_student_answer) = 'null' THEN
    RETURN 0;
  END IF;

  CASE p_type
    WHEN 'single_choice' THEN
      IF COALESCE(p_student_answer->>'selected_id', '') = COALESCE(p_answer_key->>'correct_id', '__NONE__') THEN
        RETURN 1;
      END IF;
      RETURN 0;

    WHEN 'multi_choice' THEN
      SELECT COALESCE(array_agg(DISTINCT val ORDER BY val), '{}')
        INTO v_expected_arr
        FROM jsonb_array_elements_text(COALESCE(p_answer_key->'correct_ids', '[]'::jsonb)) AS val;
      SELECT COALESCE(array_agg(DISTINCT val ORDER BY val), '{}')
        INTO v_actual_arr
        FROM jsonb_array_elements_text(COALESCE(p_student_answer->'selected_ids', '[]'::jsonb)) AS val;
      IF array_length(v_expected_arr, 1) IS NOT NULL AND v_expected_arr = v_actual_arr THEN
        RETURN 1;
      END IF;
      RETURN 0;

    WHEN 'true_false_group' THEN
      FOR v_key, v_expected_val IN
        SELECT key, value FROM jsonb_each_text(COALESCE(p_answer_key->'answers', '{}'::jsonb))
      LOOP
        v_total := v_total + 1;
        IF lower(COALESCE(p_student_answer->'answers'->>v_key, '')) = lower(v_expected_val) THEN
          v_matched := v_matched + 1;
        END IF;
      END LOOP;
      IF v_total = 0 THEN RETURN 0; END IF;
      IF p_tf_mode = 'gdpt_stepped' AND v_total = 4 THEN
        CASE v_matched
          WHEN 4 THEN RETURN 1.00;
          WHEN 3 THEN RETURN 0.50;
          WHEN 2 THEN RETURN 0.25;
          WHEN 1 THEN RETURN 0.10;
          ELSE RETURN 0.00;
        END CASE;
      END IF;
      RETURN ROUND(v_matched::numeric / v_total::numeric, 4);

    WHEN 'short_answer' THEN
      v_actual_val := btrim(COALESCE(p_student_answer->>'text', ''));
      IF v_actual_val = '' THEN RETURN 0; END IF;
      FOR v_cand IN
        SELECT btrim(val) FROM jsonb_array_elements_text(COALESCE(p_answer_key->'accepted_values', '[]'::jsonb)) AS val
      LOOP
        IF (v_case_sensitive AND v_actual_val = v_cand)
           OR (NOT v_case_sensitive AND lower(v_actual_val) = lower(v_cand)) THEN
          RETURN 1;
        END IF;
      END LOOP;
      RETURN 0;

    WHEN 'drag_match' THEN
      FOR v_key, v_expected_val IN
        SELECT key, value FROM jsonb_each_text(COALESCE(p_answer_key->'pairs', '{}'::jsonb))
      LOOP
        v_total := v_total + 1;
        IF COALESCE(p_student_answer->'pairs'->>v_key, '') = v_expected_val THEN
          v_matched := v_matched + 1;
        END IF;
      END LOOP;
      IF v_total = 0 THEN RETURN 0; END IF;
      RETURN ROUND(v_matched::numeric / v_total::numeric, 4);

    WHEN 'drag_order' THEN
      IF COALESCE(p_student_answer->'ordered_ids', '[]'::jsonb) = COALESCE(p_answer_key->'ordered_ids', '[]'::jsonb)
         AND jsonb_array_length(COALESCE(p_answer_key->'ordered_ids', '[]'::jsonb)) > 0 THEN
        RETURN 1;
      END IF;
      RETURN 0;

    WHEN 'fill_blank' THEN
      FOR v_key, v_accepted IN
        SELECT key, value FROM jsonb_each(COALESCE(p_answer_key->'blanks', '{}'::jsonb))
      LOOP
        v_total := v_total + 1;
        v_actual_val := btrim(COALESCE(p_student_answer->'blanks'->>v_key, ''));
        v_found := false;
        IF v_actual_val <> '' AND jsonb_typeof(v_accepted) = 'array' THEN
          FOR v_cand IN SELECT btrim(val) FROM jsonb_array_elements_text(v_accepted) AS val
          LOOP
            IF (v_case_sensitive AND v_actual_val = v_cand)
               OR (NOT v_case_sensitive AND lower(v_actual_val) = lower(v_cand)) THEN
              v_found := true;
              EXIT;
            END IF;
          END LOOP;
        END IF;
        IF v_found THEN
          v_matched := v_matched + 1;
        END IF;
      END LOOP;
      IF v_total = 0 THEN RETURN 0; END IF;
      RETURN ROUND(v_matched::numeric / v_total::numeric, 4);

    ELSE
      RETURN 0;
  END CASE;
END;
$$;

-- 5.1 Fetch sanitized quick exercises for a lesson (strips answer_key_json & explanation_html)
CREATE OR REPLACE FUNCTION public.get_lesson_quick_exercises(p_lesson_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_school_id UUID;
  v_state JSONB := '{}'::jsonb;
  v_result JSONB;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Chưa đăng nhập';
  END IF;

  SELECT school_id INTO v_school_id FROM public.profiles WHERE id = v_user_id AND status = 'active';
  IF v_school_id IS NULL THEN
    RAISE EXCEPTION 'Tài khoản không hợp lệ hoặc đang bị khóa';
  END IF;

  SELECT COALESCE(exercises_state_json, '{}'::jsonb)
    INTO v_state
    FROM public.lesson_progress
   WHERE user_id = v_user_id AND lesson_id = p_lesson_id;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'block_id', lb.id,
        'question_id', q.id,
        'question_type', q.question_type,
        'difficulty', q.difficulty,
        'prompt_html', q.prompt_html,
        'options_json', q.options_json,
        'required_for_completion', COALESCE((lb.payload_json->>'required_for_completion')::boolean, true),
        'hint', lb.payload_json->>'hint',
        'progress', COALESCE(v_state->(lb.id::text), 'null'::jsonb)
      )
      ORDER BY lb.sort_order ASC
    ),
    '[]'::jsonb
  )
  INTO v_result
  FROM public.lesson_blocks lb
  JOIN public.questions q ON q.id = lb.question_id
  JOIN public.lessons l ON l.id = lb.lesson_id
  WHERE lb.lesson_id = p_lesson_id
    AND lb.block_type = 'quick_exercise'
    AND lb.school_id = v_school_id
    AND (l.is_published = true OR app_private.is_teacher_or_admin());

  RETURN v_result;
END;
$$;

-- 5.2 Grade an inline quick_exercise block and persist progress
CREATE OR REPLACE FUNCTION public.check_quick_exercise(
  p_block_id UUID,
  p_answer JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_school_id UUID;
  v_lesson_id UUID;
  v_course_id UUID;
  v_completion_rule public.lesson_completion_rule;
  v_question RECORD;
  v_ratio NUMERIC;
  v_is_correct BOOLEAN;
  v_prev_state JSONB := '{}'::jsonb;
  v_prev_attempts INT := 0;
  v_prev_passed BOOLEAN := false;
  v_new_state JSONB;
  v_required_total INT := 0;
  v_required_passed INT := 0;
  v_auto_completed BOOLEAN := false;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Chưa đăng nhập';
  END IF;

  SELECT school_id INTO v_school_id FROM public.profiles WHERE id = v_user_id AND status = 'active';
  IF v_school_id IS NULL THEN
    RAISE EXCEPTION 'Tài khoản không hợp lệ';
  END IF;

  SELECT lb.lesson_id, l.course_id, l.completion_rule
    INTO v_lesson_id, v_course_id, v_completion_rule
    FROM public.lesson_blocks lb
    JOIN public.lessons l ON l.id = lb.lesson_id
   WHERE lb.id = p_block_id
     AND lb.block_type = 'quick_exercise'
     AND lb.school_id = v_school_id;

  SELECT q.*
    INTO v_question
    FROM public.lesson_blocks lb
    JOIN public.questions q ON q.id = lb.question_id
   WHERE lb.id = p_block_id
     AND lb.block_type = 'quick_exercise'
     AND lb.school_id = v_school_id;

  IF NOT FOUND OR v_lesson_id IS NULL THEN
    RAISE EXCEPTION 'Không tìm thấy bài tập tương tác';
  END IF;

  v_ratio := app_private.grade_question_answer(
    v_question.question_type,
    v_question.options_json,
    v_question.answer_key_json,
    p_answer,
    'gdpt_stepped'
  );
  v_is_correct := (v_ratio >= 1.0);

  INSERT INTO public.lesson_progress (user_id, lesson_id, course_id, school_id, last_viewed_at)
  VALUES (v_user_id, v_lesson_id, v_course_id, v_school_id, now())
  ON CONFLICT (user_id, lesson_id) DO UPDATE SET last_viewed_at = now();

  SELECT COALESCE(exercises_state_json, '{}'::jsonb)
    INTO v_prev_state
    FROM public.lesson_progress
   WHERE user_id = v_user_id AND lesson_id = v_lesson_id;

  v_prev_attempts := COALESCE((v_prev_state->(p_block_id::text)->>'attempts')::int, 0);
  v_prev_passed := COALESCE((v_prev_state->(p_block_id::text)->>'passed')::boolean, false);

  v_new_state := jsonb_set(
    v_prev_state,
    ARRAY[p_block_id::text],
    jsonb_build_object(
      'passed', (v_prev_passed OR v_is_correct),
      'last_ratio', v_ratio,
      'attempts', v_prev_attempts + 1,
      'last_answered_at', now()
    ),
    true
  );

  UPDATE public.lesson_progress
     SET exercises_state_json = v_new_state,
         last_viewed_at = now()
   WHERE user_id = v_user_id AND lesson_id = v_lesson_id;

  -- Auto-complete lesson if rule = 'all_exercises' and all required exercises are passed
  IF v_completion_rule = 'all_exercises' THEN
    SELECT
      COUNT(*) FILTER (WHERE COALESCE((lb.payload_json->>'required_for_completion')::boolean, true) = true),
      COUNT(*) FILTER (
        WHERE COALESCE((lb.payload_json->>'required_for_completion')::boolean, true) = true
          AND COALESCE((v_new_state->(lb.id::text)->>'passed')::boolean, false) = true
      )
      INTO v_required_total, v_required_passed
      FROM public.lesson_blocks lb
     WHERE lb.lesson_id = v_lesson_id
       AND lb.block_type = 'quick_exercise'
       AND lb.question_id IS NOT NULL;

    IF v_required_total > 0 AND v_required_passed >= v_required_total THEN
      UPDATE public.lesson_progress
         SET is_completed = true,
             completed_at = COALESCE(completed_at, now())
       WHERE user_id = v_user_id AND lesson_id = v_lesson_id;
      v_auto_completed := true;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'is_correct', v_is_correct,
    'score_ratio', v_ratio,
    'answer_key_json', CASE WHEN v_is_correct OR (v_prev_attempts + 1) >= 2 THEN v_question.answer_key_json ELSE NULL END,
    'explanation_html', v_question.explanation_html,
    'attempts', v_prev_attempts + 1,
    'lesson_auto_completed', v_auto_completed
  );
END;
$$;

-- 5.3 Mark a lesson completed
CREATE OR REPLACE FUNCTION public.complete_lesson(p_lesson_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_school_id UUID;
  v_lesson RECORD;
  v_state JSONB := '{}'::jsonb;
  v_required_total INT := 0;
  v_required_passed INT := 0;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Chưa đăng nhập';
  END IF;

  SELECT school_id INTO v_school_id FROM public.profiles WHERE id = v_user_id AND status = 'active';
  IF v_school_id IS NULL THEN
    RAISE EXCEPTION 'Tài khoản không hợp lệ';
  END IF;

  SELECT id, course_id, completion_rule, xp_reward
    INTO v_lesson
    FROM public.lessons
   WHERE id = p_lesson_id AND school_id = v_school_id AND is_published = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Không tìm thấy bài học';
  END IF;

  SELECT COALESCE(exercises_state_json, '{}'::jsonb)
    INTO v_state
    FROM public.lesson_progress
   WHERE user_id = v_user_id AND lesson_id = p_lesson_id;

  IF v_lesson.completion_rule = 'all_exercises' THEN
    SELECT
      COUNT(*) FILTER (WHERE COALESCE((lb.payload_json->>'required_for_completion')::boolean, true) = true),
      COUNT(*) FILTER (
        WHERE COALESCE((lb.payload_json->>'required_for_completion')::boolean, true) = true
          AND COALESCE((v_state->(lb.id::text)->>'passed')::boolean, false) = true
      )
      INTO v_required_total, v_required_passed
      FROM public.lesson_blocks lb
     WHERE lb.lesson_id = p_lesson_id
       AND lb.block_type = 'quick_exercise'
       AND lb.question_id IS NOT NULL;

    IF v_required_total > 0 AND v_required_passed < v_required_total THEN
      RETURN jsonb_build_object(
        'completed', false,
        'message', format('Em cần hoàn thành đúng %s/%s bài tập kiểm tra nhanh trong bài trước khi đánh dấu hoàn thành.', v_required_passed, v_required_total)
      );
    END IF;
  END IF;

  INSERT INTO public.lesson_progress (user_id, lesson_id, course_id, school_id, is_completed, completed_at, last_viewed_at)
  VALUES (v_user_id, p_lesson_id, v_lesson.course_id, v_school_id, true, now(), now())
  ON CONFLICT (user_id, lesson_id) DO UPDATE
    SET is_completed = true,
        completed_at = COALESCE(public.lesson_progress.completed_at, now()),
        last_viewed_at = now();

  RETURN jsonb_build_object('completed', true, 'xp_awarded', 0);
END;
$$;

-- 5.4 Start (or resume) a course final test attempt
CREATE OR REPLACE FUNCTION public.start_final_test(p_course_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_school_id UUID;
  v_test RECORD;
  v_existing RECORD;
  v_next_attempt INT;
  v_snapshot JSONB;
  v_new_id UUID;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Chưa đăng nhập';
  END IF;

  SELECT school_id INTO v_school_id FROM public.profiles WHERE id = v_user_id AND status = 'active';
  IF v_school_id IS NULL THEN
    RAISE EXCEPTION 'Tài khoản không hợp lệ';
  END IF;

  SELECT * INTO v_test
    FROM public.course_final_tests
   WHERE course_id = p_course_id AND school_id = v_school_id AND is_published = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Khóa học này chưa mở Bài Test cuối khóa.';
  END IF;

  -- Resume active in_progress attempt if present
  SELECT * INTO v_existing
    FROM public.test_attempts
   WHERE test_id = v_test.id AND student_id = v_user_id AND status = 'in_progress'
   ORDER BY started_at DESC
   LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'attempt_id', v_existing.id,
      'attempt_number', v_existing.attempt_number,
      'test_title', v_test.title,
      'pass_percent', v_test.pass_percent,
      'time_limit_minutes', v_test.time_limit_minutes,
      'started_at', v_existing.started_at,
      'questions', v_existing.question_snapshot_json,
      'answers', v_existing.answers_json
    );
  END IF;

  SELECT COALESCE(MAX(attempt_number), 0) + 1
    INTO v_next_attempt
    FROM public.test_attempts
   WHERE test_id = v_test.id AND student_id = v_user_id;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'question_id', q.id,
        'question_type', q.question_type,
        'difficulty', q.difficulty,
        'points', ftq.points,
        'prompt_html', q.prompt_html,
        'options_json', q.options_json
      )
      ORDER BY CASE WHEN v_test.shuffle_questions THEN random() ELSE ftq.sort_order::double precision END
    ),
    '[]'::jsonb
  )
  INTO v_snapshot
  FROM public.final_test_questions ftq
  JOIN public.questions q ON q.id = ftq.question_id
  WHERE ftq.test_id = v_test.id
    AND q.is_archived = false
    AND q.question_type <> 'python_practice';

  IF jsonb_array_length(v_snapshot) = 0 THEN
    RAISE EXCEPTION 'Bài Test cuối khóa chưa có câu hỏi nào.';
  END IF;

  INSERT INTO public.test_attempts (
    school_id, test_id, course_id, student_id, attempt_number,
    status, question_snapshot_json, answers_json
  )
  VALUES (
    v_school_id, v_test.id, p_course_id, v_user_id, v_next_attempt,
    'in_progress', v_snapshot, '{}'::jsonb
  )
  RETURNING id INTO v_new_id;

  RETURN jsonb_build_object(
    'attempt_id', v_new_id,
    'attempt_number', v_next_attempt,
    'test_title', v_test.title,
    'pass_percent', v_test.pass_percent,
    'time_limit_minutes', v_test.time_limit_minutes,
    'started_at', now(),
    'questions', v_snapshot,
    'answers', '{}'::jsonb
  );
END;
$$;

-- 5.5 Submit & grade final test server-side
CREATE OR REPLACE FUNCTION public.submit_final_test(
  p_attempt_id UUID,
  p_answers JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_attempt RECORD;
  v_test RECORD;
  v_item JSONB;
  v_qid UUID;
  v_pts NUMERIC(5,2);
  v_question RECORD;
  v_ratio NUMERIC;
  v_earned NUMERIC(6,2) := 0;
  v_max NUMERIC(6,2) := 0;
  v_q_earned NUMERIC(5,2);
  v_score_pct NUMERIC(5,2) := 0;
  v_is_passed BOOLEAN := false;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Chưa đăng nhập';
  END IF;

  SELECT * INTO v_attempt
    FROM public.test_attempts
   WHERE id = p_attempt_id AND student_id = v_user_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Không tìm thấy lượt làm bài';
  END IF;

  IF v_attempt.status = 'submitted' THEN
    RETURN public.get_test_review(p_attempt_id);
  END IF;

  SELECT * INTO v_test FROM public.course_final_tests WHERE id = v_attempt.test_id;

  DELETE FROM public.attempt_question_results WHERE attempt_id = p_attempt_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(v_attempt.question_snapshot_json)
  LOOP
    v_qid := (v_item->>'question_id')::uuid;
    v_pts := COALESCE((v_item->>'points')::numeric, 1.0);
    v_max := v_max + v_pts;

    SELECT * INTO v_question FROM public.questions WHERE id = v_qid;
    IF FOUND THEN
      v_ratio := app_private.grade_question_answer(
        v_question.question_type,
        v_question.options_json,
        v_question.answer_key_json,
        COALESCE(p_answers, '{}'::jsonb)->(v_qid::text),
        v_test.tf_scoring_mode
      );
      v_q_earned := ROUND(v_pts * v_ratio, 2);
      v_earned := v_earned + v_q_earned;

      INSERT INTO public.attempt_question_results (
        school_id, attempt_id, student_id, question_id, earned_points, max_points, is_correct
      )
      VALUES (
        v_attempt.school_id, p_attempt_id, v_user_id, v_qid, v_q_earned, v_pts, (v_ratio >= 1.0)
      );
    END IF;
  END LOOP;

  IF v_max > 0 THEN
    v_score_pct := ROUND((v_earned / v_max) * 100.0, 2);
  END IF;
  v_is_passed := (v_score_pct >= v_test.pass_percent);

  UPDATE public.test_attempts
     SET status = 'submitted',
         answers_json = COALESCE(p_answers, '{}'::jsonb),
         submitted_at = now(),
         earned_points = v_earned,
         max_points = v_max,
         score_percent = v_score_pct,
         is_passed = v_is_passed
   WHERE id = p_attempt_id;

  RETURN public.get_test_review(p_attempt_id);
END;
$$;

-- 5.6 Review a submitted final test attempt (includes answers & explanations)
CREATE OR REPLACE FUNCTION public.get_test_review(p_attempt_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_attempt RECORD;
  v_test RECORD;
  v_items JSONB := '[]'::jsonb;
  v_item JSONB;
  v_qid UUID;
  v_q RECORD;
  v_res RECORD;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Chưa đăng nhập';
  END IF;

  SELECT * INTO v_attempt FROM public.test_attempts WHERE id = p_attempt_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Không tìm thấy bài làm';
  END IF;

  IF v_attempt.student_id <> v_user_id AND NOT app_private.is_teacher_or_admin() THEN
    RAISE EXCEPTION 'Không có quyền xem bài làm này';
  END IF;

  IF v_attempt.status <> 'submitted' THEN
    RAISE EXCEPTION 'Bài làm chưa được nộp';
  END IF;

  SELECT * INTO v_test FROM public.course_final_tests WHERE id = v_attempt.test_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(v_attempt.question_snapshot_json)
  LOOP
    v_qid := (v_item->>'question_id')::uuid;
    SELECT * INTO v_q FROM public.questions WHERE id = v_qid;
    SELECT * INTO v_res FROM public.attempt_question_results
     WHERE attempt_id = p_attempt_id AND question_id = v_qid;

    v_items := v_items || jsonb_build_array(
      jsonb_build_object(
        'question_id', v_qid,
        'question_type', v_item->>'question_type',
        'points', COALESCE((v_item->>'points')::numeric, 1.0),
        'earned_points', COALESCE(v_res.earned_points, 0),
        'is_correct', COALESCE(v_res.is_correct, false),
        'prompt_html', v_item->>'prompt_html',
        'options_json', v_item->'options_json',
        'student_answer', v_attempt.answers_json->(v_qid::text),
        'answer_key_json', v_q.answer_key_json,
        'explanation_html', v_q.explanation_html
      )
    );
  END LOOP;

  RETURN jsonb_build_object(
    'attempt_id', v_attempt.id,
    'attempt_number', v_attempt.attempt_number,
    'test_title', v_test.title,
    'pass_percent', v_test.pass_percent,
    'earned_points', v_attempt.earned_points,
    'max_points', v_attempt.max_points,
    'score_percent', v_attempt.score_percent,
    'is_passed', v_attempt.is_passed,
    'submitted_at', v_attempt.submitted_at,
    'items', v_items
  );
END;
$$;

-- 5.7 Allow student to join a school class via join_code
CREATE OR REPLACE FUNCTION public.join_class_by_code(p_join_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_profile RECORD;
  v_class RECORD;
  v_code TEXT := upper(btrim(COALESCE(p_join_code, '')));
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Chưa đăng nhập';
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_user_id AND status = 'active';
  IF NOT FOUND OR v_profile.role <> 'student' THEN
    RAISE EXCEPTION 'Chỉ tài khoản học sinh mới có thể tham gia lớp bằng mã lớp.';
  END IF;

  IF v_code = '' THEN
    RAISE EXCEPTION 'Vui lòng nhập mã lớp hợp lệ.';
  END IF;

  SELECT * INTO v_class
    FROM public.classes
   WHERE upper(join_code) = v_code AND is_active = true
   LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Mã lớp không tồn tại hoặc lớp đã ngưng hoạt động.';
  END IF;

  -- Bypass sensitive trigger check safely inside this SECURITY DEFINER RPC
  PERFORM set_config('app.bypass_profile_guard', 'true', true);
  UPDATE public.profiles
     SET school_id = v_class.school_id,
         class_id = v_class.id,
         grade_level = v_class.grade_level,
         student_type = 'school'
   WHERE id = v_user_id;

  INSERT INTO public.audit_logs (school_id, actor_id, actor_role, action, entity_type, entity_id, metadata_json)
  VALUES (
    v_class.school_id, v_user_id, 'student', 'student.join_class', 'class', v_class.id::text,
    jsonb_build_object('class_name', v_class.name, 'join_code', v_class.join_code)
  );

  RETURN jsonb_build_object(
    'joined', true,
    'class_id', v_class.id,
    'class_name', v_class.name,
    'grade_level', v_class.grade_level
  );
END;
$$;

-- Restrict SECURITY DEFINER function execution strictly to authenticated users
REVOKE ALL ON FUNCTION public.get_lesson_quick_exercises(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.check_quick_exercise(UUID, JSONB) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.complete_lesson(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.start_final_test(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.submit_final_test(UUID, JSONB) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_test_review(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.join_class_by_code(TEXT) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.get_lesson_quick_exercises(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.check_quick_exercise(UUID, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.complete_lesson(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.start_final_test(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_final_test(UUID, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_test_review(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.join_class_by_code(TEXT) TO authenticated;

-- ============================================================================
-- 6. SEED DATA: DEFAULT SCHOOL, 4 PILLARS, KNTT 6-9 SKELETON & SAMPLE LESSONS
-- ============================================================================
DO $$
DECLARE
  v_school_id UUID;
  v_cat_sgk UUID;
  v_cat_py UUID;
  v_cat_ai UUID;
  v_cat_office UUID;

  v_c_t6 UUID;
  v_c_t7 UUID;
  v_c_t8 UUID;
  v_c_t9 UUID;
  v_c_py_basic UUID;
  v_c_py_algo UUID;
  v_c_py_turtle UUID;
  v_c_ai_1 UUID;
  v_c_ai_2 UUID;
  v_c_ai_3 UUID;
  v_c_word UUID;
  v_c_excel UUID;
  v_c_ppt UUID;

  v_m_id UUID;
  v_l_id UUID;
  v_q1 UUID;
  v_q2 UUID;
  v_q3 UUID;
  v_q4 UUID;
  v_q5 UUID;
  v_q6 UUID;
  v_q7 UUID;
  v_q8 UUID;
  v_test_id UUID;
BEGIN
  -- 1. Default school
  INSERT INTO public.schools (code, name, platform_name, certificate_issuer_name, allow_external_register)
  VALUES (
    'default-school',
    'Trường THCS N-learning',
    'N-learning',
    'Tổ Tin học — Trường THCS N-learning',
    true
  )
  ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name
  RETURNING id INTO v_school_id;

  -- 2. Four Course Pillars
  INSERT INTO public.course_categories (school_id, pillar, slug, name, short_description, icon_name, sort_order)
  VALUES
    (v_school_id, 'sgk_kntt', 'sgk-kntt', 'SGK Tin học 6–9 (KNTT)', 'Bám sát bộ Kết nối tri thức với cuộc sống (GDPT 2018), tích hợp kiến thức Mở rộng & Nâng cao.', 'BookOpen', 1),
    (v_school_id, 'python', 'python', 'Lập trình Python', 'Từ cơ bản đến nâng cao với 2 nhánh: Thuật toán ôn HSG THCS và Đồ họa Turtle & ứng dụng.', 'Code2', 2),
    (v_school_id, 'ai_for_students', 'ai-for-students', 'AI cho học sinh', 'Hiểu bản chất AI & đạo đức số, thực hành viết Prompt học tập và tạo mô hình AI không cần code.', 'Sparkles', 3),
    (v_school_id, 'office_skills', 'office-skills', 'Tin học văn phòng', 'Thực hành sản phẩm học đường thực tế với Word, Excel, PowerPoint kèm file mẫu và bài giải đối chiếu.', 'FileSpreadsheet', 4)
  ON CONFLICT (school_id, pillar) DO NOTHING;

  SELECT id INTO v_cat_sgk FROM public.course_categories WHERE school_id = v_school_id AND pillar = 'sgk_kntt';
  SELECT id INTO v_cat_py FROM public.course_categories WHERE school_id = v_school_id AND pillar = 'python';
  SELECT id INTO v_cat_ai FROM public.course_categories WHERE school_id = v_school_id AND pillar = 'ai_for_students';
  SELECT id INTO v_cat_office FROM public.course_categories WHERE school_id = v_school_id AND pillar = 'office_skills';

  -- 3. Pillar 1: SGK Tin học 6–9 (KNTT)
  INSERT INTO public.courses (school_id, category_id, slug, title, subtitle, description_html, grade_level, level, track_tag, estimated_hours, sort_order, is_published)
  VALUES
    (v_school_id, v_cat_sgk, 'tin-hoc-6-kntt', 'Tin học 6 — Kết nối tri thức', 'Bám sát 6 chủ đề SGK lớp 6 + Mở rộng nâng cao', '<p>Hệ thống bài giảng trực quan theo bộ sách <strong>Kết nối tri thức với cuộc sống</strong> môn Tin học lớp 6, kèm bài tập tương tác xen kẽ và phần Mở rộng nâng cao.</p>', 6, 'basic', 'kntt', 18, 1, true),
    (v_school_id, v_cat_sgk, 'tin-hoc-7-kntt', 'Tin học 7 — Kết nối tri thức', 'Bám sát 5 chủ đề SGK lớp 7 + Bảng tính & Thuật toán tìm kiếm/sắp xếp', '<p>Làm chủ thiết bị vào–ra, mạng xã hội an toàn, bảng tính điện tử, bài trình chiếu và thuật toán tìm kiếm – sắp xếp cơ bản.</p>', 7, 'basic', 'kntt', 18, 2, true),
    (v_school_id, v_cat_sgk, 'tin-hoc-8-kntt', 'Tin học 8 — Kết nối tri thức', 'Bám sát 6 chủ đề SGK lớp 8 + Lập trình cấu trúc & Bảng tính nâng cao', '<p>Khám phá lược sử máy tính, đạo đức số, bảng tính thực tế, soạn thảo nâng cao và tư duy lập trình cấu trúc.</p>', 8, 'intermediate', 'kntt', 20, 3, true),
    (v_school_id, v_cat_sgk, 'tin-hoc-9-kntt', 'Tin học 9 — Kết nối tri thức', 'Bám sát 6 chủ đề SGK lớp 9 + Mô phỏng, Tài chính & Định hướng nghề nghiệp', '<p>Chinh phục thế giới số, pháp lý Internet, phần mềm mô phỏng, hàm điều kiện Excel nâng cao và quy trình giải quyết bài toán tin học.</p>', 9, 'intermediate', 'kntt', 20, 4, true)
  ON CONFLICT (school_id, slug) DO NOTHING;

  SELECT id INTO v_c_t6 FROM public.courses WHERE school_id = v_school_id AND slug = 'tin-hoc-6-kntt';
  SELECT id INTO v_c_t7 FROM public.courses WHERE school_id = v_school_id AND slug = 'tin-hoc-7-kntt';
  SELECT id INTO v_c_t8 FROM public.courses WHERE school_id = v_school_id AND slug = 'tin-hoc-8-kntt';
  SELECT id INTO v_c_t9 FROM public.courses WHERE school_id = v_school_id AND slug = 'tin-hoc-9-kntt';

  -- Modules for Tin học 6
  IF NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_c_t6) THEN
    INSERT INTO public.course_modules (school_id, course_id, title, description, sort_order) VALUES
      (v_school_id, v_c_t6, 'Chủ đề 1: Máy tính và cộng đồng', 'Thông tin, dữ liệu, xử lý thông tin và biểu diễn thông tin trong máy tính', 1),
      (v_school_id, v_c_t6, 'Chủ đề 2: Mạng máy tính và Internet', 'Khái niệm mạng máy tính, thiết bị mạng và Internet', 2),
      (v_school_id, v_c_t6, 'Chủ đề 3: Tổ chức lưu trữ, tìm kiếm và trao đổi thông tin', 'WWW, máy tìm kiếm và thư điện tử', 3),
      (v_school_id, v_c_t6, 'Chủ đề 4: Đạo đức, pháp luật và văn hóa trong môi trường số', 'An toàn thông tin và phòng tránh rủi ro trên Internet', 4),
      (v_school_id, v_c_t6, 'Chủ đề 5: Ứng dụng tin học', 'Sơ đồ tư duy, định dạng văn bản, bảng biểu và tìm kiếm thay thế', 5),
      (v_school_id, v_c_t6, 'Chủ đề 6: Giải quyết vấn đề với sự trợ giúp của máy tính', 'Thuật toán, cấu trúc điều khiển và chương trình máy tính', 6);
  END IF;

  -- Modules for Tin học 7
  IF NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_c_t7) THEN
    INSERT INTO public.course_modules (school_id, course_id, title, description, sort_order) VALUES
      (v_school_id, v_c_t7, 'Chủ đề 1: Máy tính và cộng đồng', 'Thiết bị vào–ra, hệ điều hành, phần mềm ứng dụng và quản lý dữ liệu', 1),
      (v_school_id, v_c_t7, 'Chủ đề 2: Tổ chức lưu trữ, tìm kiếm và trao đổi thông tin', 'Mạng xã hội và các kênh trao đổi thông tin', 2),
      (v_school_id, v_c_t7, 'Chủ đề 3: Đạo đức, pháp luật và văn hóa trong môi trường số', 'Ứng xử văn minh trên không gian mạng', 3),
      (v_school_id, v_c_t7, 'Chủ đề 4: Ứng dụng tin học', 'Làm quen bảng tính, công thức tự động, trình bày bảng và bài trình chiếu', 4),
      (v_school_id, v_c_t7, 'Chủ đề 5: Giải quyết vấn đề với sự trợ giúp của máy tính', 'Tìm kiếm tuần tự, tìm kiếm nhị phân và thuật toán sắp xếp', 5);
  END IF;

  -- Modules for Tin học 8
  IF NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_c_t8) THEN
    INSERT INTO public.course_modules (school_id, course_id, title, description, sort_order) VALUES
      (v_school_id, v_c_t8, 'Chủ đề 1: Máy tính và cộng đồng', 'Lược sử công cụ tính toán và sự phát triển của máy tính', 1),
      (v_school_id, v_c_t8, 'Chủ đề 2: Tổ chức lưu trữ, tìm kiếm và trao đổi thông tin', 'Đặc điểm thông tin trong môi trường số', 2),
      (v_school_id, v_c_t8, 'Chủ đề 3: Đạo đức, pháp luật và văn hóa trong môi trường số', 'Khai thác thông tin đáng tin cậy và đạo đức công nghệ số', 3),
      (v_school_id, v_c_t8, 'Chủ đề 4: Ứng dụng tin học', 'Địa chỉ tuyệt đối/tương đối, lọc dữ liệu, biểu đồ và soạn thảo nâng cao', 4),
      (v_school_id, v_c_t8, 'Chủ đề 5: Giải quyết vấn đề với sự trợ giúp của máy tính', 'Biến, hằng, biểu thức, cấu trúc rẽ nhánh, lặp và gỡ lỗi chương trình', 5),
      (v_school_id, v_c_t8, 'Chủ đề 6: Hướng nghiệp với Tin học', 'Tin học và các ngành nghề trong xã hội hiện đại', 6);
  END IF;

  -- Modules for Tin học 9
  IF NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_c_t9) THEN
    INSERT INTO public.course_modules (school_id, course_id, title, description, sort_order) VALUES
      (v_school_id, v_c_t9, 'Chủ đề 1: Máy tính và cộng đồng', 'Thế giới kỹ thuật số và thiết bị gắn bộ xử lý thông tin', 1),
      (v_school_id, v_c_t9, 'Chủ đề 2: Tổ chức lưu trữ, tìm kiếm và trao đổi thông tin', 'Thông tin trong giải quyết vấn đề và đánh giá chất lượng thông tin', 2),
      (v_school_id, v_c_t9, 'Chủ đề 3: Đạo đức, pháp luật và văn hóa trong môi trường số', 'Các vấn đề pháp lý và tác động công nghệ số', 3),
      (v_school_id, v_c_t9, 'Chủ đề 4: Ứng dụng tin học', 'Phần mềm mô phỏng, hàm điều kiện Excel (COUNTIF, SUMIF, IF) và sản phẩm đa phương tiện', 4),
      (v_school_id, v_c_t9, 'Chủ đề 5: Giải quyết vấn đề với sự trợ giúp của máy tính', 'Bài toán trong tin học và quy trình giao bài toán cho máy tính', 5),
      (v_school_id, v_c_t9, 'Chủ đề 6: Hướng nghiệp với Tin học', 'Định hướng nghề nghiệp trong lĩnh vực Tin học', 6);
  END IF;

  -- 4. Pillar 2: Python Courses
  INSERT INTO public.courses (school_id, category_id, slug, title, subtitle, description_html, grade_level, level, track_tag, estimated_hours, sort_order, is_published)
  VALUES
    (v_school_id, v_cat_py, 'python-co-ban', 'Python Cơ bản cho học sinh THCS', 'Nền tảng vững chắc: Biến, Nhập/Xuất, Rẽ nhánh, Vòng lặp, Hàm, Chuỗi & Danh sách', '<p>Khóa học nền tảng giúp học sinh từ lớp 6 đến lớp 9 tự viết được những chương trình Python đầu tiên ngay trên trình duyệt mà không cần cài đặt.</p>', NULL, 'basic', 'python-core', 14, 1, true),
    (v_school_id, v_cat_py, 'python-thuat-toan-hsg', 'Python Nâng cao — Thuật toán & Ôn HSG THCS', 'Nhánh 1: Số học, Mảng/Chuỗi nâng cao, Tìm kiếm/Sắp xếp, Đệ quy & Chấm test tự động', '<p>Lộ trình rèn luyện tư duy thuật toán và giải bài tập chuẩn thi Học sinh giỏi Tin học THCS với bộ test case tự động.</p>', NULL, 'advanced', 'python-algo', 24, 2, true),
    (v_school_id, v_cat_py, 'python-do-hoa-ung-dung', 'Python Sáng tạo — Đồ họa Turtle & Ứng dụng nhỏ', 'Nhánh 2: Vẽ hình nghệ thuật với Turtle Canvas và xây dựng công cụ học tập nhỏ', '<p>Biến các câu lệnh vòng lặp và hàm thành tác phẩm đồ họa trực quan, trò chơi nhỏ và ứng dụng thực tế thú vị.</p>', NULL, 'intermediate', 'python-creative', 12, 3, true)
  ON CONFLICT (school_id, slug) DO NOTHING;

  SELECT id INTO v_c_py_basic FROM public.courses WHERE school_id = v_school_id AND slug = 'python-co-ban';
  SELECT id INTO v_c_py_algo FROM public.courses WHERE school_id = v_school_id AND slug = 'python-thuat-toan-hsg';
  SELECT id INTO v_c_py_turtle FROM public.courses WHERE school_id = v_school_id AND slug = 'python-do-hoa-ung-dung';

  IF NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_c_py_basic) THEN
    INSERT INTO public.course_modules (school_id, course_id, title, description, sort_order) VALUES
      (v_school_id, v_c_py_basic, 'Chương 1: Làm quen Python, Biến & Nhập xuất', 'Lệnh print(), input(), kiểu dữ liệu và phép toán cơ bản', 1),
      (v_school_id, v_c_py_basic, 'Chương 2: Cấu trúc rẽ nhánh (if / elif / else)', 'Điều kiện logic và phân nhánh chương trình', 2),
      (v_school_id, v_c_py_basic, 'Chương 3: Vòng lặp (for & while)', 'Lặp với số lần biết trước, lặp theo điều kiện và bài toán tổng dãy số', 3),
      (v_school_id, v_c_py_basic, 'Chương 4: Chuỗi, Danh sách (List) & Hàm (def)', 'Xử lý xâu ký tự, danh sách dữ liệu và tổ chức chương trình bằng hàm', 4);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_c_py_algo) THEN
    INSERT INTO public.course_modules (school_id, course_id, title, description, sort_order) VALUES
      (v_school_id, v_c_py_algo, 'Chương 1: Số học & Xử lý số nguyên lớn', 'Số nguyên tố, sàng Eratosthenes, ƯCLN/BCNN, phân tích thừa số', 1),
      (v_school_id, v_c_py_algo, 'Chương 2: Mảng đếm, Tiền tố & Hai con trỏ', 'Tối ưu độ phức tạp thuật toán cho bài toán HSG THCS', 2),
      (v_school_id, v_c_py_algo, 'Chương 3: Tìm kiếm nhị phân, Sắp xếp & Đệ quy', 'Áp dụng tư duy chia để trị vào các đề thi chọn HSG', 3);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_c_py_turtle) THEN
    INSERT INTO public.course_modules (school_id, course_id, title, description, sort_order) VALUES
      (v_school_id, v_c_py_turtle, 'Chương 1: Vẽ hình cơ bản với Rùa Turtle', 'Di chuyển, xoay góc, đổi màu bút và tô màu hình khối', 1),
      (v_school_id, v_c_py_turtle, 'Chương 2: Vẽ hoa văn & nghệ thuật bằng vòng lặp + hàm', 'Tạo ngôi sao, bông hoa, xoắn ốc và tranh hình học sáng tạo', 2);
  END IF;

  -- 5. Pillar 3: AI for Students
  INSERT INTO public.courses (school_id, category_id, slug, title, subtitle, description_html, grade_level, level, track_tag, estimated_hours, sort_order, is_published)
  VALUES
    (v_school_id, v_cat_ai, 'ai-nhap-mon-dao-duc-so', 'AI Nhập môn & An toàn, Đạo đức số', 'Chặng 1: Hiểu AI hoạt động thế nào, nhận diện tin giả & sử dụng có trách nhiệm', '<p>Trang bị nhận thức đúng đắn về Trí tuệ nhân tạo cho học sinh THCS: cách AI học từ dữ liệu, điểm mạnh/hạn chế và quy tắc bảo vệ thông tin cá nhân.</p>', NULL, 'basic', 'ai-literacy', 6, 1, true),
    (v_school_id, v_cat_ai, 'ai-ky-nang-viet-prompt', 'Kỹ năng viết Prompt & Ứng dụng AI học tập', 'Chặng 2: Công thức viết câu lệnh chuẩn + Phòng lab thực hành Prompt', '<p>Học cách giao tiếp hiệu quả với AI để ôn tập kiến thức, lập kế hoạch học tập và kiểm tra hiểu bài mà không phụ thuộc hay chép bài.</p>', NULL, 'intermediate', 'ai-prompt', 8, 2, true),
    (v_school_id, v_cat_ai, 'ai-tao-mo-hinh-khong-code', 'Thực hành Tạo mô hình AI trực quan (Không cần code)', 'Chặng 3: Huấn luyện mô hình nhận diện ảnh & âm thanh ngay trên trình duyệt', '<p>Tự tay thu thập dữ liệu, huấn luyện và thử nghiệm mô hình học máy nhận diện cử chỉ, đồ vật hoặc âm thanh ngay trên trình duyệt.</p>', NULL, 'advanced', 'ai-nocode', 8, 3, true)
  ON CONFLICT (school_id, slug) DO NOTHING;

  SELECT id INTO v_c_ai_1 FROM public.courses WHERE school_id = v_school_id AND slug = 'ai-nhap-mon-dao-duc-so';
  SELECT id INTO v_c_ai_2 FROM public.courses WHERE school_id = v_school_id AND slug = 'ai-ky-nang-viet-prompt';
  SELECT id INTO v_c_ai_3 FROM public.courses WHERE school_id = v_school_id AND slug = 'ai-tao-mo-hinh-khong-code';

  IF NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_c_ai_1) THEN
    INSERT INTO public.course_modules (school_id, course_id, title, description, sort_order) VALUES
      (v_school_id, v_c_ai_1, 'Chương 1: Trí tuệ nhân tạo quanh em', 'Khái niệm AI, học máy và các ứng dụng quen thuộc hằng ngày', 1),
      (v_school_id, v_c_ai_1, 'Chương 2: An toàn, Đạo đức số & Nhận diện ảo giác AI', 'Kiểm chứng thông tin, bản quyền và trung thực học thuật', 2);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_c_ai_2) THEN
    INSERT INTO public.course_modules (school_id, course_id, title, description, sort_order) VALUES
      (v_school_id, v_c_ai_2, 'Chương 1: Cấu trúc một Prompt hiệu quả', 'Vai trò – Ngữ cảnh – Nhiệm vụ – Định dạng đầu ra', 1),
      (v_school_id, v_c_ai_2, 'Chương 2: Thực hành dùng AI hỗ trợ học các môn THCS', 'Tóm tắt, tạo sơ đồ ôn tập, tự luyện hỏi đáp thông minh', 2);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_c_ai_3) THEN
    INSERT INTO public.course_modules (school_id, course_id, title, description, sort_order) VALUES
      (v_school_id, v_c_ai_3, 'Chương 1: Huấn luyện mô hình nhận diện hình ảnh', 'Thu thập mẫu, huấn luyện và đánh giá độ chính xác trực tiếp', 1),
      (v_school_id, v_c_ai_3, 'Chương 2: Huấn luyện mô hình nhận diện âm thanh & dự án nhỏ', 'Xây dựng bộ phân loại âm thanh và hiểu về thiên lệch dữ liệu (bias)', 2);
  END IF;

  -- 6. Pillar 4: Office Skills
  INSERT INTO public.courses (school_id, category_id, slug, title, subtitle, description_html, grade_level, level, track_tag, estimated_hours, sort_order, is_published)
  VALUES
    (v_school_id, v_cat_office, 'word-thuc-chien-hoc-duong', 'Word Thực chiến Học đường', 'Soạn báo cáo, đơn từ, bảng biểu, mục lục tự động & định dạng trang chuẩn đẹp', '<p>Thực hành qua các sản phẩm thật trong nhà trường: bản báo cáo thực hành, tờ rơi câu lạc bộ, kỷ yếu lớp kèm file mẫu tải về.</p>', NULL, 'basic', 'word', 10, 1, true),
    (v_school_id, v_cat_office, 'excel-bang-tinh-bieu-do', 'Excel — Bảng tính, Hàm & Biểu đồ thực tế', 'Từ SUM/AVERAGE/IF/COUNTIF đến lọc dữ liệu và vẽ biểu đồ trực quan', '<p>Làm chủ bảng tính qua các bài toán quen thuộc: bảng điểm lớp, quản lý quỹ lớp, sổ chi tiêu cá nhân và báo cáo biểu đồ.</p>', NULL, 'intermediate', 'excel', 12, 2, true),
    (v_school_id, v_cat_office, 'powerpoint-thuyet-trinh-dep', 'PowerPoint — Thiết kế bài thuyết trình ấn tượng', 'Bố cục hiện đại, phối màu, chèn đồ họa, hiệu ứng tinh tế & kỹ năng trình bày', '<p>Biến các bài thuyết trình nhóm trên lớp thành những slide gọn đẹp, truyền tải thông điệp rõ ràng và cuốn hút.</p>', NULL, 'basic', 'powerpoint', 10, 3, true)
  ON CONFLICT (school_id, slug) DO NOTHING;

  SELECT id INTO v_c_word FROM public.courses WHERE school_id = v_school_id AND slug = 'word-thuc-chien-hoc-duong';
  SELECT id INTO v_c_excel FROM public.courses WHERE school_id = v_school_id AND slug = 'excel-bang-tinh-bieu-do';
  SELECT id INTO v_c_ppt FROM public.courses WHERE school_id = v_school_id AND slug = 'powerpoint-thuyet-trinh-dep';

  IF NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_c_word) THEN
    INSERT INTO public.course_modules (school_id, course_id, title, description, sort_order) VALUES
      (v_school_id, v_c_word, 'Chương 1: Định dạng văn bản & Bố cục trang chuẩn', 'Lề trang, phông chữ, đoạn văn, danh sách và đầu/chân trang', 1),
      (v_school_id, v_c_word, 'Chương 2: Bảng biểu, Hình ảnh & Báo cáo học tập hoàn chỉnh', 'Trình bày bảng đẹp, chèn hình minh họa và tạo mục lục tự động', 2);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_c_excel) THEN
    INSERT INTO public.course_modules (school_id, course_id, title, description, sort_order) VALUES
      (v_school_id, v_c_excel, 'Chương 1: Bảng điểm lớp & Các hàm thống kê cơ bản', 'Địa chỉ ô, công thức tự động, SUM, AVERAGE, MAX, MIN', 1),
      (v_school_id, v_c_excel, 'Chương 2: Hàm điều kiện (IF, COUNTIF, SUMIF) & Biểu đồ', 'Phân loại học lực, thống kê quỹ lớp và trực quan hóa dữ liệu', 2);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.course_modules WHERE course_id = v_c_ppt) THEN
    INSERT INTO public.course_modules (school_id, course_id, title, description, sort_order) VALUES
      (v_school_id, v_c_ppt, 'Chương 1: Tư duy bố cục & Slide Master', 'Nguyên tắc ít chữ, phân cấp thị giác và phối màu hài hòa', 1),
      (v_school_id, v_c_ppt, 'Chương 2: Hình ảnh, Sơ đồ & Hiệu ứng chuyển cảnh tinh tế', 'Thiết kế bài thuyết trình nhóm thu hút người nghe', 2);
  END IF;

  -- ==========================================================================
  -- 7. SAMPLE LESSONS & ALL 7 INTERACTIVE QUESTION TYPES (IDEMPOTENT)
  -- ==========================================================================

  -- Sample 1: Tin học 6 (KNTT) — Bài 1: Thông tin và dữ liệu
  SELECT id INTO v_m_id FROM public.course_modules WHERE course_id = v_c_t6 AND sort_order = 1 LIMIT 1;
  IF v_m_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.lessons WHERE course_id = v_c_t6 AND slug = 'bai-1-thong-tin-va-du-lieu') THEN
    INSERT INTO public.lessons (school_id, course_id, module_id, slug, title, summary, estimated_minutes, has_enrichment, completion_rule, xp_reward, sort_order, is_published)
    VALUES (
      v_school_id, v_c_t6, v_m_id,
      'bai-1-thong-tin-va-du-lieu',
      'Bài 1: Thông tin và dữ liệu',
      'Phân biệt thông tin, dữ liệu và vật mang tin; mở rộng về đơn vị đo dữ liệu số (Bit, Byte).',
      20, true, 'manual', 25, 1, true
    ) RETURNING id INTO v_l_id;

    INSERT INTO public.questions (school_id, pillar, grade_level, question_type, difficulty, prompt_html, options_json, answer_key_json, explanation_html, tags)
    VALUES (
      v_school_id, 'sgk_kntt', 6, 'single_choice', 'nhan_biet',
      '<p>Tiếng trống trường báo hiệu giờ ra chơi là <strong>dữ liệu</strong> dạng nào, và giúp học sinh nhận được <strong>thông tin</strong> gì?</p>',
      '{"choices":[{"id":"a","html":"Dữ liệu âm thanh — Thông tin: Đã đến giờ ra chơi"},{"id":"b","html":"Dữ liệu văn bản — Thông tin: Chuẩn bị kiểm tra"},{"id":"c","html":"Dữ liệu hình ảnh — Thông tin: Đã hết buổi học"},{"id":"d","html":"Vật mang tin — Không mang thông tin nào"}]}'::jsonb,
      '{"correct_id":"a"}'::jsonb,
      '<p>Tiếng trống là <strong>dữ liệu âm thanh</strong>; ý nghĩa "đã đến giờ ra chơi" mà học sinh hiểu được chính là <strong>thông tin</strong>.</p>',
      ARRAY['tin-6', 'kntt', 'thong-tin-du-lieu']
    ) RETURNING id INTO v_q1;

    INSERT INTO public.questions (school_id, pillar, grade_level, question_type, difficulty, prompt_html, options_json, answer_key_json, explanation_html, tags)
    VALUES (
      v_school_id, 'sgk_kntt', 6, 'drag_match', 'thong_hieu',
      '<p>Hãy ghép mỗi <strong>ví dụ thực tế</strong> ở cột trái với <strong>khái niệm tương ứng</strong> ở cột phải:</p>',
      '{"left_items":[{"id":"l1","text":"Tờ giấy in thời khóa biểu"},{"id":"l2","text":"Các chữ số, chữ cái ghi trên thời khóa biểu"},{"id":"l3","text":"Em biết sáng thứ Hai có tiết Tin học"}],"right_items":[{"id":"r1","text":"Vật mang tin"},{"id":"r2","text":"Dữ liệu"},{"id":"r3","text":"Thông tin"}]}'::jsonb,
      '{"pairs":{"l1":"r1","l2":"r2","l3":"r3"}}'::jsonb,
      '<p>Tờ giấy là <strong>vật mang tin</strong>, các ký tự/chữ số là <strong>dữ liệu</strong>, còn hiểu biết rút ra (biết có tiết Tin học) là <strong>thông tin</strong>.</p>',
      ARRAY['tin-6', 'kntt', 'keo-tha']
    ) RETURNING id INTO v_q2;

    INSERT INTO public.questions (school_id, pillar, grade_level, question_type, difficulty, prompt_html, options_json, answer_key_json, explanation_html, tags)
    VALUES (
      v_school_id, 'sgk_kntt', 6, 'true_false_group', 'van_dung',
      '<p>Xét các nhận định sau về thông tin, dữ liệu và đơn vị đo dữ liệu (phần Mở rộng):</p>',
      '{"statements":[{"id":"s1","html":"Cùng một dữ liệu nhưng những người khác nhau có thể rút ra thông tin khác nhau."},{"id":"s2","html":"Thông tin chỉ tồn tại dưới dạng văn bản in trên giấy."},{"id":"s3","html":"1 Byte bằng 8 Bit."},{"id":"s4","html":"Đĩa CD, thẻ nhớ USB và tờ báo giấy đều có thể là vật mang tin."}]}'::jsonb,
      '{"answers":{"s1":true,"s2":false,"s3":true,"s4":true}}'::jsonb,
      '<p>Ý (2) sai vì thông tin còn tồn tại dưới dạng âm thanh, hình ảnh, video... Các ý (1), (3), (4) đều đúng.</p>',
      ARRAY['tin-6', 'kntt', 'dung-sai']
    ) RETURNING id INTO v_q3;

    INSERT INTO public.lesson_blocks (school_id, lesson_id, block_type, title, payload_json, question_id, sort_order) VALUES
      (v_school_id, v_l_id, 'rich_text', '1. Phân biệt Thông tin, Dữ liệu và Vật mang tin', '{"html":"<p>Trong cuộc sống hằng ngày, các giác quan giúp con người tiếp nhận thế giới xung quanh:</p><ul><li><strong>Thông tin</strong> là những gì đem lại sự hiểu biết cho con người về thế giới xung quanh và về chính bản thân mình.</li><li><strong>Dữ liệu</strong> là các chữ, số, hình ảnh, âm thanh... được ghi lại để biểu diễn thông tin.</li><li><strong>Vật mang tin</strong> là phương tiện được dùng để lưu trữ và truyền tải thông tin (giấy, bảng đen, thẻ nhớ, đĩa quang...).</li></ul>"}'::jsonb, NULL, 1),
      (v_school_id, v_l_id, 'quick_exercise', 'Kiểm tra nhanh #1 (Trắc nghiệm)', '{"required_for_completion":true,"hint":"Chú ý phân biệt giữa âm thanh nghe thấy và ý nghĩa em hiểu được."}'::jsonb, v_q1, 2),
      (v_school_id, v_l_id, 'quick_exercise', 'Kiểm tra nhanh #2 (Kéo thả ghép cặp)', '{"required_for_completion":true,"hint":"Vật mang tin là đồ vật chứa dữ liệu."}'::jsonb, v_q2, 3),
      (v_school_id, v_l_id, 'callout_enrichment', 'Mở rộng & Nâng cao: Đơn vị đo dữ liệu trong máy tính', '{"variant":"enrichment","heading":"Mở rộng & Nâng cao: Bit và Byte","html":"<p>Trong máy tính, mọi dữ liệu đều được mã hóa thành dãy các chữ số nhị phân $0$ và $1$. Mỗi chữ số nhị phân gọi là <strong>1 Bit</strong>.</p><p>Quy đổi chuẩn: $1\\text{ Byte} = 8\\text{ Bit}$, $1\\text{ KB} = 1024\\text{ Byte}$, $1\\text{ MB} = 1024\\text{ KB}$.</p>"}'::jsonb, NULL, 4),
      (v_school_id, v_l_id, 'quick_exercise', 'Kiểm tra nhanh #3 (Đúng / Sai 4 ý GDPT 2018)', '{"required_for_completion":false,"hint":"Nhớ lại 1 Byte bằng bao nhiêu Bit ở mục Mở rộng nhé!"}'::jsonb, v_q3, 5);

    -- Sample Final Test for Tin học 6
    INSERT INTO public.course_final_tests (school_id, course_id, title, description, pass_percent, time_limit_minutes, is_published)
    VALUES (
      v_school_id, v_c_t6,
      'Bài Test tổng hợp cuối khóa — Tin học 6 (KNTT)',
      'Đạt từ 80% trở lên cùng ≥ 80% tiến độ bài học để tự động nhận Chứng chỉ hoàn thành khóa học.',
      80, 15, true
    )
    ON CONFLICT (course_id) DO UPDATE SET title = EXCLUDED.title
    RETURNING id INTO v_test_id;

    INSERT INTO public.final_test_questions (test_id, question_id, points, sort_order) VALUES
      (v_test_id, v_q1, 2.0, 1),
      (v_test_id, v_q2, 4.0, 2),
      (v_test_id, v_q3, 4.0, 3)
    ON CONFLICT (test_id, question_id) DO NOTHING;
  END IF;

  -- Sample 2: Python Cơ bản — Bài 1
  SELECT id INTO v_m_id FROM public.course_modules WHERE course_id = v_c_py_basic AND sort_order = 1 LIMIT 1;
  IF v_m_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.lessons WHERE course_id = v_c_py_basic AND slug = 'bai-1-lam-quen-python-print-bien') THEN
    INSERT INTO public.lessons (school_id, course_id, module_id, slug, title, summary, estimated_minutes, has_enrichment, completion_rule, xp_reward, sort_order, is_published)
    VALUES (
      v_school_id, v_c_py_basic, v_m_id,
      'bai-1-lam-quen-python-print-bien',
      'Bài 1: Làm quen với Python, Biến & lệnh print()',
      'Viết chương trình Python đầu tiên, khai báo biến số/chuỗi và hiển thị kết quả ra màn hình.',
      20, true, 'manual', 25, 1, true
    ) RETURNING id INTO v_l_id;

    INSERT INTO public.questions (school_id, pillar, grade_level, question_type, difficulty, prompt_html, options_json, answer_key_json, explanation_html, tags)
    VALUES (
      v_school_id, 'python', NULL, 'drag_order', 'thong_hieu',
      '<p>Sắp xếp các dòng lệnh Python sau theo đúng thứ tự để <strong>nhập chiều dài, chiều rộng rồi tính và in diện tích hình chữ nhật</strong>:</p>',
      '{"display_style":"code_lines","items":[{"id":"i1","text":"a = int(input())"},{"id":"i2","text":"b = int(input())"},{"id":"i3","text":"dien_tich = a * b"},{"id":"i4","text":"print(dien_tich)"}]}'::jsonb,
      '{"ordered_ids":["i1","i2","i3","i4"]}'::jsonb,
      '<p>Chương trình phải nhập dữ liệu <code>a</code>, <code>b</code> trước, sau đó tính <code>dien_tich = a * b</code> rồi mới <code>print(dien_tich)</code>.</p>',
      ARRAY['python', 'drag-order']
    ) RETURNING id INTO v_q4;

    INSERT INTO public.questions (school_id, pillar, grade_level, question_type, difficulty, prompt_html, options_json, answer_key_json, explanation_html, tags)
    VALUES (
      v_school_id, 'python', NULL, 'fill_blank', 'nhan_biet',
      '<p>Chọn từ khóa thích hợp điền vào chỗ trống để in câu chào và nhận tên người dùng trong Python:</p>',
      '{"input_mode":"word_bank","template":"ten = {{b1}}(\"Nhập tên của em: \")\n{{b2}}(\"Xin chào\", ten)","word_bank":["input","print","write","read"],"case_sensitive":true}'::jsonb,
      '{"blanks":{"b1":["input"],"b2":["print"]}}'::jsonb,
      '<p>Trong Python, hàm <code>input()</code> dùng để nhập dữ liệu từ bàn phím và <code>print()</code> dùng để in kết quả ra màn hình.</p>',
      ARRAY['python', 'fill-blank']
    ) RETURNING id INTO v_q5;

    INSERT INTO public.lesson_blocks (school_id, lesson_id, block_type, title, payload_json, question_id, sort_order) VALUES
      (v_school_id, v_l_id, 'rich_text', '1. Lệnh print() và Biến trong Python', jsonb_build_object('html', '<p>Python là ngôn ngữ lập trình có cú pháp ngắn gọn, rất gần với tiếng Anh. Để in một thông điệp ra màn hình, ta dùng hàm <code>print()</code>:</p><pre><code>ten = "Minh"' || E'\n' || 'tuoi = 13' || E'\n' || 'print("Xin chào", ten, "- lớp 7")</code></pre>'), NULL, 1),
      (v_school_id, v_l_id, 'python_playground', 'Thực hành nhanh với Python Sandbox', jsonb_build_object('mode', 'standard', 'starter_code', 'ten = "Học sinh N-learning"' || E'\n' || 'print("Xin chào,", ten)' || E'\n' || 'print("2 + 3 * 4 =", 2 + 3 * 4)', 'default_stdin', '', 'readonly', false, 'instructions_html', '<p>Thử thay đổi biến <code>ten</code> thành tên của em rồi bấm Chạy (kích hoạt trình chạy trực tiếp ở Giai đoạn 2).</p>'), NULL, 2),
      (v_school_id, v_l_id, 'quick_exercise', 'Luyện tập sắp xếp dòng code', '{"required_for_completion":true,"hint":"Cần có giá trị a và b trước khi tính tích."}'::jsonb, v_q4, 3),
      (v_school_id, v_l_id, 'quick_exercise', 'Điền hàm nhập – xuất chuẩn Python', '{"required_for_completion":true,"hint":"Chú ý chữ viết thường trong Python."}'::jsonb, v_q5, 4);
  END IF;

  -- Sample 3: AI cho học sinh — Bài 1
  SELECT id INTO v_m_id FROM public.course_modules WHERE course_id = v_c_ai_1 AND sort_order = 1 LIMIT 1;
  IF v_m_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.lessons WHERE course_id = v_c_ai_1 AND slug = 'bai-1-ai-la-gi-va-an-toan-so') THEN
    INSERT INTO public.lessons (school_id, course_id, module_id, slug, title, summary, estimated_minutes, has_enrichment, completion_rule, xp_reward, sort_order, is_published)
    VALUES (
      v_school_id, v_c_ai_1, v_m_id,
      'bai-1-ai-la-gi-va-an-toan-so',
      'Bài 1: Trí tuệ nhân tạo là gì & Nguyên tắc an toàn số',
      'Nhận diện các ứng dụng AI quanh em và 4 quy tắc vàng khi tương tác với AI.',
      15, false, 'manual', 20, 1, true
    ) RETURNING id INTO v_l_id;

    INSERT INTO public.questions (school_id, pillar, grade_level, question_type, difficulty, prompt_html, options_json, answer_key_json, explanation_html, tags)
    VALUES (
      v_school_id, 'ai_for_students', NULL, 'multi_choice', 'thong_hieu',
      '<p>Chọn <strong>TẤT CẢ</strong> các nguyên tắc sử dụng AI an toàn và trung thực dành cho học sinh THCS:</p>',
      '{"choices":[{"id":"a","html":"Không chia sẻ số điện thoại, địa chỉ nhà, mật khẩu vào khung chat AI"},{"id":"b","html":"Luôn kiểm chứng lại số liệu và kiến thức do AI tạo ra vì AI có thể bị ảo giác"},{"id":"c","html":"Sao chép nguyên văn bài làm của AI để nộp thay cho bài tự làm"},{"id":"d","html":"Dùng AI như gia sư gợi ý cách hiểu bài và lập kế hoạch ôn tập"}]}'::jsonb,
      '{"correct_ids":["a","b","d"]}'::jsonb,
      '<p>Học sinh cần bảo vệ dữ liệu cá nhân (a), luôn kiểm chứng thông tin (b) và dùng AI để hỗ trợ hiểu bài thay vì chép hộ (d).</p>',
      ARRAY['ai', 'dao-duc-so']
    ) RETURNING id INTO v_q6;

    INSERT INTO public.lesson_blocks (school_id, lesson_id, block_type, title, payload_json, question_id, sort_order) VALUES
      (v_school_id, v_l_id, 'rich_text', '1. AI học từ dữ liệu như thế nào?', jsonb_build_object('html', '<p><strong>Trí tuệ nhân tạo (AI)</strong> là hệ thống máy tính có khả năng học mẫu từ lượng lớn dữ liệu để dự đoán, nhận diện hình ảnh, dịch ngôn ngữ hoặc hỗ trợ trả lời câu hỏi.</p><p>Tuy nhiên, AI <em>không thực sự hiểu</em> như con người và đôi khi tạo ra câu trả lời nghe rất thuyết phục nhưng lại sai sự thật (gọi là <strong>ảo giác AI — Hallucination</strong>).</p>'), NULL, 1),
      (v_school_id, v_l_id, 'quick_exercise', 'Kiểm tra nhận thức An toàn AI', '{"required_for_completion":true,"hint":"Có 3 lựa chọn đúng trong câu này."}'::jsonb, v_q6, 2),
      (v_school_id, v_l_id, 'prompt_lab', 'Thử nghiệm Phòng lab Prompt', '{"scenario_html":"<p>Em hãy viết một câu lệnh nhờ AI giải thích khái niệm <strong>số nguyên tố</strong> dễ hiểu cho học sinh lớp 6 kèm 2 ví dụ minh họa.</p>","target_criteria":["Nêu rõ đối tượng học sinh lớp 6","Yêu cầu giải thích dễ hiểu","Yêu cầu 2 ví dụ minh họa"],"sample_good_prompt":"Hãy đóng vai giáo viên Toán THCS, giải thích khái niệm số nguyên tố thật dễ hiểu cho học sinh lớp 6 trong khoảng 5 dòng và cho 2 ví dụ cụ thể."}'::jsonb, NULL, 3);
  END IF;

  -- Sample 4: Excel — Bài 1
  SELECT id INTO v_m_id FROM public.course_modules WHERE course_id = v_c_excel AND sort_order = 1 LIMIT 1;
  IF v_m_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.lessons WHERE course_id = v_c_excel AND slug = 'bai-1-bang-diem-lop-ham-sum-average') THEN
    INSERT INTO public.lessons (school_id, course_id, module_id, slug, title, summary, estimated_minutes, has_enrichment, completion_rule, xp_reward, sort_order, is_published)
    VALUES (
      v_school_id, v_c_excel, v_m_id,
      'bai-1-bang-diem-lop-ham-sum-average',
      'Bài 1: Lập bảng điểm lớp & công thức SUM, AVERAGE',
      'Áp dụng công thức tự động tính tổng điểm, điểm trung bình và tìm điểm cao nhất trong Excel.',
      20, false, 'manual', 25, 1, true
    ) RETURNING id INTO v_l_id;

    INSERT INTO public.questions (school_id, pillar, grade_level, question_type, difficulty, prompt_html, options_json, answer_key_json, explanation_html, tags)
    VALUES (
      v_school_id, 'office_skills', NULL, 'fill_blank', 'van_dung',
      '<p>Điền trực tiếp công thức Excel thích hợp để tính tổng điểm từ ô <code>C2</code> đến <code>C5</code> và điểm trung bình từ <code>C2</code> đến <code>C5</code>:</p>',
      '{"input_mode":"type","template":"Tổng điểm: {{b1}} | Điểm trung bình: {{b2}}","word_bank":[],"case_sensitive":false}'::jsonb,
      '{"blanks":{"b1":["=SUM(C2:C5)"],"b2":["=AVERAGE(C2:C5)"]}}'::jsonb,
      '<p>Mọi công thức Excel đều bắt đầu bằng dấu <code>=</code>: dùng <code>=SUM(C2:C5)</code> để tính tổng và <code>=AVERAGE(C2:C5)</code> để tính trung bình cộng.</p>',
      ARRAY['excel', 'cong-thuc']
    ) RETURNING id INTO v_q7;

    INSERT INTO public.questions (school_id, pillar, grade_level, question_type, difficulty, prompt_html, options_json, answer_key_json, explanation_html, tags)
    VALUES (
      v_school_id, 'office_skills', NULL, 'short_answer', 'nhan_biet',
      '<p>Trong Excel, để tìm <strong>điểm cao nhất</strong> trong vùng ô <code>D2:D40</code>, em viết công thức đầy đủ là gì?</p>',
      '{"placeholder":"Ví dụ: =...","case_sensitive":false,"trim_whitespace":true}'::jsonb,
      '{"accepted_values":["=MAX(D2:D40)"]}'::jsonb,
      '<p>Hàm <code>MAX</code> trả về giá trị lớn nhất trong vùng dữ liệu: <code>=MAX(D2:D40)</code>.</p>',
      ARRAY['excel', 'ham-max']
    ) RETURNING id INTO v_q8;

    INSERT INTO public.lesson_blocks (school_id, lesson_id, block_type, title, payload_json, question_id, sort_order) VALUES
      (v_school_id, v_l_id, 'rich_text', '1. Quy tắc viết công thức & 4 hàm thống kê cơ bản', jsonb_build_object('html', '<p>Mọi công thức trong bảng tính Excel đều bắt đầu bằng dấu bằng (<code>=</code>). Bốn hàm thông dụng nhất cho bảng điểm lớp gồm:</p><ul><li><code>=SUM(vùng)</code>: Tính tổng các ô số.</li><li><code>=AVERAGE(vùng)</code>: Tính trung bình cộng.</li><li><code>=MAX(vùng)</code> / <code>=MIN(vùng)</code>: Tìm giá trị lớn nhất / nhỏ nhất.</li></ul>'), NULL, 1),
      (v_school_id, v_l_id, 'quick_exercise', 'Thực hành viết công thức Excel', '{"required_for_completion":true,"hint":"Đừng quên dấu = ở đầu mỗi công thức nhé!"}'::jsonb, v_q7, 2),
      (v_school_id, v_l_id, 'quick_exercise', 'Câu hỏi trả lời ngắn: Hàm tìm điểm cao nhất', '{"required_for_completion":true,"hint":"Tên hàm gồm 3 chữ cái tiếng Anh viết tắt của Maximum."}'::jsonb, v_q8, 3),
      (v_school_id, v_l_id, 'practice_assignment', 'Dự án thực hành: Hoàn thiện file Bảng điểm tổ em (.xlsx)', '{"note":"Khu vực tải file mẫu, nộp bài thực hành và chấm nhận xét sẽ kích hoạt đầy đủ ở Giai đoạn 3."}'::jsonb, NULL, 4);
  END IF;
END $$;
