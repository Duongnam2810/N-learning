-- ============================================================================
-- N-learning — Phase 2: Python Sandbox, Turtle Graphics & Auto-Grader
-- File: 0003_python_sandbox.sql
-- ============================================================================

-- ============================================================================
-- 1. TABLES
-- ============================================================================
CREATE TABLE public.python_practice_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  source_code TEXT NOT NULL DEFAULT '',
  passed_tests INT NOT NULL DEFAULT 0 CHECK (passed_tests >= 0),
  total_tests INT NOT NULL DEFAULT 0 CHECK (total_tests >= 0),
  is_all_passed BOOLEAN NOT NULL DEFAULT false,
  execution_time_ms INT CHECK (execution_time_ms IS NULL OR execution_time_ms >= 0),
  attempts_count INT NOT NULL DEFAULT 1 CHECK (attempts_count > 0),
  first_passed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (student_id, question_id)
);

CREATE TABLE public.python_saved_snippets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
  mode TEXT NOT NULL DEFAULT 'standard' CHECK (mode IN ('standard', 'turtle')),
  source_code TEXT NOT NULL DEFAULT '',
  stdin_text TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_python_runs_student_passed
  ON public.python_practice_runs (student_id, is_all_passed);
CREATE INDEX idx_python_runs_school_question
  ON public.python_practice_runs (school_id, question_id);
CREATE INDEX idx_python_snippets_user_updated
  ON public.python_saved_snippets (user_id, updated_at DESC);

CREATE TRIGGER trg_python_practice_runs_updated_at
  BEFORE UPDATE ON public.python_practice_runs
  FOR EACH ROW EXECUTE FUNCTION app_private.touch_updated_at();

CREATE TRIGGER trg_python_saved_snippets_updated_at
  BEFORE UPDATE ON public.python_saved_snippets
  FOR EACH ROW EXECUTE FUNCTION app_private.touch_updated_at();

-- Enforce max 50 saved snippets per user
CREATE OR REPLACE FUNCTION app_private.enforce_python_snippet_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_count INT;
BEGIN
  SELECT COUNT(*) INTO v_count
    FROM public.python_saved_snippets
   WHERE user_id = NEW.user_id;

  IF v_count >= 50 THEN
    RAISE EXCEPTION 'Em đã đạt giới hạn tối đa 50 chương trình Python đã lưu. Hãy xóa bớt tệp cũ trước khi lưu mới nhé!';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_python_snippets_limit
  BEFORE INSERT ON public.python_saved_snippets
  FOR EACH ROW EXECUTE FUNCTION app_private.enforce_python_snippet_limit();

-- ============================================================================
-- 2. RLS & HARDENED DATA API GRANTS
-- ============================================================================
ALTER TABLE public.python_practice_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.python_saved_snippets ENABLE ROW LEVEL SECURITY;

-- python_practice_runs: student reads own; staff reads school runs; writes go via SECURITY DEFINER RPC
CREATE POLICY python_practice_runs_select ON public.python_practice_runs
  FOR SELECT TO authenticated
  USING (
    student_id = (SELECT auth.uid())
    OR (
      (SELECT app_private.is_teacher_or_admin())
      AND school_id = (SELECT app_private.current_school_id())
    )
  );

-- python_saved_snippets: owner full CRUD
CREATE POLICY python_saved_snippets_select ON public.python_saved_snippets
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY python_saved_snippets_insert ON public.python_saved_snippets
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND school_id = (SELECT app_private.current_school_id())
  );

CREATE POLICY python_saved_snippets_update ON public.python_saved_snippets
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (
    user_id = (SELECT auth.uid())
    AND school_id = (SELECT app_private.current_school_id())
  );

CREATE POLICY python_saved_snippets_delete ON public.python_saved_snippets
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

REVOKE ALL ON public.python_practice_runs, public.python_saved_snippets FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.python_practice_runs, public.python_saved_snippets TO service_role;
GRANT SELECT ON public.python_practice_runs TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.python_saved_snippets TO authenticated;

-- ============================================================================
-- 3. NORMALIZATION HELPER & SECURITY DEFINER RPCs
-- ============================================================================

-- Matches lib/python/normalize.ts deterministically for SHA-256 hidden test verification
CREATE OR REPLACE FUNCTION app_private.normalize_python_output(
  p_raw TEXT,
  p_checker_mode TEXT DEFAULT 'trimmed_lines'
)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public, pg_temp
AS $$
DECLARE
  v_norm TEXT := replace(replace(COALESCE(p_raw, ''), E'\r\n', E'\n'), E'\r', E'\n');
  v_lines TEXT[];
  v_out TEXT[] := '{}';
  v_i INT;
  v_last_non_empty INT := 0;
BEGIN
  IF p_checker_mode = 'exact' THEN
    RETURN v_norm;
  END IF;

  v_lines := string_to_array(v_norm, E'\n');
  IF v_lines IS NULL THEN
    RETURN '';
  END IF;

  FOR v_i IN 1 .. array_length(v_lines, 1) LOOP
    v_lines[v_i] := rtrim(v_lines[v_i], E' \t');
    IF v_lines[v_i] <> '' THEN
      v_last_non_empty := v_i;
    END IF;
  END LOOP;

  IF v_last_non_empty = 0 THEN
    RETURN '';
  END IF;

  FOR v_i IN 1 .. v_last_non_empty LOOP
    v_out := array_append(v_out, v_lines[v_i]);
  END LOOP;

  RETURN array_to_string(v_out, E'\n');
END;
$$;

-- Fetch a python_practice exercise cleanly (hidden test expected_output is SHA-256 hashed!)
CREATE OR REPLACE FUNCTION public.get_python_exercise(p_question_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_school_id UUID;
  v_is_staff BOOLEAN;
  v_q RECORD;
  v_run RECORD;
  v_checker TEXT;
  v_hidden_hashed JSONB := '[]'::jsonb;
  v_ht JSONB;
  v_norm TEXT;
  v_hash TEXT;
  v_allow_sol BOOLEAN;
  v_show_sol BOOLEAN := false;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Chưa đăng nhập';
  END IF;

  SELECT school_id INTO v_school_id
    FROM public.profiles
   WHERE id = v_user_id AND status = 'active';
  IF v_school_id IS NULL THEN
    RAISE EXCEPTION 'Tài khoản không hợp lệ hoặc đang bị khóa';
  END IF;

  v_is_staff := app_private.is_teacher_or_admin();

  SELECT * INTO v_q
    FROM public.questions
   WHERE id = p_question_id
     AND school_id = v_school_id
     AND question_type = 'python_practice'
     AND is_archived = false;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Không tìm thấy bài tập lập trình Python';
  END IF;

  SELECT * INTO v_run
    FROM public.python_practice_runs
   WHERE student_id = v_user_id AND question_id = p_question_id;

  v_checker := COALESCE(v_q.options_json->>'checker_mode', 'trimmed_lines');
  v_allow_sol := COALESCE((v_q.options_json->>'allow_solution_after_pass')::boolean, true);

  IF v_is_staff OR (COALESCE(v_run.is_all_passed, false) AND v_allow_sol) THEN
    v_show_sol := true;
  END IF;

  FOR v_ht IN
    SELECT * FROM jsonb_array_elements(COALESCE(v_q.answer_key_json->'hidden_tests', '[]'::jsonb))
  LOOP
    v_norm := app_private.normalize_python_output(v_ht->>'expected_output', v_checker);
    v_hash := encode(digest(convert_to(v_norm, 'UTF8'), 'sha256'), 'hex');
    v_hidden_hashed := v_hidden_hashed || jsonb_build_array(
      jsonb_build_object(
        'id', COALESCE(v_ht->>'id', 'ht'),
        'stdin', COALESCE(v_ht->>'stdin', ''),
        'expected_sha256', v_hash,
        'checker_mode', v_checker
      )
    );
  END LOOP;

  RETURN jsonb_build_object(
    'question_id', v_q.id,
    'difficulty', v_q.difficulty,
    'prompt_html', v_q.prompt_html,
    'mode', COALESCE(v_q.options_json->>'mode', 'standard'),
    'starter_code', COALESCE(v_q.options_json->>'starter_code', ''),
    'time_limit_ms', COALESCE((v_q.options_json->>'time_limit_ms')::int, 3000),
    'checker_mode', v_checker,
    'allow_solution_after_pass', v_allow_sol,
    'visible_tests', COALESCE(v_q.options_json->'visible_tests', '[]'::jsonb),
    'hidden_tests', v_hidden_hashed,
    'explanation_html', CASE WHEN v_show_sol THEN v_q.explanation_html ELSE NULL END,
    'reference_solution', CASE WHEN v_show_sol THEN v_q.answer_key_json->>'reference_solution' ELSE NULL END,
    'last_run', CASE
      WHEN v_run.id IS NOT NULL THEN jsonb_build_object(
        'source_code', v_run.source_code,
        'passed_tests', v_run.passed_tests,
        'total_tests', v_run.total_tests,
        'is_all_passed', v_run.is_all_passed,
        'attempts_count', v_run.attempts_count,
        'execution_time_ms', v_run.execution_time_ms,
        'first_passed_at', v_run.first_passed_at,
        'updated_at', v_run.updated_at
      )
      ELSE NULL
    END
  );
END;
$$;

-- Record Python test run results & sync lesson_progress when embedded in a lesson block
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
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Chưa đăng nhập';
  END IF;

  SELECT school_id INTO v_school_id
    FROM public.profiles
   WHERE id = v_user_id AND status = 'active';
  IF v_school_id IS NULL THEN
    RAISE EXCEPTION 'Tài khoản không hợp lệ';
  END IF;

  SELECT * INTO v_q
    FROM public.questions
   WHERE id = p_question_id
     AND school_id = v_school_id
     AND question_type = 'python_practice';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Không tìm thấy bài tập lập trình Python';
  END IF;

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

  -- Sync lesson_progress if this python_practice belongs to a quick_exercise block
  IF p_block_id IS NOT NULL THEN
    SELECT lb.lesson_id, l.course_id, l.completion_rule
      INTO v_lesson_id, v_course_id, v_completion_rule
      FROM public.lesson_blocks lb
      JOIN public.lessons l ON l.id = lb.lesson_id
     WHERE lb.id = p_block_id
       AND lb.question_id = p_question_id
       AND lb.school_id = v_school_id;

    IF v_lesson_id IS NOT NULL THEN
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
          'passed', (v_prev_passed OR v_all_passed),
          'last_ratio', ROUND(p_passed_tests::numeric / p_total_tests::numeric, 4),
          'attempts', v_prev_attempts + 1,
          'last_answered_at', now()
        ),
        true
      );

      UPDATE public.lesson_progress
         SET exercises_state_json = v_new_state,
             last_viewed_at = now()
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
    END IF;
  END IF;

  -- Phase 3 Hook: award capped XP when v_all_passed = true

  v_allow_sol := COALESCE((v_q.options_json->>'allow_solution_after_pass')::boolean, true);

  RETURN jsonb_build_object(
    'is_all_passed', v_all_passed,
    'ever_passed', v_run.is_all_passed,
    'passed_tests', p_passed_tests,
    'total_tests', p_total_tests,
    'attempts_count', v_run.attempts_count,
    'lesson_auto_completed', v_auto_completed,
    'reference_solution', CASE WHEN v_run.is_all_passed AND v_allow_sol THEN v_q.answer_key_json->>'reference_solution' ELSE NULL END,
    'explanation_html', CASE WHEN v_run.is_all_passed AND v_allow_sol THEN v_q.explanation_html ELSE NULL END
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_python_exercise(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.record_python_submission(UUID, TEXT, INT, INT, INT, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_python_exercise(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_python_submission(UUID, TEXT, INT, INT, INT, UUID) TO authenticated;

-- ============================================================================
-- 4. SEED SAMPLE PYTHON AUTO-GRADED EXERCISES & TURTLE LESSON (IDEMPOTENT)
-- ============================================================================
DO $$
DECLARE
  v_school_id UUID;
  v_c_py_basic UUID;
  v_c_py_algo UUID;
  v_c_py_turtle UUID;
  v_m_id UUID;
  v_l_id UUID;
  v_q_sum UUID;
  v_q_prime UUID;
BEGIN
  SELECT id INTO v_school_id FROM public.schools ORDER BY created_at ASC LIMIT 1;
  IF v_school_id IS NULL THEN RETURN; END IF;

  SELECT id INTO v_c_py_basic FROM public.courses WHERE school_id = v_school_id AND slug = 'python-co-ban' LIMIT 1;
  SELECT id INTO v_c_py_algo FROM public.courses WHERE school_id = v_school_id AND slug = 'python-thuat-toan-hsg' LIMIT 1;
  SELECT id INTO v_c_py_turtle FROM public.courses WHERE school_id = v_school_id AND slug = 'python-do-hoa-ung-dung' LIMIT 1;

  -- Sample 1: Python Cơ bản — Bài 2: Tính tổng 1..N (auto-graded visible + hidden tests)
  IF v_c_py_basic IS NOT NULL THEN
    SELECT id INTO v_m_id FROM public.course_modules WHERE course_id = v_c_py_basic AND sort_order = 3 LIMIT 1;
    IF v_m_id IS NULL THEN
      SELECT id INTO v_m_id FROM public.course_modules WHERE course_id = v_c_py_basic ORDER BY sort_order ASC LIMIT 1;
    END IF;

    IF v_m_id IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM public.lessons WHERE course_id = v_c_py_basic AND slug = 'bai-2-vong-lap-for-tinh-tong-day-so'
    ) THEN
      INSERT INTO public.lessons (school_id, course_id, module_id, slug, title, summary, estimated_minutes, has_enrichment, completion_rule, xp_reward, sort_order, is_published)
      VALUES (
        v_school_id, v_c_py_basic, v_m_id,
        'bai-2-vong-lap-for-tinh-tong-day-so',
        'Bài 2: Vòng lặp for & Bài tập lập trình chấm Test tự động',
        'Thực hành vòng lặp for và công thức Gauss tính tổng dãy số nguyên dương từ 1 đến N.',
        25, true, 'manual', 30, 2, true
      ) RETURNING id INTO v_l_id;

      INSERT INTO public.questions (school_id, pillar, grade_level, question_type, difficulty, prompt_html, options_json, answer_key_json, explanation_html, tags)
      VALUES (
        v_school_id, 'python', NULL, 'python_practice', 'thong_hieu',
        '<p>Viết chương trình nhập vào một số nguyên dương <strong>n</strong> (1 ≤ n ≤ 10<sup>6</sup>) từ bàn phím và in ra <strong>tổng các số nguyên từ 1 đến n</strong>: $S = 1 + 2 + \dots + n$.</p>',
        jsonb_build_object(
          'mode', 'standard',
          'starter_code', 'n = int(input())' || E'\n' || '# Viết code tính tổng từ 1 đến n và in ra kết quả' || E'\n',
          'time_limit_ms', 3000,
          'checker_mode', 'trimmed_lines',
          'allow_solution_after_pass', true,
          'visible_tests', jsonb_build_array(
            jsonb_build_object('id', 'vt1', 'stdin', E'5\n', 'expected_output', '15', 'note', '1 + 2 + 3 + 4 + 5 = 15'),
            jsonb_build_object('id', 'vt2', 'stdin', E'1\n', 'expected_output', '1', 'note', 'Trường hợp biên n = 1')
          )
        ),
        jsonb_build_object(
          'reference_solution', 'n = int(input())' || E'\n' || 'print(n * (n + 1) // 2)' || E'\n',
          'hidden_tests', jsonb_build_array(
            jsonb_build_object('id', 'ht1', 'stdin', E'100\n', 'expected_output', '5050'),
            jsonb_build_object('id', 'ht2', 'stdin', E'1000\n', 'expected_output', '500500'),
            jsonb_build_object('id', 'ht3', 'stdin', E'100000\n', 'expected_output', '5000050000')
          )
        ),
        '<p>Có thể dùng vòng lặp <code>for i in range(1, n + 1)</code>, hoặc tối ưu độ phức tạp $O(1)$ bằng công thức Gauss: <code>n * (n + 1) // 2</code>.</p>',
        ARRAY['python', 'vong-lap', 'tu-cham']
      ) RETURNING id INTO v_q_sum;

      INSERT INTO public.lesson_blocks (school_id, lesson_id, block_type, title, payload_json, question_id, sort_order) VALUES
        (v_school_id, v_l_id, 'rich_text', '1. Vòng lặp for và hàm range()', jsonb_build_object('html', '<p>Trong Python, vòng lặp <code>for i in range(1, n + 1):</code> duyệt lần lượt các số nguyên từ <code>1</code> đến <code>n</code>. Em có thể thử chạy trực tiếp ở khung bên dưới!</p>'), NULL, 1),
        (v_school_id, v_l_id, 'python_playground', 'Chạy thử vòng lặp for ngay trên trình duyệt', jsonb_build_object('mode', 'standard', 'starter_code', 'tong = 0' || E'\n' || 'for i in range(1, 6):' || E'\n' || '    tong += i' || E'\n' || '    print("Bước", i, "-> tổng =", tong)', 'default_stdin', '', 'readonly', false, 'instructions_html', '<p>Bấm <strong>Chạy code</strong> để xem từng bước cộng dồn giá trị biến <code>tong</code>.</p>'), NULL, 2),
        (v_school_id, v_l_id, 'quick_exercise', 'Bài tập lập trình tự chấm: Tổng dãy số 1..N', '{"required_for_completion":true,"hint":"Đọc n bằng int(input()) rồi dùng vòng lặp for hoặc công thức n * (n + 1) // 2."}'::jsonb, v_q_sum, 3);
    END IF;
  END IF;

  -- Sample 2: Python Thuật toán & HSG — Bài 1: Kiểm tra số nguyên tố
  IF v_c_py_algo IS NOT NULL THEN
    SELECT id INTO v_m_id FROM public.course_modules WHERE course_id = v_c_py_algo ORDER BY sort_order ASC LIMIT 1;
    IF v_m_id IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM public.lessons WHERE course_id = v_c_py_algo AND slug = 'bai-1-kiem-tra-so-nguyen-to-toi-uu'
    ) THEN
      INSERT INTO public.lessons (school_id, course_id, module_id, slug, title, summary, estimated_minutes, has_enrichment, completion_rule, xp_reward, sort_order, is_published)
      VALUES (
        v_school_id, v_c_py_algo, v_m_id,
        'bai-1-kiem-tra-so-nguyen-to-toi-uu',
        'Bài 1: Kiểm tra Số nguyên tố tối ưu O(√N)',
        'Thuật toán kiểm tra số nguyên tố trong thời gian O(√N) — bài toán nền tảng thi HSG Tin học THCS.',
        25, true, 'manual', 35, 1, true
      ) RETURNING id INTO v_l_id;

      INSERT INTO public.questions (school_id, pillar, grade_level, question_type, difficulty, prompt_html, options_json, answer_key_json, explanation_html, tags)
      VALUES (
        v_school_id, 'python', NULL, 'python_practice', 'van_dung',
        '<p>Nhập một số nguyên dương <strong>n</strong> (1 ≤ n ≤ 10<sup>9</sup>). In ra <code>YES</code> nếu <strong>n</strong> là số nguyên tố, ngược lại in <code>NO</code>.</p>',
        jsonb_build_object(
          'mode', 'standard',
          'starter_code', 'import math' || E'\n' || 'n = int(input())' || E'\n' || '# Kiểm tra n có phải số nguyên tố không và in YES hoặc NO' || E'\n',
          'time_limit_ms', 3000,
          'checker_mode', 'trimmed_lines',
          'allow_solution_after_pass', true,
          'visible_tests', jsonb_build_array(
            jsonb_build_object('id', 'vt1', 'stdin', E'7\n', 'expected_output', 'YES', 'note', '7 là số nguyên tố'),
            jsonb_build_object('id', 'vt2', 'stdin', E'1\n', 'expected_output', 'NO', 'note', '1 không phải số nguyên tố'),
            jsonb_build_object('id', 'vt3', 'stdin', E'9\n', 'expected_output', 'NO', 'note', '9 chia hết cho 3')
          )
        ),
        jsonb_build_object(
          'reference_solution', 'import math' || E'\n' || 'n = int(input())' || E'\n' || 'if n < 2:' || E'\n' || '    print("NO")' || E'\n' || 'else:' || E'\n' || '    ok = True' || E'\n' || '    for i in range(2, math.isqrt(n) + 1):' || E'\n' || '        if n % i == 0:' || E'\n' || '            ok = False' || E'\n' || '            break' || E'\n' || '    print("YES" if ok else "NO")' || E'\n',
          'hidden_tests', jsonb_build_array(
            jsonb_build_object('id', 'ht1', 'stdin', E'2\n', 'expected_output', 'YES'),
            jsonb_build_object('id', 'ht2', 'stdin', E'997\n', 'expected_output', 'YES'),
            jsonb_build_object('id', 'ht3', 'stdin', E'1000000007\n', 'expected_output', 'YES'),
            jsonb_build_object('id', 'ht4', 'stdin', E'1000000000\n', 'expected_output', 'NO')
          )
        ),
        '<p>Chỉ cần kiểm tra các ước từ $2$ đến $\lfloor\sqrt{n}\rfloor$ (dùng <code>math.isqrt(n)</code>), nên kể cả $n = 10^9 + 7$ chương trình vẫn chạy tức thì dưới 10ms.</p>',
        ARRAY['python', 'hsg', 'so-nguyen-to']
      ) RETURNING id INTO v_q_prime;

      INSERT INTO public.lesson_blocks (school_id, lesson_id, block_type, title, payload_json, question_id, sort_order) VALUES
        (v_school_id, v_l_id, 'rich_text', '1. Tại sao chỉ cần duyệt tới √n?', jsonb_build_object('html', '<p>Nếu $n = a \times b$ với $a, b > 1$ thì ít nhất một trong hai ước phải nhỏ hơn hoặc bằng $\sqrt{n}$. Vì vậy chỉ cần thử chia từ $2$ đến <code>math.isqrt(n)</code>.</p>'), NULL, 1),
        (v_school_id, v_l_id, 'quick_exercise', 'Thử thách HSG: Kiểm tra số nguyên tố', '{"required_for_completion":true,"hint":"Đừng quên trường hợp n = 1 (NO) và n = 2 (YES). Dùng math.isqrt(n) để không bị quá thời gian với n lớn!"}'::jsonb, v_q_prime, 2);
    END IF;
  END IF;

  -- Sample 3: Python Đồ họa Turtle — Bài 1: Vẽ đa giác & Ngôi sao sắc màu
  IF v_c_py_turtle IS NOT NULL THEN
    SELECT id INTO v_m_id FROM public.course_modules WHERE course_id = v_c_py_turtle ORDER BY sort_order ASC LIMIT 1;
    IF v_m_id IS NOT NULL AND NOT EXISTS (
      SELECT 1 FROM public.lessons WHERE course_id = v_c_py_turtle AND slug = 'bai-1-ve-hinh-va-ngoi-sao-voi-turtle'
    ) THEN
      INSERT INTO public.lessons (school_id, course_id, module_id, slug, title, summary, estimated_minutes, has_enrichment, completion_rule, xp_reward, sort_order, is_published)
      VALUES (
        v_school_id, v_c_py_turtle, v_m_id,
        'bai-1-ve-hinh-va-ngoi-sao-voi-turtle',
        'Bài 1: Vẽ đa giác đều & Ngôi sao sắc màu với Rùa Turtle',
        'Làm quen các lệnh forward, right, color, begin_fill/end_fill vẽ hình trực quan ngay trên trình duyệt.',
        20, false, 'manual', 25, 1, true
      ) RETURNING id INTO v_l_id;

      INSERT INTO public.lesson_blocks (school_id, lesson_id, block_type, title, payload_json, question_id, sort_order) VALUES
        (v_school_id, v_l_id, 'rich_text', '1. Các lệnh điều khiển chú Rùa Turtle', jsonb_build_object('html', '<p>Thư viện <code>turtle</code> giúp em học lập trình qua hình vẽ sinh động:</p><ul><li><code>t.forward(d)</code> / <code>t.backward(d)</code>: Tiến / lùi <code>d</code> bước.</li><li><code>t.right(goc)</code> / <code>t.left(goc)</code>: Xoay phải / trái theo độ.</li><li><code>t.color(vien, to)</code>, <code>t.begin_fill()</code>, <code>t.end_fill()</code>: Đổi màu và tô màu kín hình.</li></ul>'), NULL, 1),
        (v_school_id, v_l_id, 'python_playground', 'Vẽ ngôi sao 5 cánh & bông hoa hình học', jsonb_build_object('mode', 'turtle', 'starter_code', 'import turtle' || E'\n' || 't = turtle.Turtle()' || E'\n' || 't.pensize(3)' || E'\n' || 't.color("#2563eb", "#facc15")' || E'\n' || 't.begin_fill()' || E'\n' || 'for i in range(5):' || E'\n' || '    t.forward(140)' || E'\n' || '    t.right(144)' || E'\n' || 't.end_fill()', 'default_stdin', '', 'readonly', false, 'instructions_html', '<p>Bấm <strong>Chạy code</strong> để xem chú Rùa vẽ ngôi sao vàng viền xanh! Thử đổi góc quay thành <code>60</code> và <code>range(6)</code> để vẽ hình lục giác đều.</p>'), NULL, 2);
    END IF;
  END IF;
END $$;
