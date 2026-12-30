# 03 — PHASE 3: PRACTICE SUBMISSIONS, SHOWCASE, GAMIFICATION, CERTIFICATES & Q&A

> **Mục tiêu giai đoạn**: Hoàn thiện toàn bộ hệ sinh thái **thực hành sản phẩm — ghi nhận thành tích — thi đua lành mạnh — trao chứng chỉ & trao đổi học tập**: học sinh trường nộp bài thực hành Word/Excel/PPT/Python cho giáo viên chấm & nộp lại, học sinh tự do đối chiếu bài giải mẫu + checklist, trưng bày **Sản phẩm tiêu biểu (`/showcase`)**, hệ thống **XP/Level/Streak/Huy hiệu/Danh hiệu/Bảng xếp hạng đa cấp (`/leaderboard`)**, tự động cấp **Chứng chỉ điện tử tải PDF/PNG kèm mã QR xác thực công khai (`/verify/[code]`)** và **Hỏi đáp dưới mỗi bài học**.
>
> **Phụ thuộc**: Hoàn thành Giai đoạn 1 & Giai đoạn 2 trong [PROGRESS-TRACKER.md](./PROGRESS-TRACKER.md).

---

## 1. Phạm vi (In-Scope & Out-of-Scope)

### Trong phạm vi (In-Scope)
1. **Nộp sản phẩm thực hành & Phân quyền `school` vs `external`**:
   - Kích hoạt block `practice_assignment` trong bài học (đặc biệt cho các khóa **Word, Excel, PowerPoint** và dự án nhỏ Python).
   - **Học sinh trong trường (`student_type = 'school'` và có `class_id`)**:
     - Tải file mẫu khởi đầu → làm trên máy → tải file sản phẩm lên Cloudflare R2 (`.docx`, `.xlsx`, `.pptx`, `.pdf`, `.py`, `.png`, `.jpg`, `.zip`, tối đa `25 MB`) kèm ghi chú.
     - Theo dõi trạng thái: `submitted` (Chờ chấm) → `needs_revision` (Cần chỉnh sửa — được phép nộp phiên bản mới `version_number + 1`) → `approved` (Đạt).
   - **Học sinh tự do bên ngoài (`student_type = 'external'`)**:
     - Không đổ bài vào hàng đợi chấm của giáo viên (tránh quá tải).
     - Xem **Checklist tiêu chí tự đánh giá** (tick từng tiêu chí) + tải **File bài giải mẫu** để tự đối chiếu (Phase 4 sẽ bổ sung thêm nút *"Nhờ AI góp ý"*).
     - Có hộp gợi ý nhập **Mã lớp** tại `/profile` nếu học sinh thuộc lớp do thầy/cô phụ trách.
2. **Hàng đợi Chấm bài của Giáo viên (`/admin/submissions`) & Góc Sản phẩm Tiêu biểu (`/showcase`)**:
   - Giáo viên chỉ thấy bài nộp của các lớp mình phụ trách (`teacher_classes`); Admin thấy toàn trường.
   - Tải file về kiểm tra, chấm điểm (`0–10`), viết nhận xét, chọn **Duyệt đạt** hoặc **Yêu cầu sửa & nộp lại**, và bật công tắc **"Ghim lên Sản phẩm tiêu biểu (Showcase)"** kèm lời khen ngắn.
   - Trang `/showcase` trưng bày các bài làm xuất sắc (lọc theo mảng Word / Excel / PowerPoint / Python / AI), hiển thị tên học sinh, khối/lớp, lời khen của giáo viên và nút tải/xem sản phẩm tham khảo.
3. **Hệ thống Gamification đầy đủ, Danh hiệu & Bảng xếp hạng (`/leaderboard`)**:
   - Kết nối cộng XP chống cày điểm ảo (`xp_source_caps`) cho toàn bộ hoạt động: hoàn thành bài học, vượt qua bài tập xen kẽ, giải bài Python, bài thực hành được duyệt đạt, vượt qua Test cuối khóa, hoàn thành khóa học và nhiệm vụ ngày.
   - Công thức Level (`50 * L^2 + 100 * L <= total_xp`) + Chuỗi ngày học liên tiếp (`current_streak`, `longest_streak` theo múi giờ `Asia/Ho_Chi_Minh`).
   - **Huy hiệu (Badges)** & **Danh hiệu (Titles)**: tự động xét mở khóa sau các hành động học tập; học sinh vào `/profile` chọn **Danh hiệu hiển thị cạnh tên** (xuất hiện trên Navbar, Bảng xếp hạng, Hỏi đáp bài học và Showcase).
   - **Bảng xếp hạng (`/leaderboard`)**:
     - 3 phạm vi: **Lớp của tôi** (ẩn nếu là học sinh `external`), **Khối lớp (6–9)**, **Toàn hệ thống**.
     - 2 kỳ thời gian: **Tuần này** (Thứ 2 → Chủ nhật, UTC+7) và **Tổng tích lũy**.
     - Luôn ghim thẻ thứ hạng hiện tại của chính học sinh đang đăng nhập.
4. **Chứng chỉ điện tử tự động (PDF/PNG) & Trang xác thực QR (`/verify/[code]`)**:
   - Điều kiện tự động cấp: hoàn thành **≥ `course.cert_min_lesson_percent` (mặc định 80%)** bài học trong khóa **VÀ** đạt **≥ `course.cert_min_test_percent` (mặc định 80%)** điểm Bài Test cuối khóa.
   - Tự sinh mã xác thực duy nhất dạng `NL-YYYY-XXXXXX` (VD: `NL-2026-A8K9M2`) với dữ liệu đóng băng (`snapshot`) đảm bảo chứng chỉ không bị thay đổi nếu sau này sửa tên khóa học.
   - Học sinh xem & tải chứng chỉ dạng **PNG độ phân giải cao** hoặc **PDF in ấn** (kèm **mã QR** dẫn thẳng tới `/verify/[code]`) ngay tại `/profile` và hộp chúc mừng cuối khóa.
   - Trang `/verify/[code]` **công khai hoàn toàn (không cần đăng nhập)** giúp phụ huynh, nhà trường hoặc cuộc thi quét QR kiểm tra tính xác thực ngay lập tức.
5. **Hỏi đáp dưới mỗi bài học & Trung tâm Thông báo (`/notifications`)**:
   - Khu vực Hỏi đáp cuối trang `/learn/[courseSlug]/[lessonSlug]` (hỗ trợ 1 cấp trả lời, hiển thị Danh hiệu và huy hiệu **Giáo viên** nổi bật).
   - Giáo viên/Admin có quyền **Ghim câu trả lời chuẩn** lên đầu và **Ẩn bình luận** không phù hợp (ghi `audit_logs`).
   - Chuông thông báo trên `StudentNavbar` + trang `/notifications` (thông báo khi giáo viên chấm bài/yêu cầu sửa, có người trả lời câu hỏi, nhận chứng chỉ/huy hiệu mới, hoặc thông báo lớp/trường).

---

## 2. Cơ sở Dữ liệu Phase 3 (`supabase/migrations/0004_practice_gamification_cert_qa.sql`)

### 2.1 Nhóm bảng Nộp sản phẩm thực hành
1. **`public.practice_assignments`**
   - `id UUID PK DEFAULT gen_random_uuid()`
   - `school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE`
   - `lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE`
   - `title TEXT NOT NULL`, `instructions_html TEXT NOT NULL`
   - `allowed_extensions TEXT[] NOT NULL DEFAULT ARRAY['.docx','.xlsx','.pptx','.pdf','.py','.png','.jpg','.zip']`
   - `max_file_size_mb SMALLINT NOT NULL DEFAULT 25`
   - `starter_file_url TEXT`, `starter_file_name TEXT`
   - `solution_file_url TEXT`, `solution_file_name TEXT`
   - `rubric_json JSONB NOT NULL DEFAULT '[]'::jsonb` *(Hợp đồng JSON mục 3.1)*
   - `xp_reward INT NOT NULL DEFAULT 50`
   - `created_by UUID REFERENCES profiles(id) ON DELETE SET NULL`, `created_at`, `updated_at`

2. **`public.practice_submissions`** (cho học sinh `school`)
   - `id UUID PK DEFAULT gen_random_uuid()`
   - `school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE`
   - `practice_assignment_id UUID NOT NULL REFERENCES practice_assignments(id) ON DELETE CASCADE`
   - `student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE`
   - `class_id_snapshot UUID REFERENCES classes(id) ON DELETE SET NULL`
   - `version_number INT NOT NULL DEFAULT 1`
   - `file_url TEXT NOT NULL`, `storage_key TEXT NOT NULL`, `file_name TEXT NOT NULL`, `file_size_bytes BIGINT`
   - `student_note TEXT`
   - `status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'needs_revision', 'approved'))`
   - `teacher_score NUMERIC(4,2) CHECK (teacher_score BETWEEN 0 AND 10)`
   - `teacher_feedback TEXT`
   - `graded_by UUID REFERENCES profiles(id) ON DELETE SET NULL`, `graded_at TIMESTAMPTZ`
   - `is_showcased BOOLEAN NOT NULL DEFAULT false`, `showcase_note TEXT`, `showcased_at TIMESTAMPTZ`
   - `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`
   - `UNIQUE (practice_assignment_id, student_id, version_number)`

3. **`public.practice_self_checks`** (cho học sinh `external` tự đối chiếu checklist)
   - `user_id UUID REFERENCES profiles(id) ON DELETE CASCADE`
   - `practice_assignment_id UUID REFERENCES practice_assignments(id) ON DELETE CASCADE`
   - `checked_criteria_ids TEXT[] NOT NULL DEFAULT '{}'`
   - `is_completed BOOLEAN NOT NULL DEFAULT false`, `updated_at TIMESTAMPTZ DEFAULT now()`
   - `PK (user_id, practice_assignment_id)`

### 2.2 Nhóm bảng Gamification, Huy hiệu & Danh hiệu
4. **`public.titles`** (Danh hiệu hiển thị cạnh tên)
   - `id UUID PK`, `school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE`
   - `code TEXT NOT NULL`, `name TEXT NOT NULL`, `description TEXT`
   - `color_token TEXT NOT NULL DEFAULT 'primary'` *(dùng theme token: `primary | success | warning | info | accent`, tuyệt đối không hard-code hex)*
   - `rule_key TEXT NOT NULL`, `rule_threshold INT NOT NULL DEFAULT 1`, `is_active BOOLEAN NOT NULL DEFAULT true`
   - `UNIQUE (school_id, code)`
5. **`public.user_titles`**: `PK (user_id, title_id)`, `unlocked_at TIMESTAMPTZ DEFAULT now()`.
6. **`public.student_gamification`**:
   - `user_id UUID PK REFERENCES profiles(id) ON DELETE CASCADE`
   - `school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE`
   - `total_xp INT NOT NULL DEFAULT 0`, `current_level INT NOT NULL DEFAULT 1`
   - `current_streak INT NOT NULL DEFAULT 0`, `longest_streak INT NOT NULL DEFAULT 0`
   - `last_active_date DATE` *(UTC+7)*
   - `equipped_title_id UUID REFERENCES titles(id) ON DELETE SET NULL`
   - `updated_at TIMESTAMPTZ DEFAULT now()`
7. **`public.xp_transactions`**, **`public.xp_source_caps`** (`REVOKE ALL FROM anon, authenticated`), **`public.badges`**, **`public.user_badges`**, **`public.daily_quest_templates`**, **`public.user_daily_quests`**.

### 2.3 Bảng Chứng chỉ & Hỏi đáp bài học
8. **`public.certificates`**
   - `id UUID PK DEFAULT gen_random_uuid()`
   - `school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE`
   - `user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE`
   - `course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE`
   - `verification_code TEXT UNIQUE NOT NULL`
   - `student_full_name TEXT NOT NULL` *(snapshot)*
   - `course_title TEXT NOT NULL` *(snapshot)*
   - `pillar_name TEXT NOT NULL` *(snapshot)*
   - `school_name TEXT NOT NULL` *(snapshot)*
   - `issuer_name TEXT NOT NULL` *(snapshot)*
   - `completion_percent SMALLINT NOT NULL`, `final_test_score NUMERIC(5,2) NOT NULL`
   - `issued_at TIMESTAMPTZ NOT NULL DEFAULT now()`
   - `UNIQUE (user_id, course_id)`

9. **`public.lesson_comments`**
   - `id UUID PK DEFAULT gen_random_uuid()`
   - `school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE`
   - `lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE`
   - `user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE`
   - `parent_id UUID REFERENCES lesson_comments(id) ON DELETE CASCADE` *(trigger kiểm tra tối đa 1 cấp lồng nhau)*
   - `content TEXT NOT NULL CHECK (char_length(content) BETWEEN 2 AND 2000)`
   - `is_pinned BOOLEAN NOT NULL DEFAULT false`, `is_hidden BOOLEAN NOT NULL DEFAULT false`
   - `moderated_by UUID REFERENCES profiles(id) ON DELETE SET NULL`
   - `created_at TIMESTAMPTZ DEFAULT now()`, `updated_at TIMESTAMPTZ DEFAULT now()`

### 2.4 RPCs, RLS & Hardened Grants
- `app_private.award_xp_with_cap(p_user_id, p_school_id, p_source_type, p_source_id, p_target_xp, p_reason)` — chống cày điểm ảo, cập nhật Level & Streak UTC+7, cập nhật Daily Quests, gọi `app_private.evaluate_badges_and_titles(p_user_id)`.
- `app_private.check_and_issue_certificate(p_user_id, p_course_id)` — tự động kiểm tra `>= cert_min_lesson_percent` & `>= cert_min_test_percent`; nếu đạt và chưa có chứng chỉ → sinh `verification_code`, insert `certificates`, cộng `course.xp_completion_bonus` XP và gửi `user_notifications`.
- Cập nhật các RPC Phase 1 & 2 (`complete_lesson`, `check_quick_exercise`, `submit_final_test`, `record_python_submission`) nối trực tiếp vào `award_xp_with_cap` và `check_and_issue_certificate`.
- `public.grade_practice_submission(p_submission_id, p_status, p_score, p_feedback, p_is_showcased, p_showcase_note)` — staff-only (kiểm tra `is_teacher_of_class`), lưu điểm, cộng XP khi `approved`, gửi thông báo cho học sinh.
- `public.equip_title(p_title_id UUID DEFAULT NULL)` — học sinh chọn (hoặc tháo) danh hiệu đã mở khóa.
- `public.get_leaderboard(p_scope TEXT, p_period TEXT, p_grade_level SMALLINT DEFAULT NULL, p_limit INT DEFAULT 50)` — hỗ trợ `scope IN ('class', 'grade', 'global')`, `period IN ('week', 'all_time')`, trả kèm `equipped_title_name`, `equipped_title_color` và vị trí của chính người gọi (`my_rank`).
- `public.verify_certificate(p_code TEXT)` — **`GRANT EXECUTE TO anon, authenticated`**: CHỈ trả về dữ liệu xác thực công khai của chứng chỉ (không lộ email, username hay thông tin cá nhân nhạy cảm).

---

## 3. Hợp đồng Dữ liệu JSON & Bảo mật Upload Học sinh

### 3.1 Hợp đồng `practice_assignments.rubric_json`
```json
[
  {
    "id": "c1",
    "title": "Định dạng trang & phông chữ thống nhất",
    "description": "Khổ giấy A4, lề chuẩn, phông chữ Times New Roman cỡ 13–14pt.",
    "points": 3
  },
  {
    "id": "c2",
    "title": "Trình bày bảng & chèn hình ảnh rõ ràng",
    "description": "Bảng có đường viền, tiêu đề in đậm, hình ảnh căn giữa có chú thích.",
    "points": 4
  },
  {
    "id": "c3",
    "title": "Tính sáng tạo & bố cục sạch đẹp",
    "description": "Không lỗi chính tả, màu sắc hài hòa, dễ đọc.",
    "points": 3
  }
]
```

### 3.2 Mở rộng an toàn cho `/api/r2/presign` (Role `student`)
- Khi `profile.role === 'student'`:
  - **Chỉ cho phép** khi `profile.student_type === 'school'` và `profile.class_id !== null` (nếu `external` → trả `403`).
  - Chỉ nhận `kind: "student_submission"` và `fileSizeBytes <= 25 * 1024 * 1024` (25 MB).
  - Ép cứng prefix key phía server: `schools/${profile.school_id}/submissions/${profile.id}/${practiceAssignmentId}/${Date.now()}-${safeName}` (không bao giờ tin `folder` từ client).
  - Whitelist phần mở rộng nghiêm ngặt: `.docx, .xlsx, .pptx, .pdf, .py, .png, .jpg, .jpeg, .webp, .zip`.
  - Giới hạn tần suất upload (VD: tối đa 20 lần/giờ/học sinh để chống spam dung lượng R2).

### 3.3 Chuẩn Chứng chỉ PDF/PNG & Mã QR
- Dùng thư viện nhẹ phía client (`qrcode` tạo dataURL QR dẫn tới `${NEXT_PUBLIC_SITE_URL}/verify/${verification_code}` + Canvas/SVG render độ phân giải 2x kích thước chuẩn A4 ngang `1600×1131px` → xuất thẳng **PNG** và nhúng ảnh độ nét cao vào **PDF** bằng `jspdf`).
- Nội dung bắt buộc trên chứng chỉ: Logo/Tên nền tảng `N-learning`, tên trường (`school_name`), tiêu đề **"CHỨNG NHẬN HOÀN THÀNH KHÓA HỌC"**, họ tên học sinh (`student_full_name`), tên khóa học (`course_title`), kết quả (`completion_percent%` bài học · `final_test_score%` bài Test cuối khóa), ngày cấp, đơn vị/giáo viên xác nhận (`issuer_name`), mã xác thực `NL-YYYY-XXXXXX` và **mã QR quét kiểm tra**.

---

## 4. Danh sách Route & Component Mới

- **Student / Public Routes**:
  - `app/(student)/leaderboard/page.tsx` + `view.tsx`
  - `app/(student)/showcase/page.tsx` + `view.tsx`
  - `app/verify/[code]/page.tsx` (thay placeholder bằng trang xác thực thật, không cần đăng nhập)
  - Nâng cấp `app/(student)/profile/page.tsx` (kho Huy hiệu, chọn Danh hiệu hiển thị, kho Chứng chỉ có nút tải PNG/PDF, lịch sử bài nộp thực hành)
  - Nâng cấp `app/(student)/notifications/page.tsx` + chuông thông báo trên `StudentNavbar`
- **Admin Routes**:
  - `app/(admin)/admin/submissions/page.tsx` + `submissions-queue.tsx` (lọc theo lớp, khóa học, trạng thái; chấm điểm, nhận xét, yêu cầu nộp lại, ghim Showcase)
- **Components**:
  - `components/practice/practice-assignment-block.tsx` (tự động rẽ nhánh giao diện `school` upload/resubmit vs `external` self-check checklist + file giải mẫu)
  - `components/gamification/title-badge.tsx`, `xp-level-card.tsx`, `daily-quests-widget.tsx`
  - `components/certificates/certificate-card.tsx`, `certificate-exporter.ts` (QR + PNG + PDF)
  - `components/learn/lesson-qa-section.tsx` (Hỏi đáp 1 cấp + nút ghim/ẩn cho giáo viên)

---

## 5. Tiêu chí Nghiệm thu Giai đoạn 3 (Definition of Done)

- [ ] Migration `0004_practice_gamification_cert_qa.sql` áp dụng sạch, đầy đủ RLS + Hardened Grants (`xp_source_caps` bị revoke hoàn toàn khỏi `anon, authenticated`).
- [ ] Học sinh `school` tải được file `.docx`/`.xlsx`/`.pptx`/`.py` lên R2, giáo viên chấm & yêu cầu sửa → học sinh nhận thông báo và nộp lại được phiên bản 2; giáo viên ghim lên `/showcase` hiển thị đẹp.
- [ ] Học sinh `external` không gọi được `/api/r2/presign` (trả `403`), thấy giao diện tự đối chiếu bài giải mẫu + checklist tiêu chí.
- [ ] Chống cày XP hoạt động đúng: hoàn thành đi hoàn thành lại cùng 1 bài học / bài tập không nhận thêm XP vượt trần; Streak tính đúng theo múi giờ UTC+7.
- [ ] Bảng xếp hạng `/leaderboard` lọc chính xác 3 phạm vi (**Lớp / Khối / Toàn web**) × 2 kỳ (**Tuần / Tổng**), hiển thị đúng **Danh hiệu** cạnh tên học sinh.
- [ ] Học sinh đạt ≥ 80% bài học và ≥ 80% điểm Test cuối khóa tự động được cấp chứng chỉ, tải được cả **PNG** lẫn **PDF** có mã QR; quét QR (ở cửa sổ ẩn danh không đăng nhập) mở `/verify/[code]` xác thực hợp lệ mà không lộ dữ liệu nhạy cảm.
- [ ] Hỏi đáp dưới bài học hoạt động mượt, giáo viên ghim câu trả lời chuẩn & ẩn bình luận được; chuông thông báo hoạt động đúng.
- [ ] Chạy xanh `yarn lint`, `yarn typecheck`, `yarn build`, và cập nhật `docs/design/PROGRESS-TRACKER.md`.
