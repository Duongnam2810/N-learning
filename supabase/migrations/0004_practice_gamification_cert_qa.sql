-- ============================================================================
-- N-learning — Phase 3: Practice Submissions, Showcase, Gamification,
--                       Certificates (QR) & Lesson Q&A
-- File: 0004_practice_gamification_cert_qa.sql
-- ============================================================================

-- ============================================================================
-- 1. PRACTICE ASSIGNMENTS, SUBMISSIONS & SELF-CHECKS
-- ============================================================================
CREATE TABLE public.practice_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  instructions_html TEXT NOT NULL DEFAULT '',
  allowed_extensions TEXT[] NOT NULL DEFAULT ARRAY['.docx','.xlsx','.pptx','.pdf','.py','.png','.jpg','.jpeg','.webp','.zip'],
  max_file_size_mb SMALLINT NOT NULL DEFAULT 25 CHECK (max_file_size_mb BETWEEN 1 AND 50),
  starter_file_url TEXT,
  starter_file_name TEXT,
  solution_file_url TEXT,
  solution_file_name TEXT,
  rubric_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  xp_reward INT NOT NULL DEFAULT 50 CHECK (xp_reward >= 0),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.practice_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  practice_assignment_id UUID NOT NULL REFERENCES public.practice_assignments(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  class_id_snapshot UUID REFERENCES public.classes(id) ON DELETE SET NULL,
  version_number INT NOT NULL DEFAULT 1 CHECK (version_number > 0),
  file_url TEXT NOT NULL,
  storage_key TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size_bytes BIGINT NOT NULL DEFAULT 0,
  student_note TEXT,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'needs_revision', 'approved')),
  teacher_score NUMERIC(4,2) CHECK (teacher_score IS NULL OR (teacher_score BETWEEN 0 AND 10)),
  teacher_feedback TEXT,
  graded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  graded_at TIMESTAMPTZ,
  is_showcased BOOLEAN NOT NULL DEFAULT false,
  showcase_note TEXT,
  showcased_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (practice_assignment_id, student_id, version_number)
);

CREATE TABLE public.practice_self_checks (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  practice_assignment_id UUID NOT NULL REFERENCES public.practice_assignments(id) ON DELETE CASCADE,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  checked_criteria_ids TEXT[] NOT NULL DEFAULT '{}',
  is_completed BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, practice_assignment_id)
);

-- ============================================================================
-- 2. GAMIFICATION: TITLES, BADGES, XP, ANTI-FARMING CAPS & DAILY QUESTS
-- ============================================================================
CREATE TABLE public.titles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  color_token TEXT NOT NULL DEFAULT 'primary'
    CHECK (color_token IN ('primary', 'success', 'warning', 'info', 'secondary')),
  rule_key TEXT NOT NULL,
  rule_threshold INT NOT NULL DEFAULT 1 CHECK (rule_threshold >= 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  UNIQUE (school_id, code)
);

CREATE TABLE public.user_titles (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title_id UUID NOT NULL REFERENCES public.titles(id) ON DELETE CASCADE,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, title_id)
);

CREATE TABLE public.student_gamification (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  total_xp INT NOT NULL DEFAULT 0 CHECK (total_xp >= 0),
  current_level INT NOT NULL DEFAULT 1 CHECK (current_level >= 1),
  current_streak INT NOT NULL DEFAULT 0 CHECK (current_streak >= 0),
  longest_streak INT NOT NULL DEFAULT 0 CHECK (longest_streak >= 0),
  last_active_date DATE,
  equipped_title_id UUID REFERENCES public.titles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.xp_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  source_type TEXT NOT NULL,
  source_id TEXT NOT NULL,
  xp_amount INT NOT NULL CHECK (xp_amount > 0),
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Internal anti-farming cap table (COMPLETELY REVOKED from anon & authenticated)
CREATE TABLE public.xp_source_caps (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  source_type TEXT NOT NULL,
  source_id TEXT NOT NULL,
  max_xp_awarded INT NOT NULL DEFAULT 0 CHECK (max_xp_awarded >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, source_type, source_id)
);

CREATE TABLE public.badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  icon_name TEXT NOT NULL DEFAULT 'Award',
  rule_key TEXT NOT NULL,
  rule_threshold INT NOT NULL DEFAULT 1 CHECK (rule_threshold >= 1),
  xp_bonus INT NOT NULL DEFAULT 25 CHECK (xp_bonus >= 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  UNIQUE (school_id, code)
);

CREATE TABLE public.user_badges (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  badge_id UUID NOT NULL REFERENCES public.badges(id) ON DELETE CASCADE,
  awarded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, badge_id)
);

CREATE TABLE public.daily_quest_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  title TEXT NOT NULL,
  rule_key TEXT NOT NULL,
  target_count INT NOT NULL DEFAULT 1 CHECK (target_count >= 1),
  xp_reward INT NOT NULL DEFAULT 20 CHECK (xp_reward >= 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  UNIQUE (school_id, code)
);

CREATE TABLE public.user_daily_quests (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  quest_date DATE NOT NULL,
  template_id UUID NOT NULL REFERENCES public.daily_quest_templates(id) ON DELETE CASCADE,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  progress_count INT NOT NULL DEFAULT 0 CHECK (progress_count >= 0),
  is_completed BOOLEAN NOT NULL DEFAULT false,
  completed_at TIMESTAMPTZ,
  PRIMARY KEY (user_id, quest_date, template_id)
);

-- ============================================================================
-- 3. CERTIFICATES & LESSON Q&A
-- ============================================================================
CREATE TABLE public.certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  verification_code TEXT UNIQUE NOT NULL,
  student_full_name TEXT NOT NULL,
  course_title TEXT NOT NULL,
  pillar_name TEXT NOT NULL,
  school_name TEXT NOT NULL,
  issuer_name TEXT NOT NULL,
  completion_percent SMALLINT NOT NULL CHECK (completion_percent BETWEEN 0 AND 100),
  final_test_score NUMERIC(5,2) NOT NULL CHECK (final_test_score BETWEEN 0 AND 100),
  issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, course_id)
);

CREATE TABLE public.lesson_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES public.lesson_comments(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (char_length(btrim(content)) BETWEEN 2 AND 2000),
  is_pinned BOOLEAN NOT NULL DEFAULT false,
  is_hidden BOOLEAN NOT NULL DEFAULT false,
  moderated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enforce max 1-level nesting on lesson_comments & notify parent author on reply
CREATE OR REPLACE FUNCTION app_private.guard_lesson_comments()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_parent RECORD;
  v_author_name TEXT;
  v_lesson_slug TEXT;
  v_course_slug TEXT;
BEGIN
  IF NEW.parent_id IS NOT NULL THEN
    SELECT id, parent_id, user_id, lesson_id INTO v_parent
      FROM public.lesson_comments
     WHERE id = NEW.parent_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Bình luận gốc không tồn tại.';
    END IF;
    IF v_parent.parent_id IS NOT NULL THEN
      RAISE EXCEPTION 'Chỉ hỗ trợ trả lời tối đa 1 cấp dưới câu hỏi gốc.';
    END IF;
    IF v_parent.lesson_id <> NEW.lesson_id THEN
      RAISE EXCEPTION 'Bình luận trả lời không thuộc cùng bài học.';
    END IF;
  END IF;

  IF TG_OP = 'INSERT' AND NEW.parent_id IS NOT NULL AND v_parent.user_id <> NEW.user_id THEN
    SELECT full_name INTO v_author_name FROM public.profiles WHERE id = NEW.user_id;
    SELECT l.slug, c.slug INTO v_lesson_slug, v_course_slug
      FROM public.lessons l JOIN public.courses c ON c.id = l.course_id
     WHERE l.id = NEW.lesson_id;

    INSERT INTO public.user_notifications (school_id, user_id, title, body, category, link_url)
    VALUES (
      NEW.school_id,
      v_parent.user_id,
      COALESCE(v_author_name, 'Ai đó') || ' đã trả lời câu hỏi của bạn',
      LEFT(NEW.content, 160),
      'qa_reply',
      CASE WHEN v_course_slug IS NOT NULL AND v_lesson_slug IS NOT NULL
           THEN '/learn/' || v_course_slug || '/' || v_lesson_slug
           ELSE '/notifications' END
    );
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_lesson_comments_guard
  BEFORE INSERT ON public.lesson_comments
  FOR EACH ROW EXECUTE FUNCTION app_private.guard_lesson_comments();

CREATE TRIGGER trg_practice_assignments_updated_at
  BEFORE UPDATE ON public.practice_assignments
  FOR EACH ROW EXECUTE FUNCTION app_private.touch_updated_at();

CREATE TRIGGER trg_lesson_comments_updated_at
  BEFORE UPDATE ON public.lesson_comments
  FOR EACH ROW EXECUTE FUNCTION app_private.touch_updated_at();

-- ============================================================================
-- 4. INDEXES
-- ============================================================================
CREATE INDEX idx_practice_assignments_lesson ON public.practice_assignments (lesson_id);
CREATE INDEX idx_practice_submissions_school_status ON public.practice_submissions (school_id, status, created_at DESC);
CREATE INDEX idx_practice_submissions_student_pa ON public.practice_submissions (student_id, practice_assignment_id, version_number DESC);
CREATE INDEX idx_practice_submissions_showcased ON public.practice_submissions (school_id, is_showcased, showcased_at DESC) WHERE is_showcased = true;
CREATE INDEX idx_student_gamification_school_xp ON public.student_gamification (school_id, total_xp DESC);
CREATE INDEX idx_xp_transactions_school_created ON public.xp_transactions (school_id, created_at DESC);
CREATE INDEX idx_xp_transactions_user_created ON public.xp_transactions (user_id, created_at DESC);
CREATE INDEX idx_certificates_user ON public.certificates (user_id, issued_at DESC);
CREATE INDEX idx_lesson_comments_lesson ON public.lesson_comments (lesson_id, is_pinned DESC, created_at ASC);
CREATE INDEX idx_lesson_comments_parent ON public.lesson_comments (parent_id) WHERE parent_id IS NOT NULL;

-- ============================================================================
-- 5. RLS POLICIES & HARDENED DATA API GRANTS
-- ============================================================================
ALTER TABLE public.practice_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practice_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practice_self_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.titles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_titles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_gamification ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.xp_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.xp_source_caps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_quest_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_daily_quests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_comments ENABLE ROW LEVEL SECURITY;

-- practice_assignments
CREATE POLICY pa_select ON public.practice_assignments
  FOR SELECT TO authenticated
  USING (school_id = (SELECT app_private.current_school_id()));
CREATE POLICY pa_staff_write ON public.practice_assignments
  FOR ALL TO authenticated
  USING ((SELECT app_private.is_teacher_or_admin()) AND school_id = (SELECT app_private.current_school_id()))
  WITH CHECK ((SELECT app_private.is_teacher_or_admin()) AND school_id = (SELECT app_private.current_school_id()));

-- practice_submissions
CREATE POLICY ps_select ON public.practice_submissions
  FOR SELECT TO authenticated
  USING (
    student_id = (SELECT auth.uid())
    OR (
      (SELECT app_private.is_teacher_or_admin())
      AND school_id = (SELECT app_private.current_school_id())
      AND (
        (SELECT app_private.is_admin())
        OR class_id_snapshot IS NULL
        OR (SELECT app_private.is_teacher_of_class(class_id_snapshot))
      )
    )
  );

-- practice_self_checks
CREATE POLICY psc_self_all ON public.practice_self_checks
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()) AND school_id = (SELECT app_private.current_school_id()));

-- titles, badges, daily_quest_templates
CREATE POLICY titles_select ON public.titles
  FOR SELECT TO authenticated
  USING (school_id = (SELECT app_private.current_school_id()));
CREATE POLICY titles_admin_write ON public.titles
  FOR ALL TO authenticated
  USING ((SELECT app_private.is_admin()) AND school_id = (SELECT app_private.current_school_id()))
  WITH CHECK ((SELECT app_private.is_admin()) AND school_id = (SELECT app_private.current_school_id()));

CREATE POLICY badges_select ON public.badges
  FOR SELECT TO authenticated
  USING (school_id = (SELECT app_private.current_school_id()));
CREATE POLICY badges_admin_write ON public.badges
  FOR ALL TO authenticated
  USING ((SELECT app_private.is_admin()) AND school_id = (SELECT app_private.current_school_id()))
  WITH CHECK ((SELECT app_private.is_admin()) AND school_id = (SELECT app_private.current_school_id()));

CREATE POLICY dqt_select ON public.daily_quest_templates
  FOR SELECT TO authenticated
  USING (school_id = (SELECT app_private.current_school_id()));

-- user_titles, user_badges, student_gamification, xp_transactions, user_daily_quests (read-only for authenticated; written via SECURITY DEFINER RPC)
CREATE POLICY user_titles_select ON public.user_titles
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT app_private.is_teacher_or_admin()));

CREATE POLICY user_badges_select ON public.user_badges
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR (SELECT app_private.is_teacher_or_admin()));

CREATE POLICY student_gamification_select ON public.student_gamification
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR ((SELECT app_private.is_teacher_or_admin()) AND school_id = (SELECT app_private.current_school_id())));

CREATE POLICY xp_transactions_select ON public.xp_transactions
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR ((SELECT app_private.is_teacher_or_admin()) AND school_id = (SELECT app_private.current_school_id())));

CREATE POLICY user_daily_quests_select ON public.user_daily_quests
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- certificates
CREATE POLICY certificates_select ON public.certificates
  FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR ((SELECT app_private.is_teacher_or_admin()) AND school_id = (SELECT app_private.current_school_id()))
  );

-- lesson_comments
CREATE POLICY lesson_comments_select ON public.lesson_comments
  FOR SELECT TO authenticated
  USING (
    school_id = (SELECT app_private.current_school_id())
    AND (is_hidden = false OR (SELECT app_private.is_teacher_or_admin()))
  );
CREATE POLICY lesson_comments_insert ON public.lesson_comments
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND school_id = (SELECT app_private.current_school_id())
    AND is_pinned = false
    AND is_hidden = false
  );
CREATE POLICY lesson_comments_update_staff ON public.lesson_comments
  FOR UPDATE TO authenticated
  USING ((SELECT app_private.is_teacher_or_admin()) AND school_id = (SELECT app_private.current_school_id()))
  WITH CHECK ((SELECT app_private.is_teacher_or_admin()) AND school_id = (SELECT app_private.current_school_id()));
CREATE POLICY lesson_comments_delete_own_or_staff ON public.lesson_comments
  FOR DELETE TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR ((SELECT app_private.is_teacher_or_admin()) AND school_id = (SELECT app_private.current_school_id()))
  );

-- Hardened Data API Grants
REVOKE ALL ON
  public.practice_assignments,
  public.practice_submissions,
  public.practice_self_checks,
  public.titles,
  public.user_titles,
  public.student_gamification,
  public.xp_transactions,
  public.xp_source_caps,
  public.badges,
  public.user_badges,
  public.daily_quest_templates,
  public.user_daily_quests,
  public.certificates,
  public.lesson_comments
FROM PUBLIC, anon, authenticated;

GRANT ALL ON
  public.practice_assignments,
  public.practice_submissions,
  public.practice_self_checks,
  public.titles,
  public.user_titles,
  public.student_gamification,
  public.xp_transactions,
  public.xp_source_caps,
  public.badges,
  public.user_badges,
  public.daily_quest_templates,
  public.user_daily_quests,
  public.certificates,
  public.lesson_comments
TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.practice_assignments,
  public.practice_self_checks,
  public.lesson_comments
TO authenticated;

GRANT SELECT ON
  public.practice_submissions,
  public.titles,
  public.user_titles,
  public.student_gamification,
  public.xp_transactions,
  public.badges,
  public.user_badges,
  public.daily_quest_templates,
  public.user_daily_quests,
  public.certificates
TO authenticated;

-- ============================================================================
-- 6. GAMIFICATION, CERTIFICATE & PRACTICE ENGINE FUNCTIONS
-- ============================================================================

CREATE OR REPLACE FUNCTION app_private.calc_level_from_xp(p_xp INT)
RETURNS INT
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public, pg_temp
AS $$
DECLARE
  v_level INT := 1;
BEGIN
  WHILE (50 * v_level * v_level + 100 * v_level) <= COALESCE(p_xp, 0) LOOP
    v_level := v_level + 1;
    IF v_level >= 100 THEN EXIT; END IF;
  END LOOP;
  RETURN v_level;
END;
$$;

CREATE OR REPLACE FUNCTION app_private.evaluate_badges_and_titles(
  p_user_id UUID,
  p_school_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_lessons_done INT;
  v_python_passed INT;
  v_submissions_approved INT;
  v_certs_earned INT;
  v_streak INT;
  v_total_xp INT;
  v_badge RECORD;
  v_title RECORD;
  v_metric INT;
BEGIN
  SELECT COUNT(*) INTO v_lessons_done
    FROM public.lesson_progress
   WHERE user_id = p_user_id AND is_completed = true;

  SELECT COUNT(*) INTO v_python_passed
    FROM public.python_practice_runs
   WHERE student_id = p_user_id AND is_all_passed = true;

  SELECT COUNT(DISTINCT practice_assignment_id) INTO v_submissions_approved
    FROM public.practice_submissions
   WHERE student_id = p_user_id AND status = 'approved';

  SELECT COUNT(*) INTO v_certs_earned
    FROM public.certificates
   WHERE user_id = p_user_id;

  SELECT COALESCE(longest_streak, 0), COALESCE(total_xp, 0)
    INTO v_streak, v_total_xp
    FROM public.student_gamification
   WHERE user_id = p_user_id;

  -- Evaluate Badges
  FOR v_badge IN
    SELECT * FROM public.badges
     WHERE school_id = p_school_id AND is_active = true
  LOOP
    v_metric := CASE v_badge.rule_key
      WHEN 'lessons_completed' THEN COALESCE(v_lessons_done, 0)
      WHEN 'streak_days' THEN COALESCE(v_streak, 0)
      WHEN 'python_passed' THEN COALESCE(v_python_passed, 0)
      WHEN 'submissions_approved' THEN COALESCE(v_submissions_approved, 0)
      WHEN 'certificates_earned' THEN COALESCE(v_certs_earned, 0)
      WHEN 'total_xp' THEN COALESCE(v_total_xp, 0)
      ELSE 0
    END;

    IF v_metric >= v_badge.rule_threshold THEN
      INSERT INTO public.user_badges (user_id, badge_id)
      VALUES (p_user_id, v_badge.id)
      ON CONFLICT (user_id, badge_id) DO NOTHING;

      IF FOUND THEN
        INSERT INTO public.user_notifications (school_id, user_id, title, body, category, link_url)
        VALUES (
          p_school_id, p_user_id,
          'Mở khóa Huy hiệu mới: ' || v_badge.name,
          COALESCE(v_badge.description, 'Chúc mừng em đã đạt thành tích học tập mới!'),
          'badge',
          '/profile'
        );
      END IF;
    END IF;
  END LOOP;

  -- Evaluate Titles
  FOR v_title IN
    SELECT * FROM public.titles
     WHERE school_id = p_school_id AND is_active = true
  LOOP
    v_metric := CASE v_title.rule_key
      WHEN 'lessons_completed' THEN COALESCE(v_lessons_done, 0)
      WHEN 'streak_days' THEN COALESCE(v_streak, 0)
      WHEN 'python_passed' THEN COALESCE(v_python_passed, 0)
      WHEN 'submissions_approved' THEN COALESCE(v_submissions_approved, 0)
      WHEN 'certificates_earned' THEN COALESCE(v_certs_earned, 0)
      WHEN 'total_xp' THEN COALESCE(v_total_xp, 0)
      ELSE 0
    END;

    IF v_metric >= v_title.rule_threshold THEN
      INSERT INTO public.user_titles (user_id, title_id)
      VALUES (p_user_id, v_title.id)
      ON CONFLICT (user_id, title_id) DO NOTHING;

      IF FOUND THEN
        -- Auto-equip first title if user doesn't have one yet
        UPDATE public.student_gamification
           SET equipped_title_id = COALESCE(equipped_title_id, v_title.id)
         WHERE user_id = p_user_id;
      END IF;
    END IF;
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION app_private.increment_daily_quest(
  p_user_id UUID,
  p_school_id UUID,
  p_rule_key TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_today DATE := (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;
  v_tpl RECORD;
  v_prog RECORD;
BEGIN
  FOR v_tpl IN
    SELECT * FROM public.daily_quest_templates
     WHERE school_id = p_school_id AND rule_key = p_rule_key AND is_active = true
  LOOP
    INSERT INTO public.user_daily_quests (user_id, quest_date, template_id, school_id, progress_count)
    VALUES (p_user_id, v_today, v_tpl.id, p_school_id, 1)
    ON CONFLICT (user_id, quest_date, template_id) DO UPDATE
      SET progress_count = LEAST(v_tpl.target_count, public.user_daily_quests.progress_count + 1)
    RETURNING * INTO v_prog;

    IF NOT v_prog.is_completed AND v_prog.progress_count >= v_tpl.target_count THEN
      UPDATE public.user_daily_quests
         SET is_completed = true, completed_at = now()
       WHERE user_id = p_user_id AND quest_date = v_today AND template_id = v_tpl.id;

      IF v_tpl.xp_reward > 0 THEN
        PERFORM app_private.award_xp_with_cap(
          p_user_id, p_school_id,
          'daily_quest', v_today::text || ':' || v_tpl.code,
          v_tpl.xp_reward,
          'Hoàn thành nhiệm vụ ngày: ' || v_tpl.title
        );
      END IF;
    END IF;
  END LOOP;
END;
$$;

-- Anti-farming high-water-mark XP awarder + UTC+7 streak tracker
CREATE OR REPLACE FUNCTION app_private.award_xp_with_cap(
  p_user_id UUID,
  p_school_id UUID,
  p_source_type TEXT,
  p_source_id TEXT,
  p_target_xp INT,
  p_reason TEXT
)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_prev_max INT := 0;
  v_delta INT := 0;
  v_today DATE := (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date;
  v_gam RECORD;
  v_new_total INT;
  v_new_streak INT;
  v_new_longest INT;
BEGIN
  IF p_target_xp IS NULL OR p_target_xp <= 0 THEN
    RETURN 0;
  END IF;

  INSERT INTO public.xp_source_caps (user_id, source_type, source_id, max_xp_awarded)
  VALUES (p_user_id, p_source_type, p_source_id, 0)
  ON CONFLICT (user_id, source_type, source_id) DO NOTHING;

  SELECT max_xp_awarded INTO v_prev_max
    FROM public.xp_source_caps
   WHERE user_id = p_user_id AND source_type = p_source_type AND source_id = p_source_id
   FOR UPDATE;

  v_delta := GREATEST(0, p_target_xp - COALESCE(v_prev_max, 0));

  -- Always ensure gamification row exists & update streak on active learning
  INSERT INTO public.student_gamification (user_id, school_id)
  VALUES (p_user_id, p_school_id)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT * INTO v_gam FROM public.student_gamification WHERE user_id = p_user_id FOR UPDATE;

  IF v_gam.last_active_date IS NULL THEN
    v_new_streak := 1;
  ELSIF v_gam.last_active_date = v_today THEN
    v_new_streak := GREATEST(1, v_gam.current_streak);
  ELSIF v_gam.last_active_date = (v_today - 1) THEN
    v_new_streak := v_gam.current_streak + 1;
  ELSE
    v_new_streak := 1;
  END IF;
  v_new_longest := GREATEST(v_gam.longest_streak, v_new_streak);

  IF v_delta > 0 THEN
    UPDATE public.xp_source_caps
       SET max_xp_awarded = p_target_xp, updated_at = now()
     WHERE user_id = p_user_id AND source_type = p_source_type AND source_id = p_source_id;

    INSERT INTO public.xp_transactions (school_id, user_id, source_type, source_id, xp_amount, reason)
    VALUES (p_school_id, p_user_id, p_source_type, p_source_id, v_delta, p_reason);

    v_new_total := v_gam.total_xp + v_delta;
  ELSE
    v_new_total := v_gam.total_xp;
  END IF;

  UPDATE public.student_gamification
     SET total_xp = v_new_total,
         current_level = app_private.calc_level_from_xp(v_new_total),
         current_streak = v_new_streak,
         longest_streak = v_new_longest,
         last_active_date = v_today,
         updated_at = now()
   WHERE user_id = p_user_id;

  PERFORM app_private.evaluate_badges_and_titles(p_user_id, p_school_id);
  RETURN v_delta;
END;
$$;

-- Check eligibility (>= cert_min_lesson_percent AND >= cert_min_test_percent) & issue immutable QR certificate
CREATE OR REPLACE FUNCTION app_private.check_and_issue_certificate(
  p_user_id UUID,
  p_course_id UUID
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_existing UUID;
  v_course RECORD;
  v_profile RECORD;
  v_school RECORD;
  v_pillar_name TEXT;
  v_total_lessons INT;
  v_done_lessons INT;
  v_lesson_pct INT;
  v_best_test NUMERIC(5,2);
  v_code TEXT;
  v_new_id UUID;
BEGIN
  SELECT id INTO v_existing
    FROM public.certificates
   WHERE user_id = p_user_id AND course_id = p_course_id;
  IF v_existing IS NOT NULL THEN
    RETURN v_existing;
  END IF;

  SELECT * INTO v_course FROM public.courses WHERE id = p_course_id;
  IF NOT FOUND THEN RETURN NULL; END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = p_user_id;
  IF NOT FOUND OR v_profile.role <> 'student' THEN RETURN NULL; END IF;

  SELECT COUNT(*) INTO v_total_lessons
    FROM public.lessons
   WHERE course_id = p_course_id AND is_published = true;
  IF v_total_lessons = 0 THEN RETURN NULL; END IF;

  SELECT COUNT(*) INTO v_done_lessons
    FROM public.lesson_progress lp
    JOIN public.lessons l ON l.id = lp.lesson_id
   WHERE lp.user_id = p_user_id
     AND lp.course_id = p_course_id
     AND lp.is_completed = true
     AND l.is_published = true;

  v_lesson_pct := ROUND((v_done_lessons::numeric / v_total_lessons::numeric) * 100)::int;

  SELECT COALESCE(MAX(score_percent), 0) INTO v_best_test
    FROM public.test_attempts
   WHERE student_id = p_user_id AND course_id = p_course_id AND status = 'submitted';

  IF v_lesson_pct < v_course.cert_min_lesson_percent OR v_best_test < v_course.cert_min_test_percent THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_school FROM public.schools WHERE id = v_course.school_id;
  SELECT name INTO v_pillar_name FROM public.course_categories WHERE id = v_course.category_id;

  v_code := 'NL-' || to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY') || '-' ||
            upper(substr(md5(p_user_id::text || p_course_id::text || clock_timestamp()::text), 1, 6));

  INSERT INTO public.certificates (
    school_id, user_id, course_id, verification_code,
    student_full_name, course_title, pillar_name, school_name, issuer_name,
    completion_percent, final_test_score
  )
  VALUES (
    v_course.school_id, p_user_id, p_course_id, v_code,
    v_profile.full_name, v_course.title, COALESCE(v_pillar_name, 'Tin học THCS'),
    COALESCE(v_school.name, 'N-learning'),
    COALESCE(v_school.certificate_issuer_name, 'Tổ Tin học — N-learning'),
    v_lesson_pct, v_best_test
  )
  ON CONFLICT (user_id, course_id) DO NOTHING
  RETURNING id INTO v_new_id;

  IF v_new_id IS NOT NULL THEN
    PERFORM app_private.award_xp_with_cap(
      p_user_id, v_course.school_id,
      'course_completion', p_course_id::text,
      v_course.xp_completion_bonus,
      'Hoàn thành khóa học & nhận Chứng chỉ: ' || v_course.title
    );

    INSERT INTO public.user_notifications (school_id, user_id, title, body, category, link_url)
    VALUES (
      v_course.school_id, p_user_id,
      'Chúc mừng! Em đã nhận Chứng chỉ: ' || v_course.title,
      'Mã xác thực QR: ' || v_code || '. Vào trang Hồ sơ để xem và tải bản PDF/PNG.',
      'certificate',
      '/profile'
    );
  END IF;

  RETURN v_new_id;
END;
$$;

-- Restrict internal helpers to service_role only (callable from SECURITY DEFINER RPCs)
REVOKE ALL ON FUNCTION app_private.award_xp_with_cap(UUID, UUID, TEXT, TEXT, INT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION app_private.evaluate_badges_and_titles(UUID, UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION app_private.increment_daily_quest(UUID, UUID, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION app_private.check_and_issue_certificate(UUID, UUID) FROM PUBLIC, anon, authenticated;

-- ============================================================================
-- 7. HOOK GAMIFICATION & CERTIFICATES INTO PHASE 1 & PHASE 2 RPCs
-- ============================================================================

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
  v_xp INT := 0;
  v_cert_id UUID;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Chưa đăng nhập'; END IF;

  SELECT school_id INTO v_school_id FROM public.profiles WHERE id = v_user_id AND status = 'active';
  IF v_school_id IS NULL THEN RAISE EXCEPTION 'Tài khoản không hợp lệ'; END IF;

  SELECT id, course_id, title, completion_rule, xp_reward
    INTO v_lesson
    FROM public.lessons
   WHERE id = p_lesson_id AND school_id = v_school_id AND is_published = true;
  IF NOT FOUND THEN RAISE EXCEPTION 'Không tìm thấy bài học'; END IF;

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

  v_xp := app_private.award_xp_with_cap(
    v_user_id, v_school_id, 'lesson', p_lesson_id::text, v_lesson.xp_reward,
    'Hoàn thành bài học: ' || v_lesson.title
  );
  IF v_xp > 0 THEN
    PERFORM app_private.increment_daily_quest(v_user_id, v_school_id, 'daily_lesson');
  END IF;
  v_cert_id := app_private.check_and_issue_certificate(v_user_id, v_lesson.course_id);

  RETURN jsonb_build_object('completed', true, 'xp_awarded', v_xp, 'certificate_issued', v_cert_id IS NOT NULL);
END;
$$;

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
  v_lesson_title TEXT;
  v_lesson_xp INT;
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
  v_xp INT := 0;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Chưa đăng nhập'; END IF;
  SELECT school_id INTO v_school_id FROM public.profiles WHERE id = v_user_id AND status = 'active';
  IF v_school_id IS NULL THEN RAISE EXCEPTION 'Tài khoản không hợp lệ'; END IF;

  SELECT lb.lesson_id, l.course_id, l.title, l.xp_reward, l.completion_rule
    INTO v_lesson_id, v_course_id, v_lesson_title, v_lesson_xp, v_completion_rule
    FROM public.lesson_blocks lb
    JOIN public.lessons l ON l.id = lb.lesson_id
   WHERE lb.id = p_block_id AND lb.block_type = 'quick_exercise' AND lb.school_id = v_school_id;

  SELECT q.* INTO v_question
    FROM public.lesson_blocks lb
    JOIN public.questions q ON q.id = lb.question_id
   WHERE lb.id = p_block_id AND lb.block_type = 'quick_exercise' AND lb.school_id = v_school_id;

  IF NOT FOUND OR v_lesson_id IS NULL THEN
    RAISE EXCEPTION 'Không tìm thấy bài tập tương tác';
  END IF;

  v_ratio := app_private.grade_question_answer(
    v_question.question_type, v_question.options_json, v_question.answer_key_json, p_answer, 'gdpt_stepped'
  );
  v_is_correct := (v_ratio >= 1.0);

  INSERT INTO public.lesson_progress (user_id, lesson_id, course_id, school_id, last_viewed_at)
  VALUES (v_user_id, v_lesson_id, v_course_id, v_school_id, now())
  ON CONFLICT (user_id, lesson_id) DO UPDATE SET last_viewed_at = now();

  SELECT COALESCE(exercises_state_json, '{}'::jsonb)
    INTO v_prev_state FROM public.lesson_progress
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
     SET exercises_state_json = v_new_state, last_viewed_at = now()
   WHERE user_id = v_user_id AND lesson_id = v_lesson_id;

  IF v_is_correct THEN
    v_xp := app_private.award_xp_with_cap(
      v_user_id, v_school_id, 'quick_exercise', p_block_id::text, 10,
      'Trả lời đúng bài tập nhanh trong bài: ' || v_lesson_title
    );
    IF v_xp > 0 THEN
      PERFORM app_private.increment_daily_quest(v_user_id, v_school_id, 'daily_exercise');
    END IF;
  END IF;

  IF v_completion_rule = 'all_exercises' THEN
    SELECT
      COUNT(*) FILTER (WHERE COALESCE((lb.payload_json->>'required_for_completion')::boolean, true) = true),
      COUNT(*) FILTER (
        WHERE COALESCE((lb.payload_json->>'required_for_completion')::boolean, true) = true
          AND COALESCE((v_new_state->(lb.id::text)->>'passed')::boolean, false) = true
      )
      INTO v_required_total, v_required_passed
      FROM public.lesson_blocks lb
     WHERE lb.lesson_id = v_lesson_id AND lb.block_type = 'quick_exercise' AND lb.question_id IS NOT NULL;

    IF v_required_total > 0 AND v_required_passed >= v_required_total THEN
      UPDATE public.lesson_progress
         SET is_completed = true, completed_at = COALESCE(completed_at, now())
       WHERE user_id = v_user_id AND lesson_id = v_lesson_id;
      v_auto_completed := true;
      PERFORM app_private.award_xp_with_cap(
        v_user_id, v_school_id, 'lesson', v_lesson_id::text, v_lesson_xp,
        'Hoàn thành bài học: ' || v_lesson_title
      );
      PERFORM app_private.check_and_issue_certificate(v_user_id, v_course_id);
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'is_correct', v_is_correct,
    'score_ratio', v_ratio,
    'answer_key_json', CASE WHEN v_is_correct OR (v_prev_attempts + 1) >= 2 THEN v_question.answer_key_json ELSE NULL END,
    'explanation_html', v_question.explanation_html,
    'attempts', v_prev_attempts + 1,
    'lesson_auto_completed', v_auto_completed,
    'xp_awarded', v_xp
  );
END;
$$;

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
  v_xp_target INT := 0;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Chưa đăng nhập'; END IF;

  SELECT * INTO v_attempt
    FROM public.test_attempts
   WHERE id = p_attempt_id AND student_id = v_user_id
   FOR UPDATE;

  IF NOT FOUND THEN RAISE EXCEPTION 'Không tìm thấy lượt làm bài'; END IF;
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
        v_question.question_type, v_question.options_json, v_question.answer_key_json,
        COALESCE(p_answers, '{}'::jsonb)->(v_qid::text), v_test.tf_scoring_mode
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

  IF v_max > 0 THEN v_score_pct := ROUND((v_earned / v_max) * 100.0, 2); END IF;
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

  v_xp_target := ROUND((v_score_pct / 100.0) * v_test.xp_reward)::int;
  IF v_xp_target > 0 THEN
    PERFORM app_private.award_xp_with_cap(
      v_user_id, v_attempt.school_id, 'final_test', v_test.id::text, v_xp_target,
      'Làm Bài Test cuối khóa: ' || v_test.title
    );
  END IF;

  IF v_is_passed THEN
    PERFORM app_private.check_and_issue_certificate(v_user_id, v_attempt.course_id);
  END IF;

  RETURN public.get_test_review(p_attempt_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.record_python_submission(
  p_question_id UUID,
  p_source_code TEXT,
  p_passed_tests INT,
  p_total_tests INT,
  p_execution_time_ms INT DEFAULT NULL,
  p_block_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_school_id UUID;
  v_q RECORD;
  v_all_passed BOOLEAN;
  v_run RECORD;
  v_lesson_id UUID;
  v_course_id UUID;
  v_completion_rule public.lesson_completion_rule;
  v_prev_state JSONB := '{}'::jsonb;
  v_prev_attempts INT := 0;
  v_prev_passed BOOLEAN := false;
  v_new_state JSONB;
  v_required_total INT := 0;
  v_required_passed INT := 0;
  v_auto_completed BOOLEAN := false;
  v_allow_sol BOOLEAN;
  v_xp INT := 0;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Chưa đăng nhập'; END IF;
  SELECT school_id INTO v_school_id FROM public.profiles WHERE id = v_user_id AND status = 'active';
  IF v_school_id IS NULL THEN RAISE EXCEPTION 'Tài khoản không hợp lệ'; END IF;

  SELECT * INTO v_q FROM public.questions
   WHERE id = p_question_id AND school_id = v_school_id AND question_type = 'python_practice';
  IF NOT FOUND THEN RAISE EXCEPTION 'Không tìm thấy bài tập lập trình Python'; END IF;

  IF p_total_tests <= 0 OR p_passed_tests < 0 OR p_passed_tests > p_total_tests THEN
    RAISE EXCEPTION 'Số lượng test case không hợp lệ';
  END IF;

  v_all_passed := (p_passed_tests = p_total_tests);

  INSERT INTO public.python_practice_runs (
    school_id, student_id, question_id, source_code,
    passed_tests, total_tests, is_all_passed, execution_time_ms,
    attempts_count, first_passed_at
  )
  VALUES (
    v_school_id, v_user_id, p_question_id, LEFT(COALESCE(p_source_code, ''), 20000),
    p_passed_tests, p_total_tests, v_all_passed, p_execution_time_ms,
    1, CASE WHEN v_all_passed THEN now() ELSE NULL END
  )
  ON CONFLICT (student_id, question_id) DO UPDATE
    SET source_code = EXCLUDED.source_code,
        passed_tests = GREATEST(public.python_practice_runs.passed_tests, EXCLUDED.passed_tests),
        total_tests = EXCLUDED.total_tests,
        is_all_passed = (public.python_practice_runs.is_all_passed OR EXCLUDED.is_all_passed),
        execution_time_ms = EXCLUDED.execution_time_ms,
        attempts_count = public.python_practice_runs.attempts_count + 1,
        first_passed_at = COALESCE(public.python_practice_runs.first_passed_at, EXCLUDED.first_passed_at),
        updated_at = now()
  RETURNING * INTO v_run;

  IF v_all_passed THEN
    v_xp := app_private.award_xp_with_cap(
      v_user_id, v_school_id, 'python_exercise', p_question_id::text, 30,
      'Vượt qua 100% test case bài lập trình Python'
    );
    IF v_xp > 0 THEN
      PERFORM app_private.increment_daily_quest(v_user_id, v_school_id, 'daily_python');
    END IF;
  END IF;

  IF p_block_id IS NOT NULL THEN
    SELECT lb.lesson_id, l.course_id, l.completion_rule
      INTO v_lesson_id, v_course_id, v_completion_rule
      FROM public.lesson_blocks lb
      JOIN public.lessons l ON l.id = lb.lesson_id
     WHERE lb.id = p_block_id AND lb.question_id = p_question_id AND lb.school_id = v_school_id;

    IF v_lesson_id IS NOT NULL THEN
      INSERT INTO public.lesson_progress (user_id, lesson_id, course_id, school_id, last_viewed_at)
      VALUES (v_user_id, v_lesson_id, v_course_id, v_school_id, now())
      ON CONFLICT (user_id, lesson_id) DO UPDATE SET last_viewed_at = now();

      SELECT COALESCE(exercises_state_json, '{}'::jsonb)
        INTO v_prev_state FROM public.lesson_progress
       WHERE user_id = v_user_id AND lesson_id = v_lesson_id;

      v_prev_attempts := COALESCE((v_prev_state->(p_block_id::text)->>'attempts')::int, 0);
      v_prev_passed := COALESCE((v_prev_state->(p_block_id::text)->>'passed')::boolean, false);

      v_new_state := jsonb_set(
        v_prev_state, ARRAY[p_block_id::text],
        jsonb_build_object(
          'passed', (v_prev_passed OR v_all_passed),
          'last_ratio', ROUND(p_passed_tests::numeric / p_total_tests::numeric, 4),
          'attempts', v_prev_attempts + 1,
          'last_answered_at', now()
        ),
        true
      );

      UPDATE public.lesson_progress
         SET exercises_state_json = v_new_state, last_viewed_at = now()
       WHERE user_id = v_user_id AND lesson_id = v_lesson_id;

      IF v_completion_rule = 'all_exercises' THEN
        SELECT
          COUNT(*) FILTER (WHERE COALESCE((lb.payload_json->>'required_for_completion')::boolean, true) = true),
          COUNT(*) FILTER (
            WHERE COALESCE((lb.payload_json->>'required_for_completion')::boolean, true) = true
              AND COALESCE((v_new_state->(lb.id::text)->>'passed')::boolean, false) = true
          )
          INTO v_required_total, v_required_passed
          FROM public.lesson_blocks lb
         WHERE lb.lesson_id = v_lesson_id AND lb.block_type = 'quick_exercise' AND lb.question_id IS NOT NULL;

        IF v_required_total > 0 AND v_required_passed >= v_required_total THEN
          UPDATE public.lesson_progress
             SET is_completed = true, completed_at = COALESCE(completed_at, now())
           WHERE user_id = v_user_id AND lesson_id = v_lesson_id;
          v_auto_completed := true;
          PERFORM app_private.check_and_issue_certificate(v_user_id, v_course_id);
        END IF;
      END IF;
    END IF;
  END IF;

  v_allow_sol := COALESCE((v_q.options_json->>'allow_solution_after_pass')::boolean, true);

  RETURN jsonb_build_object(
    'is_all_passed', v_all_passed,
    'ever_passed', v_run.is_all_passed,
    'passed_tests', p_passed_tests,
    'total_tests', p_total_tests,
    'attempts_count', v_run.attempts_count,
    'lesson_auto_completed', v_auto_completed,
    'xp_awarded', v_xp,
    'reference_solution', CASE WHEN v_run.is_all_passed AND v_allow_sol THEN v_q.answer_key_json->>'reference_solution' ELSE NULL END,
    'explanation_html', CASE WHEN v_run.is_all_passed AND v_allow_sol THEN v_q.explanation_html ELSE NULL END
  );
END;
$$;

-- ============================================================================
-- 8. NEW PHASE 3 PUBLIC RPCs
-- ============================================================================

-- 8.1 Submit practice product (strictly school students with class_id)
CREATE OR REPLACE FUNCTION public.submit_practice_product(
  p_practice_assignment_id UUID,
  p_file_url TEXT,
  p_storage_key TEXT,
  p_file_name TEXT,
  p_file_size_bytes BIGINT,
  p_student_note TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_profile RECORD;
  v_pa RECORD;
  v_next_version INT;
  v_sub RECORD;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Chưa đăng nhập'; END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_user_id AND status = 'active';
  IF NOT FOUND OR v_profile.role <> 'student' OR v_profile.student_type <> 'school' OR v_profile.class_id IS NULL THEN
    RAISE EXCEPTION 'Chỉ học sinh thuộc lớp của trường mới có thể nộp file chấm điểm. Em hãy nhập Mã lớp ở trang Hồ sơ hoặc tự đối chiếu bằng bài giải mẫu.';
  END IF;

  SELECT * INTO v_pa FROM public.practice_assignments
   WHERE id = p_practice_assignment_id AND school_id = v_profile.school_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Không tìm thấy bài thực hành.'; END IF;

  SELECT COALESCE(MAX(version_number), 0) + 1 INTO v_next_version
    FROM public.practice_submissions
   WHERE practice_assignment_id = p_practice_assignment_id AND student_id = v_user_id;

  INSERT INTO public.practice_submissions (
    school_id, practice_assignment_id, student_id, class_id_snapshot,
    version_number, file_url, storage_key, file_name, file_size_bytes, student_note
  )
  VALUES (
    v_profile.school_id, p_practice_assignment_id, v_user_id, v_profile.class_id,
    v_next_version, p_file_url, p_storage_key, p_file_name, GREATEST(0, COALESCE(p_file_size_bytes, 0)),
    NULLIF(btrim(COALESCE(p_student_note, '')), '')
  )
  RETURNING * INTO v_sub;

  RETURN jsonb_build_object(
    'id', v_sub.id,
    'version_number', v_sub.version_number,
    'status', v_sub.status,
    'created_at', v_sub.created_at
  );
END;
$$;

-- 8.2 Teacher grades a student practice submission
CREATE OR REPLACE FUNCTION public.grade_practice_submission(
  p_submission_id UUID,
  p_status TEXT,
  p_score NUMERIC,
  p_feedback TEXT,
  p_is_showcased BOOLEAN DEFAULT false,
  p_showcase_note TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_staff_id UUID := auth.uid();
  v_school_id UUID;
  v_sub RECORD;
  v_pa RECORD;
  v_xp INT := 0;
BEGIN
  IF v_staff_id IS NULL OR NOT app_private.is_teacher_or_admin() THEN
    RAISE EXCEPTION 'Chỉ giáo viên hoặc quản trị viên mới có quyền chấm bài.';
  END IF;

  v_school_id := app_private.current_school_id();

  SELECT * INTO v_sub FROM public.practice_submissions
   WHERE id = p_submission_id AND school_id = v_school_id
   FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Không tìm thấy bài nộp.'; END IF;

  IF NOT app_private.is_admin()
     AND v_sub.class_id_snapshot IS NOT NULL
     AND NOT app_private.is_teacher_of_class(v_sub.class_id_snapshot) THEN
    RAISE EXCEPTION 'Bạn không phụ trách lớp của học sinh này.';
  END IF;

  IF p_status NOT IN ('approved', 'needs_revision', 'submitted') THEN
    RAISE EXCEPTION 'Trạng thái chấm bài không hợp lệ.';
  END IF;

  SELECT * INTO v_pa FROM public.practice_assignments WHERE id = v_sub.practice_assignment_id;

  UPDATE public.practice_submissions
     SET status = p_status,
         teacher_score = p_score,
         teacher_feedback = NULLIF(btrim(COALESCE(p_feedback, '')), ''),
         graded_by = v_staff_id,
         graded_at = now(),
         is_showcased = (p_status = 'approved' AND COALESCE(p_is_showcased, false)),
         showcase_note = CASE
           WHEN p_status = 'approved' AND COALESCE(p_is_showcased, false)
           THEN NULLIF(btrim(COALESCE(p_showcase_note, '')), '')
           ELSE NULL
         END,
         showcased_at = CASE
           WHEN p_status = 'approved' AND COALESCE(p_is_showcased, false)
           THEN COALESCE(showcased_at, now())
           ELSE NULL
         END
   WHERE id = p_submission_id;

  IF p_status = 'approved' THEN
    v_xp := app_private.award_xp_with_cap(
      v_sub.student_id, v_school_id,
      'practice_submission', v_sub.practice_assignment_id::text,
      COALESCE(v_pa.xp_reward, 50),
      'Bài thực hành đạt chuẩn: ' || COALESCE(v_pa.title, 'Sản phẩm thực hành')
    );
  END IF;

  INSERT INTO public.user_notifications (school_id, user_id, title, body, category, link_url)
  VALUES (
    v_school_id,
    v_sub.student_id,
    CASE WHEN p_status = 'approved'
         THEN 'Bài thực hành đã được duyệt đạt: ' || COALESCE(v_pa.title, '')
         ELSE 'Giáo viên góp ý cần chỉnh sửa: ' || COALESCE(v_pa.title, '') END,
    COALESCE(NULLIF(btrim(COALESCE(p_feedback, '')), ''), 'Vào trang Hồ sơ hoặc bài học để xem chi tiết điểm và nhận xét.'),
    'submission_graded',
    '/profile'
  );

  RETURN jsonb_build_object('ok', true, 'xp_awarded', v_xp);
END;
$$;

-- 8.3 Equip or unequip an unlocked Title
CREATE OR REPLACE FUNCTION public.equip_title(p_title_id UUID DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_school_id UUID;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Chưa đăng nhập'; END IF;
  SELECT school_id INTO v_school_id FROM public.profiles WHERE id = v_user_id AND status = 'active';
  IF v_school_id IS NULL THEN RAISE EXCEPTION 'Tài khoản không hợp lệ'; END IF;

  IF p_title_id IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM public.user_titles WHERE user_id = v_user_id AND title_id = p_title_id) THEN
      RAISE EXCEPTION 'Em chưa mở khóa danh hiệu này.';
    END IF;
  END IF;

  INSERT INTO public.student_gamification (user_id, school_id, equipped_title_id)
  VALUES (v_user_id, v_school_id, p_title_id)
  ON CONFLICT (user_id) DO UPDATE
    SET equipped_title_id = p_title_id, updated_at = now();

  RETURN jsonb_build_object('ok', true, 'equipped_title_id', p_title_id);
END;
$$;

-- 8.4 Multi-scope Leaderboard (class | grade | global) x (week | all_time)
CREATE OR REPLACE FUNCTION public.get_leaderboard(
  p_scope TEXT DEFAULT 'global',
  p_period TEXT DEFAULT 'week',
  p_grade_level SMALLINT DEFAULT NULL,
  p_limit INT DEFAULT 50
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_me RECORD;
  v_week_start TIMESTAMPTZ := date_trunc('week', now() AT TIME ZONE 'Asia/Ho_Chi_Minh') AT TIME ZONE 'Asia/Ho_Chi_Minh';
  v_safe_limit INT := GREATEST(1, LEAST(COALESCE(p_limit, 50), 100));
  v_grade SMALLINT;
  v_entries JSONB;
  v_my_rank JSONB;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Chưa đăng nhập'; END IF;

  SELECT id, school_id, class_id, grade_level, student_type
    INTO v_me
    FROM public.profiles
   WHERE id = v_user_id AND status = 'active';
  IF NOT FOUND THEN RAISE EXCEPTION 'Tài khoản không hợp lệ'; END IF;

  v_grade := COALESCE(p_grade_level, v_me.grade_level, 6);

  WITH ranked AS (
    SELECT
      p.id AS user_id,
      p.full_name,
      p.username,
      p.student_type,
      p.grade_level,
      c.name AS class_name,
      COALESCE(sg.current_level, 1) AS current_level,
      COALESCE(sg.current_streak, 0) AS current_streak,
      t.name AS title_name,
      t.color_token AS title_color,
      CASE
        WHEN p_period = 'week' THEN COALESCE(wx.week_xp, 0)
        ELSE COALESCE(sg.total_xp, 0)
      END AS score_xp,
      ROW_NUMBER() OVER (
        ORDER BY
          (CASE WHEN p_period = 'week' THEN COALESCE(wx.week_xp, 0) ELSE COALESCE(sg.total_xp, 0) END) DESC,
          COALESCE(sg.total_xp, 0) DESC,
          p.created_at ASC
      ) AS rank_pos
    FROM public.profiles p
    LEFT JOIN public.classes c ON c.id = p.class_id
    LEFT JOIN public.student_gamification sg ON sg.user_id = p.id
    LEFT JOIN public.titles t ON t.id = sg.equipped_title_id
    LEFT JOIN (
      SELECT user_id, SUM(xp_amount)::int AS week_xp
        FROM public.xp_transactions
       WHERE created_at >= v_week_start
       GROUP BY user_id
    ) wx ON wx.user_id = p.id
    WHERE p.school_id = v_me.school_id
      AND p.role = 'student'
      AND p.status = 'active'
      AND (
        p_scope = 'global'
        OR (p_scope = 'grade' AND p.grade_level = v_grade)
        OR (p_scope = 'class' AND v_me.class_id IS NOT NULL AND p.class_id = v_me.class_id)
      )
  )
  SELECT
    COALESCE((
      SELECT jsonb_agg(to_jsonb(r) ORDER BY r.rank_pos ASC)
        FROM (SELECT * FROM ranked ORDER BY rank_pos ASC LIMIT v_safe_limit) r
    ), '[]'::jsonb),
    (SELECT to_jsonb(r) FROM ranked r WHERE r.user_id = v_user_id LIMIT 1)
  INTO v_entries, v_my_rank;

  RETURN jsonb_build_object(
    'scope', p_scope,
    'period', p_period,
    'grade_level', v_grade,
    'entries', v_entries,
    'my_rank', v_my_rank
  );
END;
$$;

-- 8.5 Showcase gallery (safe public-to-learners projection)
CREATE OR REPLACE FUNCTION public.get_showcase_items(
  p_pillar TEXT DEFAULT 'all',
  p_limit INT DEFAULT 40
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_school_id UUID;
  v_result JSONB;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Chưa đăng nhập'; END IF;
  SELECT school_id INTO v_school_id FROM public.profiles WHERE id = v_user_id AND status = 'active';
  IF v_school_id IS NULL THEN RAISE EXCEPTION 'Tài khoản không hợp lệ'; END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', ps.id,
        'assignment_title', pa.title,
        'lesson_title', l.title,
        'lesson_slug', l.slug,
        'course_title', cr.title,
        'course_slug', cr.slug,
        'pillar', cat.pillar,
        'pillar_name', cat.name,
        'student_name', p.full_name,
        'class_name', cl.name,
        'grade_level', p.grade_level,
        'title_name', t.name,
        'title_color', t.color_token,
        'file_url', ps.file_url,
        'file_name', ps.file_name,
        'teacher_score', ps.teacher_score,
        'showcase_note', ps.showcase_note,
        'showcased_at', ps.showcased_at
      )
      ORDER BY ps.showcased_at DESC NULLS LAST
    ),
    '[]'::jsonb
  )
  INTO v_result
  FROM public.practice_submissions ps
  JOIN public.practice_assignments pa ON pa.id = ps.practice_assignment_id
  JOIN public.lessons l ON l.id = pa.lesson_id
  JOIN public.courses cr ON cr.id = l.course_id
  JOIN public.course_categories cat ON cat.id = cr.category_id
  JOIN public.profiles p ON p.id = ps.student_id
  LEFT JOIN public.classes cl ON cl.id = ps.class_id_snapshot
  LEFT JOIN public.student_gamification sg ON sg.user_id = p.id
  LEFT JOIN public.titles t ON t.id = sg.equipped_title_id
  WHERE ps.school_id = v_school_id
    AND ps.is_showcased = true
    AND ps.status = 'approved'
    AND (p_pillar = 'all' OR cat.pillar::text = p_pillar);

  RETURN v_result;
END;
$$;

-- 8.6 Public Certificate QR Verification (NO LOGIN REQUIRED, minimal safe fields only)
CREATE OR REPLACE FUNCTION public.verify_certificate(p_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_clean TEXT := upper(btrim(COALESCE(p_code, '')));
  v_cert RECORD;
BEGIN
  IF v_clean = '' THEN
    RETURN jsonb_build_object('valid', false);
  END IF;

  SELECT
    verification_code,
    student_full_name,
    course_title,
    pillar_name,
    school_name,
    issuer_name,
    completion_percent,
    final_test_score,
    issued_at
  INTO v_cert
  FROM public.certificates
  WHERE upper(verification_code) = v_clean
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', false, 'verification_code', v_clean);
  END IF;

  RETURN jsonb_build_object(
    'valid', true,
    'verification_code', v_cert.verification_code,
    'student_full_name', v_cert.student_full_name,
    'course_title', v_cert.course_title,
    'pillar_name', v_cert.pillar_name,
    'school_name', v_cert.school_name,
    'issuer_name', v_cert.issuer_name,
    'completion_percent', v_cert.completion_percent,
    'final_test_score', v_cert.final_test_score,
    'issued_at', v_cert.issued_at
  );
END;
$$;

REVOKE ALL ON FUNCTION public.submit_practice_product(UUID, TEXT, TEXT, TEXT, BIGINT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.grade_practice_submission(UUID, TEXT, NUMERIC, TEXT, BOOLEAN, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.equip_title(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_leaderboard(TEXT, TEXT, SMALLINT, INT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_showcase_items(TEXT, INT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.verify_certificate(TEXT) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.submit_practice_product(UUID, TEXT, TEXT, TEXT, BIGINT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.grade_practice_submission(UUID, TEXT, NUMERIC, TEXT, BOOLEAN, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.equip_title(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_leaderboard(TEXT, TEXT, SMALLINT, INT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_showcase_items(TEXT, INT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_certificate(TEXT) TO anon, authenticated;

-- ============================================================================
-- 9. SEED BADGES, TITLES, DAILY QUESTS & SAMPLE EXCEL PRACTICE ASSIGNMENT
-- ============================================================================
DO $$
DECLARE
  v_school_id UUID;
  v_excel_lesson_id UUID;
  v_pa_id UUID;
BEGIN
  SELECT id INTO v_school_id FROM public.schools ORDER BY created_at ASC LIMIT 1;
  IF v_school_id IS NULL THEN RETURN; END IF;

  -- Badges
  INSERT INTO public.badges (school_id, code, name, description, icon_name, rule_key, rule_threshold, xp_bonus)
  VALUES
    (v_school_id, 'first_lesson', 'Khởi đầu hứng khởi', 'Hoàn thành bài học đầu tiên trên N-learning.', 'BookOpen', 'lessons_completed', 1, 20),
    (v_school_id, 'five_lessons', 'Chăm chỉ tự học', 'Hoàn thành 5 bài học bất kỳ.', 'Sparkles', 'lessons_completed', 5, 40),
    (v_school_id, 'streak_3', 'Chuỗi 3 ngày bền bỉ', 'Duy trì học tập 3 ngày liên tiếp.', 'Flame', 'streak_days', 3, 30),
    (v_school_id, 'streak_7', 'Chiến binh 7 ngày', 'Duy trì học tập 7 ngày liên tiếp.', 'Flame', 'streak_days', 7, 70),
    (v_school_id, 'python_starter', 'Lập trình viên Python nhí', 'Vượt qua 100% test case bài lập trình Python đầu tiên.', 'Code2', 'python_passed', 1, 50),
    (v_school_id, 'office_maker', 'Nghệ nhân Tin học văn phòng', 'Có sản phẩm thực hành đầu tiên được giáo viên duyệt đạt.', 'FileSpreadsheet', 'submissions_approved', 1, 50),
    (v_school_id, 'course_master', 'Chinh phục Khóa học', 'Nhận Chứng chỉ hoàn thành khóa học đầu tiên.', 'Award', 'certificates_earned', 1, 100)
  ON CONFLICT (school_id, code) DO NOTHING;

  -- Equipable Titles (Danh hiệu hiển thị cạnh tên)
  INSERT INTO public.titles (school_id, code, name, description, color_token, rule_key, rule_threshold)
  VALUES
    (v_school_id, 'tan-binh', 'Tân binh Tin học', 'Hoàn thành bài học đầu tiên.', 'secondary', 'lessons_completed', 1),
    (v_school_id, 'nguoi-ben-bi', 'Người bền bỉ', 'Đạt chuỗi 3 ngày học liên tiếp.', 'warning', 'streak_days', 3),
    (v_school_id, 'coder-python', 'Coder Python THCS', 'Giải thành công bài lập trình Python chấm tự động.', 'success', 'python_passed', 1),
    (v_school_id, 'bac-thay-office', 'Bậc thầy Văn phòng', 'Có sản phẩm thực hành được giáo viên duyệt đạt.', 'info', 'submissions_approved', 1),
    (v_school_id, 'chinh-phuc-khoa-hoc', 'Nhà chinh phục', 'Sở hữu ít nhất 1 Chứng chỉ khóa học.', 'primary', 'certificates_earned', 1),
    (v_school_id, 'hoc-gia-nlearning', 'Học giả N-learning', 'Tích lũy từ 500 XP trở lên.', 'primary', 'total_xp', 500)
  ON CONFLICT (school_id, code) DO NOTHING;

  -- Daily Quests
  INSERT INTO public.daily_quest_templates (school_id, code, title, rule_key, target_count, xp_reward)
  VALUES
    (v_school_id, 'daily_lesson', 'Hoàn thành 1 bài học hôm nay', 'daily_lesson', 1, 20),
    (v_school_id, 'daily_exercise', 'Trả lời đúng 3 bài tập nhanh', 'daily_exercise', 3, 25),
    (v_school_id, 'daily_python', 'Giải đúng 1 bài lập trình Python', 'daily_python', 1, 30)
  ON CONFLICT (school_id, code) DO NOTHING;

  -- Wire a real Practice Assignment into Excel Bài 1 if seeded
  SELECT l.id INTO v_excel_lesson_id
    FROM public.lessons l
    JOIN public.courses c ON c.id = l.course_id
   WHERE c.school_id = v_school_id
     AND c.slug = 'excel-bang-tinh-bieu-do'
     AND l.slug = 'bai-1-bang-diem-lop-ham-sum-average'
   LIMIT 1;

  IF v_excel_lesson_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.practice_assignments WHERE lesson_id = v_excel_lesson_id
  ) THEN
    INSERT INTO public.practice_assignments (
      school_id, lesson_id, title, instructions_html, rubric_json, xp_reward
    )
    VALUES (
      v_school_id,
      v_excel_lesson_id,
      'Dự án thực hành: Lập bảng điểm tổ em bằng Excel (.xlsx)',
      '<p>Em hãy tạo một tệp Excel gồm ít nhất 5 bạn trong tổ với các cột: <strong>STT, Họ và tên, Toán, Văn, Tin học, Tổng điểm, Điểm trung bình</strong>. Sử dụng công thức <code>=SUM(...)</code>, <code>=AVERAGE(...)</code> và thêm dòng tìm điểm cao nhất bằng <code>=MAX(...)</code>.</p>',
      '[
        {"id":"c1","title":"Trình bày bảng sạch đẹp, có kẻ khung & tiêu đề in đậm","description":"Các cột căn chỉnh hợp lý, không bị che khuất nội dung.","points":3},
        {"id":"c2","title":"Dùng đúng hàm =SUM() và =AVERAGE()","description":"Không tự tính tay nhập số chết vào ô kết quả.","points":4},
        {"id":"c3","title":"Tìm đúng điểm cao nhất bằng hàm =MAX()","description":"Hiển thị rõ dòng Điểm cao nhất ở cuối bảng.","points":3}
      ]'::jsonb,
      50
    )
    RETURNING id INTO v_pa_id;

    UPDATE public.lesson_blocks
       SET payload_json = jsonb_build_object('practice_assignment_id', v_pa_id::text)
     WHERE lesson_id = v_excel_lesson_id
       AND block_type = 'practice_assignment';
  END IF;
END $$;
