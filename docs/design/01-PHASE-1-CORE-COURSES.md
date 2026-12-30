# 01 — PHASE 1: CORE COURSES, AUTH, BLOCK LMS & INTERACTIVE EXERCISES

> **Mục tiêu giai đoạn**: Tái cấu trúc hoàn toàn `N-learning` thành nền tảng khóa học & học liệu tự học Tin học THCS sạch sẽ từ database đến giao diện, chuẩn hóa URL tiếng Anh, hỗ trợ 4 trụ cột khóa học, đăng ký học sinh tự do + import học sinh trường, trình soạn & hiển thị bài học dạng khối (giữ TipTap + KaTeX + Video + iSpring HTML5 + R2), **7 dạng bài tập tương tác xen kẽ** (4 dạng GDPT 2018 + 3 dạng kéo thả/điền từ), **Bài Test cuối khóa** và khởi tạo sẵn **khung chương trình SGK KNTT 6–9 + bài mẫu cho cả 4 mảng**.
>
> **Phụ thuộc**: Không có (giai đoạn nền tảng). Đọc kèm [00-MASTER-PLAN.md](./00-MASTER-PLAN.md).

---

## 1. Phạm vi (In-Scope & Out-of-Scope)

### Trong phạm vi (In-Scope)
1. **Reset sạch Database Schema**: Thay thế 4 file migration cũ bằng `0001_core_lms_schema.sql` và `0002_core_rls_grants_rpc.sql`.
2. **Dọn dẹp & Chuẩn hóa URL tiếng Anh**: Xóa bỏ toàn bộ route tiếng Việt cũ (`/dang-nhap`, `/doi-mat-khau-lan-dau`, `/hoc-sinh/*`, `/quan-tri/*`) và toàn bộ luồng thi phòng máy cũ (mật khẩu phòng thi, chống chuyển tab, fullscreen, lịch thi lớp, mã đề cố định).
3. **Trang công khai (không cần đăng nhập)**:
   - `/` (Trang chủ giới thiệu 4 trụ cột + thông báo công khai + CTA Đăng nhập/Đăng ký).
   - `/courses` (Danh mục khóa học: lọc 4 trụ cột, khối lớp 6–9, cấp độ, tìm kiếm).
   - `/courses/[courseSlug]` (Giới thiệu khóa học, mục lục Chương → Bài học, điều kiện cấp chứng chỉ; bấm học bất kỳ bài nào → chuyển `/login?next=/learn/[courseSlug]/[lessonSlug]`).
   - `/verify/[code]` (Route chờ/khung sẵn cho Phase 3).
4. **Hệ thống Auth cho 2 nhóm học sinh (`school` & `external`)**:
   - `/login` (đăng nhập bằng `username`, `student_code`, hoặc `contact_email` + mật khẩu).
   - `/register` (đăng ký miễn phí bằng **Tên đăng nhập + Họ tên + Khối lớp 6–9 + Mật khẩu**; **email không bắt buộc**; tùy chọn nhập **Mã lớp (`join_code`)** để gắn ngay vào lớp của trường).
   - `/change-password` (đổi mật khẩu bắt buộc lần đầu cho tài khoản import hoặc đổi tự nguyện).
   - Cho phép học sinh `external` nhập **Mã lớp** sau tại `/profile` để chuyển thành học sinh `school` gắn lớp.
5. **Màn hình học dạng Khối (`/learn/[courseSlug]/[lessonSlug]`)**:
   - Bắt buộc đăng nhập (`proxy.ts` + `requireStudent()`).
   - Sidebar mục lục khóa học: học sinh đã đăng nhập được **tự do chọn học bất kỳ bài nào**, thấy trạng thái đã hoàn thành & phần trăm tiến độ khóa.
   - Hỗ trợ đầy đủ các block Phase 1: `rich_text` (TipTap + KaTeX + `sanitize-html`), `video` (YouTube / R2 MP4), `ispring` (HTML5 ZIP iframe fullscreen), `attachments` (file mẫu tải về + bài giải đối chiếu), `callout_enrichment` (mục **Mở rộng & Nâng cao**), `quick_exercise` (bài tập tương tác xen kẽ ngay trong bài).
   - Hiển thị **placeholder gọn gàng** cho các block sẽ kích hoạt ở Phase sau (`python_playground`, `practice_assignment`, `prompt_lab`, `nocode_ai_lab`).
6. **7 Dạng bài tập tương tác (Mobile + Desktop)**:
   - 4 dạng GDPT 2018: `single_choice`, `multi_choice`, `true_false_group`, `short_answer`.
   - 3 dạng mới: `drag_match` (kéo thả ghép cặp), `drag_order` (kéo thả sắp xếp thứ tự), `fill_blank` (điền từ/công thức vào chỗ trống — chế độ gõ chữ hoặc ngân hàng từ kéo/chạm thả).
   - **Bắt buộc Mobile UX**: Tất cả dạng kéo thả có chế độ **chạm-chọn (tap-to-select & tap-to-place)** và nút lên/xuống (với `drag_order`).
   - Chấm điểm 100% ở phía server qua RPC `SECURITY DEFINER`, không bao giờ lộ `answer_key_json` về client.
7. **Bài Test cuối khóa (`/learn/[courseSlug]/test`)**:
   - Mỗi khóa học có 1 bài Test cuối khóa rút từ ngân hàng câu hỏi (hỗ trợ cả 7 dạng Phase 1).
   - Không có mật khẩu phòng, không chống chuyển tab, không khóa lịch thi lớp; học sinh có thể làm lại để cải thiện điểm, hệ thống lưu điểm cao nhất (`best_score_percent`).
   - Hiển thị thanh trạng thái điều kiện nhận chứng chỉ: **≥ 80% bài học đã hoàn thành** & **≥ 80% điểm Test cuối khóa**.
8. **Khu vực Quản trị Giáo viên (`/admin/*`)**:
   - Nâng cấp toàn bộ `/admin`, `/admin/courses`, `/admin/courses/[courseId]` (trình soạn bài theo khối + giữ nguyên upload iSpring HTML5 ZIP & R2), `/admin/questions` (soạn cả 7 dạng bài tập), `/admin/classes`, `/admin/students` (lọc `school`/`external` + Excel `.xlsx` import), `/admin/announcements`, `/admin/users`, `/admin/school`.
9. **Seed Dữ liệu Khởi tạo**:
   - 4 trụ cột khóa học + khung đầy đủ **4 khóa SGK Tin học 6, 7, 8, 9 (Kết nối tri thức với cuộc sống)** + khung các khóa **Python**, **AI cho học sinh**, **Word / Excel / PowerPoint** + **ít nhất 1 bài học mẫu đầy đủ block & bài tập tương tác cho mỗi trụ cột**.

### Ngoài phạm vi (Chuyển sang Phase 2–4)
- Chạy code Python trên trình duyệt & Turtle Canvas → Phase 2.
- Upload file nộp bài thực hành của học sinh, chấm bài/Showcase, hệ thống XP/Huy hiệu/Danh hiệu/Bảng xếp hạng hoàn chỉnh, xuất Chứng chỉ PDF/QR, Hỏi đáp bài học → Phase 3.
- Cổng AI, Gia sư AI Socratic, Phòng lab Prompt, Tạo mô hình AI không code, AI hỗ trợ giáo viên soạn bài → Phase 4.

---

## 2. Luồng Người dùng (User Flows)

### 2.1 Khách vãng lai → Đăng ký / Đăng nhập → Vào học
1. Khách vào `/` hoặc `/courses` → duyệt 4 trụ cột khóa học → bấm vào khóa học (VD: `/courses/tin-hoc-6-kntt`).
2. Xem mô tả, mục tiêu, tỷ lệ yêu cầu chứng chỉ và danh sách toàn bộ Chương → Bài học.
3. Bấm vào bất kỳ bài học nào (hoặc nút "Bắt đầu học") → `proxy.ts` chuyển sang `/login?next=/learn/tin-hoc-6-kntt/<lessonSlug>`.
4. Nếu chưa có tài khoản → bấm "Đăng ký miễn phí" (`/register?next=...`):
   - Nhập `username` (chữ thường/số/gạch dưới), `full_name`, `grade_level` (6–9), `password`, tùy chọn `contact_email` và tùy chọn `join_code` (mã lớp của thầy/cô).
   - Nếu có `join_code` hợp lệ → gán `student_type = 'school'`, `class_id = class.id`, `grade_level = class.grade_level`.
   - Nếu bỏ trống `join_code` → gán `student_type = 'external'`, `class_id = NULL`.
   - Đăng nhập tự động và chuyển thẳng tới `next` (`/learn/...`) hoặc `/dashboard`.

### 2.2 Học sinh học 1 bài học dạng Khối
1. Mở `/learn/[courseSlug]/[lessonSlug]`.
2. Đọc lần lượt các khối từ trên xuống:
   - `rich_text`: Lý thuyết có công thức KaTeX, hình ảnh, code snippet.
   - `video`: Video YouTube hoặc MP4 trên R2.
   - `ispring`: Bài giảng tương tác iSpring HTML5 nhúng iframe hỗ trợ toàn màn hình.
   - `callout_enrichment`: Hộp nổi bật **"Mở rộng & Nâng cao"** (tích hợp trực tiếp trong bài SGK).
   - `attachments`: Tải file mẫu thực hành / đề bài / file giải mẫu.
   - `quick_exercise`: Trả lời câu hỏi tương tác ngay giữa bài → bấm **"Kiểm tra"** → gọi RPC `check_quick_exercise` → hiển thị Đúng/Sai, giải thích chi tiết (`explanation_html`) và lưu kết quả vào `lesson_progress.exercises_passed_json`.
3. Khi hoàn thành bài: bấm **"Đánh dấu hoàn thành bài học"** (hoặc hệ thống tự đánh dấu nếu bài có `completion_rule = 'all_exercises'` và học sinh đã vượt qua toàn bộ `quick_exercise` trong bài).
4. Học sinh tự do chuyển sang bài bất kỳ trên thanh sidebar hoặc chuyển tới **Bài Test cuối khóa** (`/learn/[courseSlug]/test`).

### 2.3 Giáo viên soạn bài theo Khối & Ngân hàng câu hỏi
1. Vào `/admin/courses` → tạo/chọn khóa học → `/admin/courses/[courseId]`.
2. Tạo Chương (`course_modules`) → tạo Bài học (`lessons`) → mở trình soạn **Block Builder**:
   - Thêm/xóa/kéo sắp xếp thứ tự (hoặc nút lên/xuống) các khối nội dung.
   - Khi thêm khối `quick_exercise`, giáo viên chọn câu hỏi từ Ngân hàng câu hỏi hoặc tạo nhanh ngay trong modal.
   - Khi thêm khối `ispring`, dùng lại component `IspringUploader` hiện có để giải nén `.zip` và tải lên R2.
   - Khi thêm khối `attachments`, tải file mẫu lên R2 và gắn nhãn loại file (`starter_file` | `solution_file` | `reference`).
3. Vào tab **"Bài Test cuối khóa"** trong `/admin/courses/[courseId]` để chọn câu hỏi, cấu hình điểm đạt (mặc định `80%`) và xuất bản.

---

## 3. Thiết kế Cơ sở Dữ liệu sạch (Migrations `0001` & `0002`)

> **Lưu ý reset**: Xóa 4 file migration cũ trong `supabase/migrations/` (`0001_initial_schema.sql` → `0004_data_api_grants.sql`) và tạo mới 2 file bên dưới.

### 3.1 `supabase/migrations/0001_core_lms_schema.sql`

#### Enums (`public`)
- `user_role`: `'student' | 'teacher' | 'admin'`
- `student_type`: `'school' | 'external'`
- `account_status`: `'active' | 'pending' | 'locked'`
- `course_pillar`: `'sgk_kntt' | 'python' | 'ai_for_students' | 'office_skills'`
- `course_level`: `'basic' | 'intermediate' | 'advanced'`
- `lesson_block_type`:
  - Phase 1: `'rich_text' | 'video' | 'ispring' | 'attachments' | 'callout_enrichment' | 'quick_exercise'`
  - Reserved Phase 2–4: `'python_playground' | 'practice_assignment' | 'prompt_lab' | 'nocode_ai_lab'`
- `lesson_completion_rule`: `'manual' | 'all_exercises'`
- `question_type`:
  - Phase 1: `'single_choice' | 'multi_choice' | 'true_false_group' | 'short_answer' | 'drag_match' | 'drag_order' | 'fill_blank'`
  - Reserved Phase 2: `'python_practice'`
- `question_difficulty`: `'nhan_biet' | 'thong_hieu' | 'van_dung' | 'van_dung_cao'`
- `tf_scoring_mode`: `'gdpt_stepped' | 'equal_25'`
- `announcement_scope`: `'public' | 'school' | 'grade' | 'class'`

#### Các bảng chính (`public`)

1. **`schools`**
   - `id UUID PK DEFAULT gen_random_uuid()`
   - `code TEXT UNIQUE NOT NULL` (seed: `'default-school'`)
   - `name TEXT NOT NULL`
   - `platform_name TEXT NOT NULL DEFAULT 'N-learning'`
   - `logo_url TEXT`, `address TEXT`, `contact_email TEXT`
   - `certificate_issuer_name TEXT` (tên đơn vị/giáo viên ký hiển thị trên chứng chỉ)
   - `allow_external_register BOOLEAN NOT NULL DEFAULT true`
   - `settings_json JSONB NOT NULL DEFAULT '{}'::jsonb`
   - `created_at`, `updated_at`

2. **`classes`**
   - `id UUID PK`, `school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE`
   - `name TEXT NOT NULL`, `grade_level SMALLINT NOT NULL CHECK (grade_level BETWEEN 6 AND 9)`
   - `join_code TEXT UNIQUE NOT NULL` (6–8 ký tự in hoa dễ nhập, VD: `6A-K9M2`)
   - `homeroom_teacher_name TEXT`, `school_year TEXT`, `is_active BOOLEAN NOT NULL DEFAULT true`
   - `UNIQUE (school_id, name)`

3. **`profiles`**
   - `id UUID PK REFERENCES auth.users(id) ON DELETE CASCADE`
   - `school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE`
   - `role public.user_role NOT NULL DEFAULT 'student'`
   - `student_type public.student_type` (NULL nếu là `teacher`/`admin`; `'school'` hoặc `'external'` nếu là `student`)
   - `status public.account_status NOT NULL DEFAULT 'active'`
   - `username TEXT NOT NULL`, `auth_email TEXT UNIQUE NOT NULL`
   - `student_code TEXT`, `full_name TEXT NOT NULL`, `avatar_url TEXT`
   - `contact_email TEXT`, `date_of_birth DATE`
   - `class_id UUID REFERENCES classes(id) ON DELETE SET NULL`
   - `grade_level SMALLINT CHECK (grade_level BETWEEN 6 AND 9)`
   - `must_change_password BOOLEAN NOT NULL DEFAULT false`
   - `last_login_at TIMESTAMPTZ`, `created_at`, `updated_at`
   - `UNIQUE (school_id, username)`
   - `UNIQUE (school_id, student_code)` (partial index `WHERE student_code IS NOT NULL`)
   - Trigger `trg_profiles_guard_sensitive`: đồng bộ `grade_level` & `student_type = 'school'` khi gán `class_id`; chặn user không phải admin tự sửa `role, school_id, status, student_type, class_id, username, auth_email, student_code`.

4. **`teacher_classes`**
   - `teacher_id UUID REFERENCES profiles(id) ON DELETE CASCADE`
   - `class_id UUID REFERENCES classes(id) ON DELETE CASCADE`
   - `assigned_at TIMESTAMPTZ DEFAULT now()`, `PK (teacher_id, class_id)`

5. **`course_categories`** (4 trụ cột cố định, có thể tùy biến tiêu đề/mô tả)
   - `id UUID PK`, `school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE`
   - `pillar public.course_pillar NOT NULL`
   - `slug TEXT NOT NULL` (`'sgk-kntt' | 'python' | 'ai-for-students' | 'office-skills'`)
   - `name TEXT NOT NULL`, `short_description TEXT`, `icon_name TEXT`, `sort_order INT NOT NULL DEFAULT 0`
   - `UNIQUE (school_id, slug)`, `UNIQUE (school_id, pillar)`

6. **`courses`**
   - `id UUID PK`, `school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE`
   - `category_id UUID NOT NULL REFERENCES course_categories(id) ON DELETE RESTRICT`
   - `slug TEXT NOT NULL`, `title TEXT NOT NULL`, `subtitle TEXT`, `description_html TEXT`
   - `cover_image_url TEXT`
   - `grade_level SMALLINT CHECK (grade_level BETWEEN 6 AND 9)` *(NULL nếu độc lập khối lớp như Python/AI/Office)*
   - `level public.course_level NOT NULL DEFAULT 'basic'`
   - `track_tag TEXT` *(VD: `'kntt'`, `'python-core'`, `'python-algo'`, `'python-creative'`, `'ai-literacy'`, `'ai-prompt'`, `'ai-nocode'`, `'word'`, `'excel'`, `'powerpoint'`)*
   - `estimated_hours NUMERIC(4,1) DEFAULT 4.0`
   - `cert_min_lesson_percent SMALLINT NOT NULL DEFAULT 80 CHECK (cert_min_lesson_percent BETWEEN 0 AND 100)`
   - `cert_min_test_percent SMALLINT NOT NULL DEFAULT 80 CHECK (cert_min_test_percent BETWEEN 0 AND 100)`
   - `xp_completion_bonus INT NOT NULL DEFAULT 150`
   - `sort_order INT NOT NULL DEFAULT 0`, `is_published BOOLEAN NOT NULL DEFAULT false`
   - `created_by UUID REFERENCES profiles(id) ON DELETE SET NULL`, `created_at`, `updated_at`
   - `UNIQUE (school_id, slug)`

7. **`course_modules`** (Chương / Chủ đề trong khóa học)
   - `id UUID PK`, `school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE`
   - `course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE`
   - `title TEXT NOT NULL`, `description TEXT`, `sort_order INT NOT NULL DEFAULT 0`
   - `is_published BOOLEAN NOT NULL DEFAULT true`, `created_at`, `updated_at`

8. **`lessons`**
   - `id UUID PK`, `school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE`
   - `course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE`
   - `module_id UUID NOT NULL REFERENCES course_modules(id) ON DELETE CASCADE`
   - `slug TEXT NOT NULL`, `title TEXT NOT NULL`, `summary TEXT`
   - `estimated_minutes SMALLINT NOT NULL DEFAULT 15`
   - `has_enrichment BOOLEAN NOT NULL DEFAULT false` *(gắn nhãn nhanh "Có Mở rộng/Nâng cao" trên mục lục)*
   - `completion_rule public.lesson_completion_rule NOT NULL DEFAULT 'manual'`
   - `xp_reward INT NOT NULL DEFAULT 20`
   - `sort_order INT NOT NULL DEFAULT 0`, `is_published BOOLEAN NOT NULL DEFAULT false`
   - `created_by UUID REFERENCES profiles(id) ON DELETE SET NULL`, `created_at`, `updated_at`
   - `UNIQUE (course_id, slug)`

9. **`lesson_blocks`** (Nội dung bài học dạng khối linh hoạt)
   - `id UUID PK`, `school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE`
   - `lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE`
   - `block_type public.lesson_block_type NOT NULL`
   - `title TEXT`
   - `payload_json JSONB NOT NULL DEFAULT '{}'::jsonb` *(tuân thủ nghiêm Hợp đồng JSON mục 4.1)*
   - `question_id UUID REFERENCES questions(id) ON DELETE SET NULL` *(chỉ dùng khi `block_type = 'quick_exercise'`)*
   - `sort_order INT NOT NULL DEFAULT 0`
   - `created_at`, `updated_at`

10. **`lesson_attachments`** (Tài liệu / File mẫu / Bài giải đối chiếu)
    - `id UUID PK`, `school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE`
    - `lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE`
    - `attachment_role TEXT NOT NULL DEFAULT 'reference' CHECK (attachment_role IN ('starter_file', 'solution_file', 'reference'))`
    - `title TEXT NOT NULL`, `file_url TEXT NOT NULL`, `storage_key TEXT NOT NULL`
    - `mime_type TEXT`, `file_size_bytes BIGINT`, `sort_order INT NOT NULL DEFAULT 0`, `created_at`

11. **`lesson_progress`**
    - `user_id UUID REFERENCES profiles(id) ON DELETE CASCADE`
    - `lesson_id UUID REFERENCES lessons(id) ON DELETE CASCADE`
    - `course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE`
    - `school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE`
    - `is_completed BOOLEAN NOT NULL DEFAULT false`, `completed_at TIMESTAMPTZ`
    - `is_bookmarked BOOLEAN NOT NULL DEFAULT false`
    - `exercises_state_json JSONB NOT NULL DEFAULT '{}'::jsonb` *(map `{ [blockId]: { passed: bool, attempts: int, last_answered_at } }`)*
    - `last_viewed_at TIMESTAMPTZ NOT NULL DEFAULT now()`
    - `PK (user_id, lesson_id)`

12. **`questions`** (Ngân hàng câu hỏi — **KHÔNG cấp SELECT cho `student`/`anon`**)
    - `id UUID PK`, `school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE`
    - `pillar public.course_pillar NOT NULL DEFAULT 'sgk_kntt'`
    - `grade_level SMALLINT CHECK (grade_level BETWEEN 6 AND 9)`
    - `question_type public.question_type NOT NULL`
    - `difficulty public.question_difficulty NOT NULL DEFAULT 'thong_hieu'`
    - `prompt_html TEXT NOT NULL`, `prompt_json JSONB`
    - `options_json JSONB NOT NULL DEFAULT '{}'::jsonb` *(Hợp đồng JSON mục 4.2)*
    - `answer_key_json JSONB NOT NULL DEFAULT '{}'::jsonb` *(BÍ MẬT — chỉ staff & RPC đọc)*
    - `explanation_html TEXT`
    - `tags TEXT[] NOT NULL DEFAULT '{}'`
    - `is_archived BOOLEAN NOT NULL DEFAULT false`
    - `created_by UUID REFERENCES profiles(id) ON DELETE SET NULL`, `created_at`, `updated_at`

13. **`course_final_tests`** (1 bài test cuối khóa / khóa học)
    - `id UUID PK`, `school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE`
    - `course_id UUID UNIQUE NOT NULL REFERENCES courses(id) ON DELETE CASCADE`
    - `title TEXT NOT NULL`, `description TEXT`
    - `pass_percent SMALLINT NOT NULL DEFAULT 80 CHECK (pass_percent BETWEEN 1 AND 100)`
    - `time_limit_minutes SMALLINT` *(tùy chọn đồng hồ gợi ý tự kiểm soát, NULL = không giới hạn)*
    - `shuffle_questions BOOLEAN NOT NULL DEFAULT true`
    - `shuffle_options BOOLEAN NOT NULL DEFAULT true`
    - `tf_scoring_mode public.tf_scoring_mode NOT NULL DEFAULT 'gdpt_stepped'`
    - `xp_reward INT NOT NULL DEFAULT 100`
    - `is_published BOOLEAN NOT NULL DEFAULT false`, `created_at`, `updated_at`

14. **`final_test_questions`**
    - `id UUID PK`, `test_id UUID NOT NULL REFERENCES course_final_tests(id) ON DELETE CASCADE`
    - `question_id UUID NOT NULL REFERENCES questions(id) ON DELETE RESTRICT`
    - `points NUMERIC(5,2) NOT NULL DEFAULT 1.0 CHECK (points > 0)`
    - `sort_order INT NOT NULL DEFAULT 0`, `UNIQUE (test_id, question_id)`

15. **`test_attempts`**
    - `id UUID PK`, `school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE`
    - `test_id UUID NOT NULL REFERENCES course_final_tests(id) ON DELETE CASCADE`
    - `course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE`
    - `student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE`
    - `attempt_number INT NOT NULL`, `status TEXT NOT NULL CHECK (status IN ('in_progress', 'submitted'))`
    - `question_snapshot_json JSONB NOT NULL` *(đã cắt sạch `answer_key_json` & `explanation_html`)*
    - `answers_json JSONB NOT NULL DEFAULT '{}'::jsonb`
    - `started_at TIMESTAMPTZ NOT NULL DEFAULT now()`, `submitted_at TIMESTAMPTZ`
    - `earned_points NUMERIC(6,2)`, `max_points NUMERIC(6,2)`, `score_percent NUMERIC(5,2)`
    - `is_passed BOOLEAN NOT NULL DEFAULT false`
    - `UNIQUE (test_id, student_id, attempt_number)`

16. **`attempt_question_results`**
    - `id UUID PK`, `school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE`
    - `attempt_id UUID NOT NULL REFERENCES test_attempts(id) ON DELETE CASCADE`
    - `student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE`
    - `question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE`
    - `earned_points NUMERIC(5,2) NOT NULL`, `max_points NUMERIC(5,2) NOT NULL`, `is_correct BOOLEAN NOT NULL`
    - `created_at TIMESTAMPTZ DEFAULT now()`, `UNIQUE (attempt_id, question_id)`

17. **`announcements`**, **`user_notifications`**, **`audit_logs`**
    - Kế thừa cấu trúc tinh gọn từ thiết kế sẵn có (bỏ cột `related_assignment_id` cũ; `link_url` dùng đường dẫn tiếng Anh `/notifications`, `/learn/...`, `/courses/...`).

### 3.2 `supabase/migrations/0002_core_rls_grants_rpc.sql`

#### Helper `app_private`
- `current_user_role()`, `current_school_id()`, `current_student_class_id()`, `current_student_grade()`, `is_admin()`, `is_teacher_or_admin()`, `is_teacher_of_class(p_class_id)`, `touch_updated_at()`, `guard_profile_sensitive_columns()`.

#### Hardened Data API Grants (BẮT BUỘC)
- `anon`: CHỈ `SELECT` trên `schools`, `course_categories`, `courses` (where `is_published`), `course_modules` (where `is_published`), `lessons` (chỉ cột mục lục qua policy `is_published = true` — **KHÔNG** cấp `SELECT` cho `anon` trên `lesson_blocks`, `lesson_attachments`, `questions`), `announcements` (where `target_scope = 'public' AND is_published`).
  > **Bảo mật "không học thử bài 1" từ tầng Database**: Vì `anon` KHÔNG được `GRANT SELECT` trên `lesson_blocks` và `lesson_attachments`, người chưa đăng nhập không thể xem nội dung bài học ngay cả khi gọi thẳng Supabase API!
- `authenticated`:
  - `SELECT` (RLS-guarded): `schools`, `course_categories`, `courses`, `course_modules`, `lessons`, `lesson_blocks`, `lesson_attachments`, `course_final_tests`, `final_test_questions`, `announcements`, `attempt_question_results`.
  - `SELECT/INSERT/UPDATE` (RLS-guarded own rows): `lesson_progress`, `user_notifications`, `test_attempts` (UPDATE chỉ cho draft `answers_json` khi `status = 'in_progress'`).
  - Staff-only CRUD (RLS-guarded): `classes`, `teacher_classes`, `questions`, `courses`, `course_modules`, `lessons`, `lesson_blocks`, `lesson_attachments`, `course_final_tests`, `final_test_questions`, `announcements`.
  - **CẤM `student` đọc `questions`** — toàn bộ truy vấn câu hỏi của học sinh đi qua RPC `SECURITY DEFINER`.

#### RPCs chính (`SECURITY DEFINER`, `GRANT EXECUTE TO authenticated`)
1. `get_lesson_quick_exercises(p_lesson_id UUID) -> JSONB`: Trả về danh sách câu hỏi cho các block `quick_exercise` của bài học đã **cắt sạch** `answer_key_json` và `explanation_html` (kèm trạng thái đã làm của học sinh).
2. `check_quick_exercise(p_block_id UUID, p_answer JSONB) -> JSONB`: Chấm điểm phía server cho tất cả 7 dạng bài tập Phase 1; trả về `{ is_correct, score_ratio, correct_answer_preview, explanation_html, lesson_auto_completed }`; cập nhật `lesson_progress.exercises_state_json`.
3. `complete_lesson(p_lesson_id UUID) -> JSONB`: Đánh dấu hoàn thành bài học (kiểm tra `completion_rule = 'all_exercises'` nếu có); hook gọi cộng XP sẽ được nối ở Phase 3.
4. `start_final_test(p_course_id UUID) -> JSONB`: Tạo hoặc tiếp tục `test_attempts` đang dở, snapshot danh sách câu hỏi (đã xáo trộn & bỏ đáp án).
5. `submit_final_test(p_attempt_id UUID, p_answers JSONB) -> JSONB`: Chấm toàn bộ 7 dạng bài tập phía server, tính `score_percent`, cập nhật `is_passed` (`>= pass_percent`), lưu `attempt_question_results`, trả về kết quả chi tiết kèm giải thích.
6. `get_test_review(p_attempt_id UUID) -> JSONB`: Trả về bài làm + đáp án đúng + giải thích sau khi đã nộp bài.
7. `join_class_by_code(p_join_code TEXT) -> JSONB`: Cho học sinh `external` (hoặc đổi lớp nếu được phép) nhập `join_code` hợp lệ để gắn vào lớp của trường (`student_type = 'school'`, `class_id`, `grade_level`).

---

## 4. Hợp đồng Dữ liệu JSON Chuẩn (Canonical JSON Contracts)

> **Bắt buộc**: Mọi component Frontend, Server Action, Zod schema (`lib/schemas/lms.ts`) và AI generator (Phase 4) phải tuân thủ chính xác các cấu trúc JSON này.

### 4.1 Hợp đồng `lesson_blocks.payload_json`

```ts
// 1. rich_text
{
  "html": "<p>Nội dung có thể chứa công thức $a^2 + b^2 = c^2$</p>",
  "tiptap_json": { /* ProseMirror doc JSON */ }
}

// 2. video
{
  "provider": "youtube" | "r2",
  "url": "https://www.youtube.com/watch?v=...",
  "caption": "Video minh họa bài học",
  "duration_seconds": 320
}

// 3. ispring (giữ nguyên cơ chế fflate -> R2)
{
  "entry_url": "https://r2.example.com/schools/.../ispring/isp_.../index.html",
  "storage_prefix": "schools/.../ispring/isp_...",
  "caption": "Bài giảng tương tác iSpring"
}

// 4. attachments (tham chiếu hoặc inline metadata file từ lesson_attachments)
{
  "description": "Tải file mẫu thực hành bên dưới, làm theo hướng dẫn rồi đối chiếu bài giải.",
  "attachment_ids": ["uuid-1", "uuid-2"]
}

// 5. callout_enrichment (Mục Mở rộng & Nâng cao trong SGK KNTT hoặc mẹo hay)
{
  "variant": "enrichment" | "tip" | "warning" | "note",
  "heading": "Mở rộng & Nâng cao: Biểu diễn số nhị phân âm",
  "html": "<p>...</p>"
}

// 6. quick_exercise (câu hỏi lưu ở bảng questions qua lesson_blocks.question_id)
{
  "required_for_completion": true,
  "hint": "Gợi ý ngắn nếu học sinh làm sai lần đầu"
}

// 7. python_playground (Placeholder ở Phase 1, kích hoạt ở Phase 2)
{
  "mode": "standard" | "turtle",
  "starter_code": "print('Xin chào N-learning!')",
  "default_stdin": "",
  "readonly": false,
  "instructions_html": "<p>Thử sửa câu chào thành tên của em rồi bấm Chạy.</p>"
}

// 8. practice_assignment (Placeholder ở Phase 1, kích hoạt ở Phase 3)
{
  "practice_assignment_id": "uuid"
}

// 9. prompt_lab (Placeholder ở Phase 1, kích hoạt ở Phase 4)
{
  "scenario_html": "<p>Tình huống viết prompt...</p>",
  "target_criteria": ["Nêu rõ vai trò", "Có ngữ cảnh lớp 7", "Định dạng đầu ra rõ ràng"],
  "sample_good_prompt": "..."
}

// 10. nocode_ai_lab (Placeholder ở Phase 1, kích hoạt ở Phase 4)
{
  "lab_mode": "image_classifier" | "audio_classifier",
  "default_classes": ["Nhãn 1", "Nhãn 2"],
  "instructions_html": "<p>Thu thập ít nhất 10 ảnh mỗi nhãn rồi bấm Huấn luyện.</p>"
}
```

### 4.2 Hợp đồng `questions.options_json`, `answer_key_json` & `student_answer` (8 dạng bài tập)

#### (1) `single_choice`
- `options_json`: `{ "choices": [{ "id": "a", "html": "RAM" }, { "id": "b", "html": "ROM" }] }`
- `answer_key_json`: `{ "correct_id": "a" }`
- `student_answer`: `{ "selected_id": "a" }`

#### (2) `multi_choice`
- `options_json`: `{ "choices": [{ "id": "a", "html": "..." }, { "id": "b", "html": "..." }] }`
- `answer_key_json`: `{ "correct_ids": ["a", "c"] }`
- `student_answer`: `{ "selected_ids": ["a", "c"] }` (so khớp tập hợp chính xác)

#### (3) `true_false_group` (4 ý Đúng/Sai chuẩn GDPT 2018)
- `options_json`: `{ "statements": [{ "id": "s1", "html": "..." }, { "id": "s2", "html": "..." }, { "id": "s3", "html": "..." }, { "id": "s4", "html": "..." }] }`
- `answer_key_json`: `{ "answers": { "s1": true, "s2": false, "s3": true, "s4": false } }`
- `student_answer`: `{ "answers": { "s1": true, "s2": false, "s3": true, "s4": false } }`
- **Quy tắc chấm**: `gdpt_stepped` (đúng 1 ý = `0.10`, 2 ý = `0.25`, 3 ý = `0.50`, 4 ý = `1.00`) hoặc `equal_25` (mỗi ý `0.25`).

#### (4) `short_answer`
- `options_json`: `{ "placeholder": "Nhập kết quả...", "case_sensitive": false, "trim_whitespace": true }`
- `answer_key_json`: `{ "accepted_values": ["=SUM(A1:A10)", "SUM(A1:A10)"] }`
- `student_answer`: `{ "text": "=sum(a1:a10)" }`

#### (5) `drag_match` (Kéo thả ghép cặp — hỗ trợ chạm-chọn Mobile)
- `options_json`:
  ```json
  {
    "left_items": [
      { "id": "l1", "text": "Hàm SUM()" },
      { "id": "l2", "text": "Hàm AVERAGE()" },
      { "id": "l3", "text": "Hàm MAX()" }
    ],
    "right_items": [
      { "id": "r1", "text": "Tính tổng các ô số" },
      { "id": "r2", "text": "Tính giá trị trung bình" },
      { "id": "r3", "text": "Tìm giá trị lớn nhất" }
    ]
  }
  ```
- `answer_key_json`: `{ "pairs": { "l1": "r1", "l2": "r2", "l3": "r3" } }`
- `student_answer`: `{ "pairs": { "l1": "r1", "l2": "r2", "l3": "r3" } }`
- **UX**: Cột phải luôn xáo trộn khi hiển thị. Trên desktop cho kéo từ phải thả vào ô bên trái; trên mobile (và desktop) bấm chọn 1 thẻ bên phải rồi bấm vào ô bên trái để ghép. Chấm theo tỷ lệ cặp đúng (`matched / total`).

#### (6) `drag_order` (Kéo thả sắp xếp thứ tự — thuật toán / bước thao tác / dòng code Parsons)
- `options_json`:
  ```json
  {
    "display_style": "steps" | "code_lines",
    "items": [
      { "id": "i1", "text": "Nhập chiều dài a và chiều rộng b" },
      { "id": "i2", "text": "Tính chu_vi = (a + b) * 2" },
      { "id": "i3", "text": "In chu_vi ra màn hình" }
    ]
  }
  ```
- `answer_key_json`: `{ "ordered_ids": ["i1", "i2", "i3"] }`
- `student_answer`: `{ "ordered_ids": ["i1", "i2", "i3"] }`
- **UX**: Hiển thị danh sách đã xáo trộn; hỗ trợ kéo thả reorder + nút mũi tên `↑` / `↓` (bắt buộc cho điện thoại và bàn phím accessibility). Đúng hoàn toàn khi trùng khớp thứ tự `ordered_ids`.

#### (7) `fill_blank` (Điền từ / điền công thức vào chỗ trống — gõ chữ hoặc chọn từ)
- `options_json`:
  ```json
  {
    "input_mode": "type" | "word_bank",
    "template": "Để tính tổng từ ô A1 đến A5 trong Excel, ta viết công thức {{b1}} và nhấn phím {{b2}}.",
    "word_bank": ["=SUM(A1:A5)", "=AVG(A1:A5)", "Enter", "Esc"],
    "case_sensitive": false
  }
  ```
- `answer_key_json`:
  ```json
  {
    "blanks": {
      "b1": ["=SUM(A1:A5)", "=SUM(A1:a5)"],
      "b2": ["Enter"]
    }
  }
  ```
- `student_answer`: `{ "blanks": { "b1": "=SUM(A1:A5)", "b2": "Enter" } }`
- **UX**: Parser tách token `{{b1}}`, `{{b2}}`... Nếu `input_mode = "type"` → render `<input>` inline gọn gàng; nếu `input_mode = "word_bank"` → hiển thị kho thẻ từ bên dưới cho kéo thả HOẶC chạm-chọn ô trống rồi chạm từ muốn điền. Chấm theo tỷ lệ chỗ trống đúng.

#### (8) `python_practice` (Khai báo enum ở Phase 1, đặc tả chi tiết ở [02-PHASE-2-PYTHON-SANDBOX.md](./02-PHASE-2-PYTHON-SANDBOX.md)).

---

## 5. Danh sách Route, API & Component Chính

### 5.1 Routes mới cần tạo & Routes cũ cần xóa
- **Xóa**: `app/(auth)/dang-nhap`, `app/(auth)/doi-mat-khau-lan-dau`, `app/(student)/hoc-sinh`, `app/(admin)/quan-tri`.
- **Cập nhật `proxy.ts`**:
  - `PROTECTED_PREFIXES = ["/dashboard", "/learn", "/sandbox", "/leaderboard", "/showcase", "/profile", "/notifications", "/admin", "/change-password"]`
  - Unauthenticated → redirect `/login?next=<pathname>`.
- **Tạo mới**:
  - Public: `app/page.tsx`, `app/courses/page.tsx`, `app/courses/[courseSlug]/page.tsx`, `app/verify/[code]/page.tsx` (placeholder sạch cho Phase 3).
  - Auth: `app/(auth)/login/`, `app/(auth)/register/`, `app/(auth)/change-password/`.
  - Student: `app/(student)/layout.tsx`, `app/(student)/dashboard/page.tsx`, `app/(student)/learn/[courseSlug]/[lessonSlug]/page.tsx`, `app/(student)/learn/[courseSlug]/test/page.tsx`, `app/(student)/profile/page.tsx`, `app/(student)/notifications/page.tsx`.
  - Admin: `app/(admin)/admin/page.tsx`, `courses/page.tsx`, `courses/[courseId]/page.tsx`, `questions/page.tsx`, `classes/page.tsx`, `students/page.tsx`, `announcements/page.tsx`, `users/page.tsx`, `school/page.tsx`.

### 5.2 Component lõi cần xây dựng
- `components/courses/course-card.tsx`, `course-catalog-filters.tsx`, `course-syllabus.tsx`
- `components/learn/lesson-sidebar.tsx`, `lesson-block-renderer.tsx`, `callout-enrichment-block.tsx`, `ispring-frame.tsx`, `attachments-block.tsx`
- `components/exercises/exercise-runner.tsx` (wrapper chấm RPC cho 7 dạng):
  - `single-choice-question.tsx`, `multi-choice-question.tsx`, `true-false-question.tsx`, `short-answer-question.tsx`
  - `drag-match-question.tsx` (Drag + Tap-to-pair)
  - `drag-order-question.tsx` (Drag + Up/Down buttons)
  - `fill-blank-question.tsx` (Type + Word-bank tap/drag)
- `components/admin/lesson-block-builder.tsx` (thêm/sửa/xóa/di chuyển các khối + giữ `RichTextEditor` & `IspringUploader`)
- `components/admin/question-form-dialog.tsx` (form soạn & xem trước cả 7 dạng bài tập)
- `lib/schemas/lms.ts` (toàn bộ Zod schemas khớp Hợp đồng JSON mục 4)

---

## 6. Khung Seed Khởi tạo (4 Trụ cột & SGK KNTT 6–9)

Migration `0002` (hoặc script `scripts/seed-curriculum.mjs` chạy idempotent) phải khởi tạo đầy đủ cấu trúc để thầy/cô vào dùng và điền thêm bài ngay:

### 6.1 Trụ cột 1 (`sgk-kntt`): Chương trình SGK Tin học 6–9 (Kết nối tri thức với cuộc sống)
1. **Tin học 6 — Kết nối tri thức** (`tin-hoc-6-kntt`, `grade_level = 6`):
   - Chủ đề 1: Máy tính và cộng đồng *(có 1 bài mẫu đầy đủ block + Mở rộng & Nâng cao + bài tập kéo thả/điền từ + Test cuối khóa mẫu)*
   - Chủ đề 2: Mạng máy tính và Internet
   - Chủ đề 3: Tổ chức lưu trữ, tìm kiếm và trao đổi thông tin
   - Chủ đề 4: Đạo đức, pháp luật và văn hóa trong môi trường số
   - Chủ đề 5: Ứng dụng tin học (Sơ đồ tư duy, Soạn thảo văn bản)
   - Chủ đề 6: Giải quyết vấn đề với sự trợ giúp của máy tính (Thuật toán)
2. **Tin học 7 — Kết nối tri thức** (`tin-hoc-7-kntt`, `grade_level = 7`):
   - Chủ đề 1: Máy tính và cộng đồng
   - Chủ đề 2: Tổ chức lưu trữ, tìm kiếm và trao đổi thông tin
   - Chủ đề 3: Đạo đức, pháp luật và văn hóa trong môi trường số
   - Chủ đề 4: Ứng dụng tin học (Bảng tính điện tử & Bài trình chiếu)
   - Chủ đề 5: Giải quyết vấn đề với sự trợ giúp của máy tính (Tìm kiếm & Sắp xếp)
3. **Tin học 8 — Kết nối tri thức** (`tin-hoc-8-kntt`, `grade_level = 8`):
   - Chủ đề 1: Máy tính và cộng đồng
   - Chủ đề 2: Tổ chức lưu trữ, tìm kiếm và trao đổi thông tin
   - Chủ đề 3: Đạo đức, pháp luật và văn hóa trong môi trường số
   - Chủ đề 4: Ứng dụng tin học (Bảng tính, Soạn thảo & Trình chiếu nâng cao)
   - Chủ đề 5: Giải quyết vấn đề với sự trợ giúp của máy tính (Lập trình trực quan / Thuật toán)
   - Chủ đề 6: Hướng nghiệp với Tin học
4. **Tin học 9 — Kết nối tri thức** (`tin-hoc-9-kntt`, `grade_level = 9`):
   - Chủ đề 1: Máy tính và cộng đồng (Thế giới kỹ thuật số)
   - Chủ đề 2: Tổ chức lưu trữ, tìm kiếm và trao đổi thông tin
   - Chủ đề 3: Đạo đức, pháp luật và văn hóa trong môi trường số
   - Chủ đề 4: Ứng dụng tin học (Mô phỏng, Bảng tính tài chính/hàm điều kiện, Sản phẩm số)
   - Chủ đề 5: Giải quyết vấn đề với sự trợ giúp của máy tính
   - Chủ đề 6: Hướng nghiệp với Tin học

### 6.2 Trụ cột 2 (`python`): Lập trình Python
- `python-co-ban` (Cơ bản — Biến, nhập/xuất, điều kiện, vòng lặp, hàm, chuỗi, danh sách + 1 bài mẫu)
- `python-thuat-toan-hsg` (Nâng cao — Nhánh 1: Thuật toán & Ôn HSG Tin học THCS)
- `python-do-hoa-ung-dung` (Nâng cao — Nhánh 2: Đồ họa Turtle & Ứng dụng sáng tạo)

### 6.3 Trụ cột 3 (`ai-for-students`): AI cho học sinh
- `ai-nhap-mon-dao-duc-so` (Cơ bản — Chặng 1: Hiểu bản chất AI & An toàn/Đạo đức số + 1 bài mẫu)
- `ai-ky-nang-viet-prompt` (Trung cấp — Chặng 2: Kỹ năng viết Prompt học tập hiệu quả)
- `ai-tao-mo-hinh-khong-code` (Nâng cao — Chặng 3: Thực hành tạo mô hình AI trực quan không cần code)

### 6.4 Trụ cột 4 (`office-skills`): Tin học văn phòng
- `word-thuc-chien-hoc-duong` (Word — Trình bày báo cáo, đơn từ, tài liệu học tập + 1 bài mẫu có file mẫu)
- `excel-bang-tinh-bieu-do` (Excel — Công thức, hàm thống kê/điều kiện, lọc & biểu đồ)
- `powerpoint-thuyet-trinh-dep` (PowerPoint — Bố cục, hình ảnh, hiệu ứng & kỹ năng trình chiếu)

---

## 7. Tiêu chí Nghiệm thu Giai đoạn 1 (Definition of Done)

- [ ] Toàn bộ 4 file migration cũ đã được xóa và thay bằng `0001_core_lms_schema.sql` & `0002_core_rls_grants_rpc.sql` chạy sạch không lỗi trên Supabase mới.
- [ ] Mọi bảng mới đều bật RLS (dùng `initPlan`) và có `GRANT` tường minh theo chuẩn Hardened Data API; `anon` không đọc được `lesson_blocks` và `questions`; `student` không đọc được `questions.answer_key_json`.
- [ ] Toàn bộ route tiếng Việt cũ và tính năng thi phòng máy cũ đã được dọn sạch; tất cả link, redirect, breadcrumb, `proxy.ts` và `navigation.ts` dùng URL tiếng Anh mới.
- [ ] Khách chưa đăng nhập xem được `/`, `/courses`, `/courses/[courseSlug]` (mục lục) nhưng bấm học bài bất kỳ đều chuyển sang `/login?next=...` (không có học thử).
- [ ] Học sinh `external` tự đăng ký được trên `/register` chỉ với Tên đăng nhập + Họ tên + Khối + Mật khẩu (không nhập email), và có thể nhập Mã lớp để gắn lớp trường; giáo viên vẫn import Excel `.xlsx` học sinh trường bình thường.
- [ ] Màn hình `/learn/[courseSlug]/[lessonSlug]` hiển thị mượt cả Desktop & Mobile, tự do chuyển bài, chấm được cả 7 dạng bài tập xen kẽ (bao gồm chạm-chọn trên màn hình cảm ứng cho `drag_match`, `drag_order`, `fill_blank`), và hiển thị gói **iSpring HTML5** bình thường.
- [ ] Trang `/learn/[courseSlug]/test` chạy mượt từ lúc bắt đầu đến khi nộp bài, chấm điểm chính xác phía server và hiện đúng trạng thái điều kiện ≥ 80% bài học & ≥ 80% điểm test.
- [ ] Khung chương trình 4 trụ cột (đầy đủ 4 khóa SGK KNTT 6–9 + các khóa Python/AI/Office + bài mẫu) đã được seed thành công.
- [ ] Footer vẫn giữ nguyên `BrandCredit` theo giấy phép DropX Admin.
- [ ] Chạy xanh `yarn lint`, `yarn typecheck`, `yarn build`, và cập nhật `docs/design/PROGRESS-TRACKER.md`.
