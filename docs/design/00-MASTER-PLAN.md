# 00 — MASTER PLAN: N-learning (Nền tảng Học liệu Tự học Tin học THCS)

> **Vai trò tài liệu**: Nguồn chân lý duy nhất (Single Source of Truth) về tầm nhìn sản phẩm, các quyết định đã chốt, kiến trúc tổng thể, sơ đồ URL, sơ đồ cơ sở dữ liệu và quy ước kỹ thuật xuyên suốt 4 giai đoạn cho cả **người phát triển** và **AI Agent**.
>
> **Nguyên tắc bất biến**: Không tự ý đảo ngược các quyết định trong mục **2. Bảng Quyết Định Đã Chốt** nếu chưa có xác nhận rõ ràng từ giáo viên/chủ dự án.

---

## 1. Tầm nhìn & Định vị sản phẩm

**N-learning** là nền tảng **khóa học & học liệu tự học môn Tin học cấp THCS (lớp 6–9)** được tái cấu trúc toàn diện từ codebase sẵn có:

- **Đối tượng chính**: Học sinh THCS lớp 6–9 (bao gồm **học sinh trong trường** được giáo viên quản lý theo lớp và **học sinh tự do bên ngoài** tự đăng ký học miễn phí).
- **Định hướng sư phạm**: Học liệu trực quan, thực hành tương tác cao ngay trong bài học, giúp học sinh tự học vững kiến thức trên lớp và mở rộng sâu sang lập trình Python, AI ứng dụng và Tin học văn phòng.
- **Tái cấu trúc từ codebase hiện tại**:
  - **Giữ & phát huy**: Next.js 16 (App Router + `proxy.ts`), React 19, TypeScript strict, Tailwind CSS v4, Supabase (PostgreSQL + Auth + RLS + Hardened Data API Grants), Cloudflare R2 (presigned direct upload), TipTap rich text + KaTeX math + `sanitize-html`, bộ tải bài giảng **iSpring HTML5** (`fflate`), nhập học sinh bằng Excel (`exceljs`), cơ chế phân quyền nhiều giáo viên và nền tảng UI DropX Admin.
  - **Tinh gọn & loại bỏ**: Xóa bỏ toàn bộ tính năng thi phòng máy nặng nề của bản cũ (mật khẩu phòng thi, hẹn giờ lịch thi theo từng lớp, chống chuyển tab, fullscreen cưỡng bức, mã đề cố định `exam_variants`).
  - **Reset sạch Schema Database**: Dự án chưa vận hành dữ liệu thật trên Supabase nên thiết kế lại bộ SQL migration tinh gọn, sạch từ đầu (`0001_...` trở đi) cho kiến trúc khóa học tự học mới.

---

## 2. Bảng Quyết Định Đã Chốt (Settled Product Decisions)

| Hạng mục | Quyết định chính thức | Ghi chú kỹ thuật |
|---|---|---|
| **Kiến trúc tổng thể** | Tái cấu trúc mạnh `N-learning` thành nền tảng khóa học tự học thuần túy | Không còn luồng thi phòng máy; chỉ giữ bài tập nhanh xen kẽ & bài Test cuối khóa |
| **Chiến lược Database** | Reset sạch schema Supabase, thiết kế mới từ đầu theo 4 giai đoạn | Migration sạch `0001` → `0005`; tuân thủ Hardened Data API Grants |
| **Quy ước URL** | Toàn bộ URL tiếng Anh ngắn gọn (`/courses`, `/learn`, `/dashboard`, `/leaderboard`, `/showcase`, `/verify/[code]`, `/admin`...) | Giao diện người dùng 100% tiếng Việt; xóa bỏ hoàn toàn các route tiếng Việt cũ (`/hoc-sinh`, `/quan-tri`, `/dang-nhap`...) |
| **Truy cập & Học thử** | **Không học thử bài 1.** Công khai `/`, `/courses`, `/courses/[courseSlug]`, `/verify/[code]`. Vào học bất kỳ bài nào (`/learn/...`) đều **bắt buộc đăng nhập** | Xem được mô tả + mục lục khóa học trước khi đăng nhập; bấm vào bài học → chuyển `/login?next=...` |
| **Phân loại học sinh** | 2 nhóm: `school` (giáo viên import Excel / học sinh nhập mã lớp) và `external` (tự đăng ký miễn phí) | Học sinh `external` đăng ký nhanh bằng **Tên đăng nhập + Mật khẩu** (không bắt buộc email vì nhiều em lớp 6–7 chưa có email) |
| **4 Trụ cột khóa học** | (1) SGK Tin học 6–9 **Kết nối tri thức với cuộc sống (KNTT)** (tích hợp Mở rộng/Nâng cao trong từng chủ đề/bài), (2) Lập trình Python, (3) AI cho học sinh, (4) Tin học văn phòng (Word, Excel, PowerPoint) | Trụ cột 2, 3, 4 tổ chức thành các khóa theo cấp độ **Cơ bản → Trung cấp → Nâng cao**, độc lập khối lớp |
| **Lộ trình Python** | Nền tảng chung → rẽ 2 nhánh nâng cao: **(a) Thuật toán & ôn HSG THCS** và **(b) Ứng dụng thực tế & đồ họa (Turtle, mini-app)** | Chạy 100% trên trình duyệt bằng **Pyodide (WebAssembly) trong Web Worker** + **Turtle HTML5 Canvas** → **0đ chi phí server** |
| **Lộ trình AI cho học sinh** | 3 chặng: (1) Hiểu bản chất AI & đạo đức số → (2) Kỹ năng viết Prompt học tập → (3) Tạo mô hình AI trực quan không cần code (nhận diện ảnh/âm thanh) | Mô hình không code chạy ngay trên trình duyệt (TensorFlow.js / Teachable Machine) → 0đ GPU server |
| **Trợ lý AI trên web** | **Gia sư AI gợi mở (Socratic)** gắn trong bài học & trình code Python (không giải hộ chép bài) + **Phòng lab thực hành Prompt** (AI góp ý) | Cổng AI linh hoạt (**Gemini** mặc định / **OpenAI** tùy chọn), cấu hình hạn mức hỏi/ngày **riêng cho học sinh `school` vs `external`** + nút bật/tắt nhanh trong `/admin` |
| **Lộ trình Tin học văn phòng** | Học qua **sản phẩm thực tế học đường** (Word, Excel, PowerPoint): tải file mẫu → hướng dẫn từng bước → đối chiếu bài giải mẫu → nộp file | Không chạy theo mô phỏng chuẩn chứng chỉ IC3/MOS |
| **Luồng học trong bài** | **Bài tập kiểm tra nhanh xen kẽ ngay trong bài học** (block-based); học sinh đã đăng nhập được **tự do chọn học bất kỳ bài nào** trong khóa | Không khóa tuần tự cứng nhắc giữa bài 1 → bài 2 |
| **8 Dạng bài tập** | 4 dạng GDPT 2018 (`single_choice`, `multi_choice`, `true_false_group`, `short_answer`) + 3 dạng tương tác mới (`drag_match`, `drag_order`, `fill_blank`) + `python_practice` (chấm test tự động) | **Không** triển khai dạng phân loại kéo thả theo cột; mọi bài kéo thả phải có chế độ **chạm-chọn (tap-to-select)** cho điện thoại |
| **Nộp sản phẩm thực hành** | Học sinh `school` (trong lớp) nộp file (R2) để giáo viên chấm, góp ý và **cho phép nộp lại**; học sinh `external` tự đối chiếu bài giải mẫu + checklist tiêu chí (và AI góp ý) | Có góc **Sản phẩm tiêu biểu (`/showcase`)** để giáo viên ghim bài làm hay |
| **Gamification & Thi đua** | XP, Level, Chuỗi ngày học (UTC+7), chống cày điểm ảo (`xp_source_caps`), Huy hiệu, **Danh hiệu hiển thị cạnh tên**, Bảng xếp hạng tách rõ **Lớp / Khối / Toàn web** (Tuần & Tổng tích lũy) | XP cộng khi hoàn thành bài học, bài tập xen kẽ, khóa học, bài test và bài nộp đạt |
| **Chứng chỉ điện tử** | Tự động cấp chứng chỉ (tải PDF/ảnh có tên học sinh, khóa học, ngày cấp, **mã QR xác thực công khai**) khi học xong **≥ 80% bài học** và đạt **≥ 80% điểm bài Test cuối khóa** | Trang xác thực công khai tại `/verify/[code]` |
| **Hỏi đáp bài học** | Mở mục **Hỏi đáp / Bình luận** dưới mỗi bài học | Giáo viên có quyền **ghim câu trả lời chuẩn** hoặc **ẩn bình luận** chưa phù hợp |
| **Công cụ soạn bài GV** | Trình soạn bài theo **khối linh hoạt** (văn bản, video, **iSpring HTML5**, code Python, bài tập xen kẽ, file mẫu) + **AI hỗ trợ GV** gợi ý dàn ý & tạo nhanh câu hỏi | Hỗ trợ nhiều giáo viên cùng biên soạn học liệu & chấm bài lớp mình phụ trách |
| **Thiết bị hỗ trợ** | Tối ưu tốt cả **Máy tính** (phòng máy trường/ở nhà) lẫn **Điện thoại/Tablet** | Responsive toàn bộ giao diện, kéo thả hỗ trợ chạm-chọn, trình code Python có thanh phím tắt ký tự trên mobile |

---

## 3. Kiến trúc Công nghệ & Quy ước Bắt buộc

### 3.1 Tech Stack
- **Framework**: Next.js `16.4.5` (App Router, Server Actions, Route Handlers, `proxy.ts` thay `middleware.ts`), React `19.2.8`, TypeScript strict.
- **Styling & UI**: Tailwind CSS v4 (design tokens trong `app/globals.css`), `lucide-react`, `next-themes` (dark mode theo class `.dark`), `sonner` (toast), `recharts` (biểu đồ dùng `lib/chart-theme.ts`), `zod` (validation).
- **Database & Auth**: Supabase (`@supabase/supabase-js`, `@supabase/ssr`), PostgreSQL với **Row-Level Security (RLS)** và **Hardened Data API Grants**.
- **File Storage**: Cloudflare R2 qua `@aws-sdk/client-s3` + presigned PUT URLs (`lib/r2.ts`).
- **Content Engine**: TipTap v2 (`@tiptap/*`), KaTeX (`katex`), `sanitize-html`, `fflate` (giải nén gói iSpring HTML5 phía client).
- **Python Runtime (Phase 2)**: Pyodide WebAssembly chạy trong **Web Worker** + Turtle Canvas shim (0đ server).
- **Certificate & Export (Phase 3)**: Sinh PDF/PNG chứng chỉ + QR code (client/server nhẹ, ưu tiên `qrcode` + canvas/SVG-to-PNG/PDF không phụ thuộc headless Chromium), `exceljs` cho import/export Excel.
- **AI Layer (Phase 4)**: Multi-provider AI Gateway (Google Gemini API + OpenAI API), TensorFlow.js (`@tensorflow/tfjs` + MobileNet/Speech Commands) cho phòng lab tạo mô hình không code trên trình duyệt.

### 3.2 Quy ước Kỹ thuật Cốt lõi (AI Agent BẮT BUỘC tuân thủ)
1. **Hardened Data API Grants (Supabase)**: Mọi bảng mới tạo trong migration **PHẢI** đi kèm:
   - `ALTER TABLE public.<name> ENABLE ROW LEVEL SECURITY;`
   - Các RLS policy bọc helper bằng `(SELECT auth.uid())` và `(SELECT app_private.<fn>())` để tối ưu Postgres `initPlan`.
   - Cấp quyền rõ ràng (`GRANT ... TO service_role`, quyền tối thiểu cho `authenticated`, chỉ cấp `SELECT` cho `anon` ở bảng công khai).
2. **Bảo vệ đáp án & bí mật phía Server**:
   - Bảng `questions` (chứa `answer_key_json` và `explanation_html`) **KHÔNG BAO GIỜ** cấp `SELECT` trực tiếp cho role `student` hoặc `anon`. Học sinh chỉ đọc câu hỏi và chấm điểm thông qua **RPC `SECURITY DEFINER`** (`get_lesson_exercise`, `check_quick_exercise`, `start_final_test`, `submit_final_test`).
   - API Key của AI provider chỉ nằm ở biến môi trường server (`GEMINI_API_KEY`, `OPENAI_API_KEY`) hoặc bảng bí mật chỉ `service_role` đọc được — không bao giờ trả về client.
3. **Auth & Tài khoản nội bộ không bắt buộc email**:
   - Tiếp tục dùng mô hình `auth_email` tổng hợp cho tài khoản không nhập email thật:
     - Học sinh trường (`school`): `<username>.<schoolPrefix>@internal.n-learning.local`
     - Học sinh tự do (`external`): `<username>.ext@internal.n-learning.local` (hoặc dùng email thật nếu học sinh tự nguyện điền ở trường `contact_email`).
   - Đăng nhập hỗ trợ 1 ô định danh duy nhất: `username`, `student_code`, hoặc `contact_email`.
4. **Next.js 16**:
   - Dùng `proxy.ts` (không tạo `middleware.ts`). Đọc tài liệu trong `node_modules/next/dist/docs/` trước khi dùng các API mới của Next.js 16 (`params`/`searchParams` là Promise, caching, `use cache`, v.v.).
5. **Cổng kiểm định chất lượng (Quality Gate)**:
   - Sau mỗi thay đổi, bắt buộc chạy thành công `yarn lint`, `yarn typecheck` và `yarn build` (khi kết thúc đầu mục lớn).

---

## 4. Sơ đồ Đường dẫn Chuẩn (Unified English URL Map)

### 4.1 Tuyến công khai (Không cần đăng nhập)
| Route | Mục đích |
|---|---|
| `/` | Trang chủ giới thiệu N-learning, 4 trụ cột khóa học, thống kê nổi bật, thông báo công khai, CTA Đăng nhập / Đăng ký |
| `/courses` | Danh mục toàn bộ khóa học, lọc theo 4 trụ cột (`sgk-kntt`, `python`, `ai-for-students`, `office-skills`), khối lớp (6–9), cấp độ (`basic`, `intermediate`, `advanced`) và tìm kiếm |
| `/courses/[courseSlug]` | Trang chi tiết khóa học: mô tả, mục tiêu đạt được, lộ trình các chương & danh sách bài học (chỉ xem tiêu đề mục lục), điều kiện cấp chứng chỉ, nút **"Đăng nhập để bắt đầu học"** hoặc **"Tiếp tục học"** |
| `/verify/[code]` | Trang tra cứu & xác thực chứng chỉ điện tử công khai (quét từ mã QR trên chứng chỉ) |

### 4.2 Tuyến xác thực (`app/(auth)/`)
| Route | Mục đích |
|---|---|
| `/login` | Đăng nhập bằng Tên đăng nhập / Mã học sinh / Email + Mật khẩu (hỗ trợ `?next=...`) |
| `/register` | Đăng ký tài khoản học sinh tự do (Tên đăng nhập, Họ tên, Khối lớp 6–9, Mật khẩu, tùy chọn nhập **Mã lớp** để gắn vào lớp trường ngay hoặc để trống thành học sinh tự do; Email không bắt buộc) |
| `/change-password` | Đổi mật khẩu (bắt buộc lần đầu cho tài khoản import từ trường, hoặc đổi tự nguyện từ hồ sơ) |

### 4.3 Tuyến học sinh — Bắt buộc đăng nhập (`app/(student)/`)
| Route | Mục đích |
|---|---|
| `/dashboard` | Không gian học tập cá nhân: bài đang học dở, % tiến độ các khóa đã tham gia, nhiệm vụ hàng ngày, thống kê XP/Level/Streak, thông báo mới |
| `/learn/[courseSlug]/[lessonSlug]` | Màn hình học chính: sidebar mục lục khóa học (tự do chuyển bài), nội dung bài giảng dạng khối (Lý thuyết, Video, iSpring, Code Python, Bài tập xen kẽ, File mẫu, Nộp sản phẩm, Lab Prompt/AI), nút đánh dấu hoàn thành, Hỏi đáp cuối bài, và ngăn kéo **Gia sư AI** |
| `/learn/[courseSlug]/test` | Trang làm & xem kết quả **Bài Test cuối khóa** (cần đạt ≥ 80% + hoàn thành ≥ 80% bài học để nhận chứng chỉ) |
| `/sandbox/python` | Sân chơi lập trình Python tự do (chế độ Standard + Turtle Canvas) lưu snippet cá nhân *(Phase 2)* |
| `/leaderboard` | Bảng xếp hạng thi đua (Lớp của tôi / Khối / Toàn hệ thống × Tuần / Tổng tích lũy) *(Phase 3)* |
| `/showcase` | Góc **Sản phẩm tiêu biểu** do giáo viên tuyển chọn từ bài thực hành Word/Excel/PPT/Python *(Phase 3)* |
| `/profile` | Hồ sơ cá nhân: thông tin tài khoản, nhập/đổi Mã lớp (cho học sinh `external` nâng cấp gắn lớp trường), kho Huy hiệu & chọn **Danh hiệu hiển thị**, kho Chứng chỉ đã đạt, lịch sử bài nộp thực hành |
| `/notifications` | Trung tâm thông báo học tập (thông báo lớp/trường, giáo viên chấm bài, trả lời hỏi đáp, nhận chứng chỉ) |

### 4.4 Tuyến quản trị giáo viên & admin (`app/(admin)/admin/`)
| Route | Quyền | Mục đích |
|---|---|---|
| `/admin` | `teacher`, `admin` | Bảng điều khiển tổng quan: số học sinh (`school` vs `external`), khóa học, bài nộp chờ chấm, chứng chỉ đã cấp, biểu đồ hoạt động |
| `/admin/courses` | `teacher`, `admin` | Quản lý danh sách khóa học theo 4 trụ cột, xuất bản/nháp, thiết lập điều kiện chứng chỉ |
| `/admin/courses/[courseId]` | `teacher`, `admin` | Quản lý cấu trúc Chương (Modules), Bài học (Lessons), **Trình soạn bài theo khối** (TipTap, Video, iSpring, Code Python, Bài tập xen kẽ, File mẫu, Bài thực hành, Lab AI) và Bài Test cuối khóa |
| `/admin/questions` | `teacher`, `admin` | Ngân hàng câu hỏi dùng chung (8 dạng bài tập: 4 GDPT + 3 kéo thả/điền từ + Python test case) + công cụ AI tạo câu hỏi *(Phase 4)* |
| `/admin/submissions` | `teacher`, `admin` | Hàng đợi chấm bài thực hành của học sinh các lớp phụ trách, ghi điểm/nhận xét, yêu cầu nộp lại, ghim lên Showcase *(Phase 3)* |
| `/admin/classes` | `teacher`, `admin` | Quản lý lớp học (6–9), mã tham gia lớp (`join_code`), phân công giáo viên |
| `/admin/students` | `teacher`, `admin` | Quản lý học sinh (lọc `school`/`external`), import Excel `.xlsx`, cấp lại mật khẩu, khóa/mở khóa tài khoản |
| `/admin/announcements` | `teacher`, `admin` | Quản lý thông báo (`public`/`school`/`grade`/`class`), ghim thông báo |
| `/admin/ai-settings` | `admin` | Cấu hình nhà cung cấp AI (Gemini/OpenAI), model, giới hạn lượt hỏi/ngày riêng cho `school` vs `external`, công tắc bật/tắt nhanh từng tính năng AI *(Phase 4)* |
| `/admin/users` | `admin` | Quản lý tài khoản `teacher` và `admin` |
| `/admin/school` | `admin` | Cấu hình thông tin trường học, tên nền tảng, mẫu chữ ký/đơn vị cấp trên chứng chỉ |

### 4.5 Các Route cũ PHẢI XÓA ở Giai đoạn 1
Xóa bỏ toàn bộ các route tiếng Việt và phòng thi cũ để tránh trùng lặp và rác mã nguồn:
- `app/(auth)/dang-nhap/`, `app/(auth)/doi-mat-khau-lan-dau/`
- `app/(student)/hoc-sinh/` (bao gồm `kiem-tra`, `lam-bai`, `ket-qua`, `bai-hoc`, `ho-so`)
- `app/(admin)/quan-tri/` (bao gồm `bai-tap-ky-thi` và toàn bộ màn hình thi phòng máy cũ)

---

## 5. Kiến trúc Cơ sở Dữ liệu Tổng thể (Clean Reset Plan)

Toàn bộ schema Supabase được chia thành **5 file migration tuần tự** tương ứng 4 giai đoạn (thay thế hoàn toàn 4 file migration cũ của phiên bản thi phòng máy):

| Migration | Giai đoạn | Các bảng & RPC chính |
|---|---|---|
| `0001_core_lms_schema.sql` | Phase 1 | `schools`, `classes`, `profiles`, `teacher_classes`, `course_categories`, `courses`, `course_modules`, `lessons`, `lesson_blocks`, `lesson_attachments`, `lesson_progress`, `questions`, `course_final_tests`, `final_test_questions`, `test_attempts`, `attempt_question_results`, `announcements`, `user_notifications`, `audit_logs` |
| `0002_core_rls_grants_rpc.sql` | Phase 1 | `app_private` helpers, RLS policies (`initPlan`), Hardened Data API Grants, RPCs (`get_quick_exercise`, `check_quick_exercise`, `complete_lesson`, `start_final_test`, `submit_final_test`, `get_test_review`, `join_class_by_code`) + Seed khung chương trình 4 trụ cột |
| `0003_python_sandbox.sql` | Phase 2 | `python_practice_runs`, `python_saved_snippets`, RPCs (`get_python_exercise`, `record_python_submission`), RLS & Grants |
| `0004_practice_gamification_cert_qa.sql` | Phase 3 | `practice_assignments`, `practice_submissions`, `practice_self_checks`, `student_gamification`, `xp_transactions`, `xp_source_caps`, `badges`, `user_badges`, `titles`, `user_titles`, `daily_quest_templates`, `user_daily_quests`, `certificates`, `lesson_comments`, RPCs (`award_xp_with_cap`, `evaluate_badges_and_titles`, `check_and_issue_certificate`, `get_leaderboard`, `grade_practice_submission`), RLS & Grants |
| `0005_ai_platform.sql` | Phase 4 | `ai_settings`, `ai_usage_daily`, `ai_chat_sessions`, `ai_chat_messages`, `prompt_lab_attempts`, RPC `consume_ai_quota`, RLS & Grants |

---

## 6. Biểu đồ Lộ trình 4 Giai đoạn & Phụ thuộc

```mermaid
flowchart LR
    P1["Phase 1: Core Courses & Block LMS\n(Clean Schema, English URLs, 4 Pillars,\nAuth School+External, 7 Exercise Types,\nFinal Test, Seed KNTT 6-9)"]
    P2["Phase 2: Python Sandbox\n(Pyodide Worker, Turtle Canvas,\nAuto-Graded Test Cases,\n/sandbox/python)"]
    P3["Phase 3: Practice, Gamification & Cert\n(R2 Submissions, Teacher Grading,\nShowcase, XP/Level/Titles/Badges,\nLeaderboard, PDF+QR Cert, Lesson Q&A)"]
    P4["Phase 4: AI Integration\n(Flexible Gemini/OpenAI Gateway,\nSocratic Tutor, Prompt Lab,\nNo-Code TF.js Lab, Teacher AI Helper)"]

    P1 --> P2
    P1 --> P3
    P2 --> P3
    P3 --> P4
```

### Quy tắc bàn giao giữa các giai đoạn (Phase Handoff Rules)
1. **Không nhảy cóc giai đoạn** trước khi hoàn tất toàn bộ checklist **Definition of Done** của giai đoạn hiện tại trong file thiết kế tương ứng và cập nhật `docs/design/PROGRESS-TRACKER.md`.
2. **Thiết kế hướng tương lai (Forward-Compatible Contracts)**: Ở Phase 1, bảng `lesson_blocks` và `questions` đã định nghĩa sẵn các `enum` loại khối/câu hỏi cho Phase 2–4 (`python_playground`, `python_practice`, `practice_assignment`, `prompt_lab`, `nocode_ai_lab`) với component placeholder gọn gàng; sang Phase 2–4 chỉ cần thay component thật mà **không phá vỡ dữ liệu cũ**.
3. **Mọi phiên AI Agent mới** bắt đầu bằng việc đọc:
   1. `docs/design/00-MASTER-PLAN.md` (file này)
   2. `docs/design/PROGRESS-TRACKER.md` (biết chính xác đang dừng ở đầu mục nào)
   3. File thiết kế giai đoạn hiện tại (`01` → `04`)
4. **Kết thúc mỗi phiên làm việc**: chạy `yarn lint`, `yarn typecheck`, `yarn build`, tick checklist và ghi rõ nhật ký bàn giao vào `docs/design/PROGRESS-TRACKER.md`.

---

## 7. Chỉ mục Bộ Tài liệu Thiết kế

- [00-MASTER-PLAN.md](./00-MASTER-PLAN.md) — Kiến trúc tổng thể & quyết định bất biến (file hiện tại)
- [01-PHASE-1-CORE-COURSES.md](./01-PHASE-1-CORE-COURSES.md) — Giai đoạn 1: Khóa học 4 trụ cột, Auth, Trình soạn bài theo khối, Bài tập tương tác, Test cuối khóa & Seed KNTT 6–9
- [02-PHASE-2-PYTHON-SANDBOX.md](./02-PHASE-2-PYTHON-SANDBOX.md) — Giai đoạn 2: Trình chạy Python trên trình duyệt (Pyodide Worker), Đồ họa Turtle Canvas & Chấm test case tự động
- [03-PHASE-3-PRACTICE-GAMIFICATION-CERT.md](./03-PHASE-3-PRACTICE-GAMIFICATION-CERT.md) — Giai đoạn 3: Nộp sản phẩm thực hành & Showcase, Thi đua/Danh hiệu/Bảng xếp hạng, Chứng chỉ PDF/QR & Hỏi đáp bài học
- [04-PHASE-4-AI-INTEGRATION.md](./04-PHASE-4-AI-INTEGRATION.md) — Giai đoạn 4: Cổng AI linh hoạt, Gia sư AI Socratic, Phòng lab Prompt, Tạo mô hình AI không code & AI hỗ trợ giáo viên
- [PROGRESS-TRACKER.md](./PROGRESS-TRACKER.md) — Bảng theo dõi tiến độ sống & nhật ký bàn giao xuyên suốt dự án
