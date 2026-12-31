# PROGRESS TRACKER — N-learning (Theo dõi Tiến độ Xuyên suốt)

> **Quy tắc bắt buộc cho Người thực hiện & AI Agent**:
> 1. **Trước khi code**: Đọc trạng thái hiện tại trong file này + file thiết kế của giai đoạn đang chạy (`01`–`04`).
> 2. **Trong khi code**: Đánh dấu `[/]` ở đầu mục đang thực hiện.
> 3. **Sau khi xong mỗi đầu mục / mỗi phiên**: Đánh dấu `[x]`, xác nhận đã qua `yarn lint`, `yarn typecheck`, `yarn build` (nếu có sửa code), và ghi 1 dòng mới vào **Mục 6. Nhật ký Bàn giao Phiên làm việc (Session Handoff Log)**.

---

## Trạng thái Tổng quan

| Giai đoạn | Tên giai đoạn | Trạng thái | Tài liệu chi tiết |
|---|---|---|---|
| **Phase 0** | Khảo sát yêu cầu & Bộ tài liệu thiết kế chuẩn | `[x]` Hoàn thành | [00-MASTER-PLAN.md](./00-MASTER-PLAN.md) |
| **Phase 1** | Khóa học 4 trụ cột, Auth, Block LMS, 7 dạng bài tập, Test cuối khóa & Seed KNTT 6–9 | `[x]` Hoàn thành & đã áp dụng SQL | [01-PHASE-1-CORE-COURSES.md](./01-PHASE-1-CORE-COURSES.md) |
| **Phase 2** | Python Sandbox (Pyodide Worker), Đồ họa Turtle Canvas & Chấm test tự động | `[x]` Hoàn thành & đã kiểm định | [02-PHASE-2-PYTHON-SANDBOX.md](./02-PHASE-2-PYTHON-SANDBOX.md) |
| **Phase 3** | Nộp sản phẩm thực hành, Showcase, Gamification, Bảng xếp hạng, Chứng chỉ PDF/QR & Hỏi đáp | `[x]` Hoàn thành mã nguồn & SQL (chờ chạy `0004` lên Supabase) | [03-PHASE-3-PRACTICE-GAMIFICATION-CERT.md](./03-PHASE-3-PRACTICE-GAMIFICATION-CERT.md) |
| **Phase 4** | Cổng AI linh hoạt, Gia sư AI Socratic, Lab Prompt, Mô hình AI không code & AI hỗ trợ GV | `[ ]` Chưa bắt đầu | [04-PHASE-4-AI-INTEGRATION.md](./04-PHASE-4-AI-INTEGRATION.md) |

**Giai đoạn đang hoạt động (Active Phase)**: `Phase 4 — AI Gateway, Socratic Tutor, Prompt Lab, No-Code AI Lab & Teacher AI Assistant` (sau khi chạy `0004_practice_gamification_cert_qa.sql` lên Supabase)
**Đầu mục tiếp theo cần làm (Next Task)**: `P4.1 — Tạo migration 0005_ai_platform.sql và cổng AI đa nhà cung cấp (Gemini/OpenAI)`

---

## 1. Checklist Giai đoạn 1 (`01-PHASE-1-CORE-COURSES.md`)

- [x] **P1.1 — Reset Database Schema & Seed**: Tạo `supabase/migrations/0001_core_lms_schema.sql` & `supabase/migrations/0002_core_rls_grants_rpc.sql` (đầy đủ RLS `initPlan`, Hardened Data API Grants, RPC chấm 7 dạng bài tập & test cuối khóa, seed 4 trụ cột + khung đầy đủ SGK KNTT 6–9 & bài mẫu cho 4 mảng).
- [x] **P1.2 — Chuẩn hóa URL tiếng Anh & Dọn dẹp code thi cũ**: Gỡ bỏ toàn bộ route tiếng Việt cũ (`/dang-nhap`, `/doi-mat-khau-lan-dau`, `/hoc-sinh/*`, `/quan-tri/*`), cập nhật `proxy.ts`, `lib/supabase/auth.ts`, `config/navigation.ts`, `config/site.ts`, `app/sitemap.ts`, `types/database.ts`, `lib/schemas/lms.ts`.
- [x] **P1.3 — Hệ thống Auth (`school` + `external`)**: Xây dựng `/login`, `/register` (Tên đăng nhập + Mật khẩu không bắt buộc email + tùy chọn nhập Mã lớp), `/change-password`, hỗ trợ nhập Mã lớp sau từ `/profile`.
- [x] **P1.4 — Trang công khai & Danh mục khóa học**: Xây dựng `/`, `/courses` (lọc 4 trụ cột, khối lớp, cấp độ, tìm kiếm), `/courses/[courseSlug]` (mô tả + mục lục bài học công khai, bấm học bất kỳ bài nào khi chưa đăng nhập → `/login?next=...`), `/verify/[code]` (khung chờ Phase 3).
- [x] **P1.5 — Màn hình học dạng Khối (Block Lesson Viewer)**: Xây dựng `/dashboard`, `/learn/[courseSlug]/[lessonSlug]` (sidebar mục lục tự do chuyển bài, renderer đầy đủ `rich_text` + KaTeX, `video`, `ispring`, `attachments`, `callout_enrichment`, `quick_exercise`, placeholder sạch cho Phase 2–4; đánh dấu hoàn thành & bookmark), `/notifications`.
- [x] **P1.6 — Bộ 7 dạng bài tập tương tác (Mobile + Desktop)**: Xây dựng `QuestionInput` & `QuickExerciseCard` chấm phía server cho `single_choice`, `multi_choice`, `true_false_group`, `short_answer`, `drag_match`, `drag_order`, `fill_blank` (tất cả bài kéo thả có chế độ **chạm-chọn** & nút lên/xuống cho điện thoại).
- [x] **P1.7 — Bài Test cuối khóa**: Xây dựng `/learn/[courseSlug]/test` (làm bài, tự lưu nháp, chấm server-side qua RPC, xem lại chi tiết & giải thích, hiển thị trạng thái điều kiện chứng chỉ ≥ 80% bài học & ≥ 80% điểm test).
- [x] **P1.8 — Khu vực Quản trị Giáo viên (`/admin/*`)**: Xây dựng trọn bộ `/admin`, `/admin/courses`, `/admin/courses/[courseId]` (Block Lesson Builder + giữ `ISpringUploader` & `AttachmentUploader` R2 + cấu hình Test cuối khóa), `/admin/questions` (soạn cả 7 dạng bài tập), `/admin/classes`, `/admin/students` (lọc `school`/`external` + Excel import), `/admin/announcements`, `/admin/users`, `/admin/school`.
- [x] **P1.9 — Kiểm định Phase 1 (Definition of Done)**: Kiểm tra không còn route tiếng Việt cũ, giữ nguyên `BrandCredit`, chạy xanh `npm run typecheck`, `npm run lint`, `npm run build` (27/27 routes).

---

## 2. Checklist Giai đoạn 2 (`02-PHASE-2-PYTHON-SANDBOX.md`)

- [x] **P2.1 — Database Migration Phase 2**: Tạo `0003_python_sandbox.sql` (`python_practice_runs`, `python_saved_snippets` + trigger giới hạn 50 snippet, RPC `get_python_exercise` băm SHA-256 test ẩn, `record_python_submission`, RLS & Hardened Grants + seed 3 bài mẫu Python/HSG/Turtle).
- [x] **P2.2 — Pyodide Web Worker Engine**: Xây dựng `public/workers/pyodide.worker.js`, `lib/python/runner.ts`, `lib/python/normalize.ts`, `lib/python/error-hints.ts` (lazy-load, tách luồng UI, hỗ trợ `input()`/`print()`, gợi ý lỗi tiếng Việt, cắt vòng lặp vô hạn timeout 5s/3s & auto-respawn worker).
- [x] **P2.3 — Bộ chuyển đổi Đồ họa Turtle Canvas**: Xây dựng shim `turtle` đầy đủ (OOP + functional) trong Pyodide Worker & `components/python/turtle-canvas.tsx` (Retina `<canvas>`, lưới tọa độ, chỉnh tốc độ vẽ, vẽ lại, tải ảnh PNG).
- [x] **P2.4 — Trình soạn thảo Code & Bộ chấm Test tự động**: Xây dựng `components/python/python-code-editor.tsx` (line numbers, auto-indent, phím nhanh Mobile), `components/python/python-playground-block.tsx` và `components/python/python-practice-question.tsx` (chấm visible + hidden tests SHA-256, mở lời giải mẫu sau khi pass 100%, lưu DB & `localStorage`).
- [x] **P2.5 — Tích hợp Block Bài học, Sân chơi & Soạn đề GV**: Thay placeholder `python_playground` trong `lesson-viewer.tsx`, tích hợp `python_practice` trong `quick-exercise-card.tsx`, `/admin/questions` (kèm nút **"Chạy thử lời giải mẫu với tất cả Test"**) & `/admin/courses/[courseId]`, xây dựng `/sandbox/python` (kèm 4 mẫu nhanh & quản lý snippet cá nhân).
- [x] **P2.6 — Kiểm định Phase 2 (Definition of Done)**: Kiểm định `npm run typecheck` (PASS), `npm run lint` (PASS 0 lỗi/0 cảnh báo), `npm run build` (PASS 28/28 routes).

---

## 3. Checklist Giai đoạn 3 (`03-PHASE-3-PRACTICE-GAMIFICATION-CERT.md`)

- [x] **P3.1 — Database Migration Phase 3**: Tạo `0004_practice_gamification_cert_qa.sql` (14 bảng nộp bài, gamification chống cày XP `xp_source_caps` revoked hoàn toàn, huy hiệu, danh hiệu, nhiệm vụ ngày, chứng chỉ, hỏi đáp + nối cộng XP/cấp chứng chỉ vào RPC Phase 1–2 + 6 RPC mới + seed Huy hiệu/Danh hiệu/Nhiệm vụ ngày & bài thực hành Excel mẫu).
- [x] **P3.2 — Upload bài thực hành cho học sinh qua R2**: Mở rộng `/api/r2/presign` & `lib/r2.ts` an toàn cho `student_submission` (chỉ học sinh `school` có `class_id`, thư mục cô lập `schools/{school_id}/submissions/{user_id}/`, giới hạn 25MB & rate limit 20 lần/giờ).
- [x] **P3.3 — Luồng Nộp sản phẩm & Tự đối chiếu**: Thay placeholder `practice_assignment` trong `lesson-viewer.tsx` bằng `PracticeAssignmentBlock` (học sinh `school` tải file/xem góp ý/nộp lại nhiều phiên bản; học sinh `external` đối chiếu file giải mẫu & checklist tiêu chí) + hỗ trợ soạn đề thực hành ngay trong `/admin/courses/[courseId]`.
- [x] **P3.4 — Chấm bài của Giáo viên & Showcase**: Xây dựng `/admin/submissions` (hàng đợi chấm theo lớp, chấm điểm/nhận xét/yêu cầu sửa/ghim Showcase) và trang `/showcase` lọc theo 4 trụ cột.
- [x] **P3.5 — Gamification, Danh hiệu & Bảng xếp hạng**: Kết nối XP chống cày điểm ảo, Streak UTC+7, tự động mở khóa Huy hiệu & Danh hiệu, hiển thị Danh hiệu/XP/Streak trên `StudentNavbar` & Nhiệm vụ ngày trên `/dashboard`, trang bị Danh hiệu tại `/profile`, xây dựng `/leaderboard` (Lớp / Khối / Toàn web × Tuần / Tổng).
- [x] **P3.6 — Chứng chỉ điện tử PDF/PNG & Mã QR xác thực**: RPC tự động cấp chứng chỉ khi đạt ≥ 80% bài học & ≥ 80% Test cuối khóa, bộ xuất `certificate-exporter.ts` (`qrcode` + Canvas HiDPI PNG + `jspdf` PDF A4 ngang) trên `/profile`, và trang xác thực công khai không cần đăng nhập `/verify/[code]`.
- [x] **P3.7 — Hỏi đáp dưới bài học & Trung tâm thông báo**: Xây dựng `LessonQaSection` cuối `/learn/...` (1 cấp trả lời, hiển thị Danh hiệu & nhãn Giáo viên, giáo viên ghim/ẩn bình luận, tự thông báo khi có trả lời) + đồng bộ chuông thông báo.
- [x] **P3.8 — Kiểm định Phase 3 (Definition of Done)**: Kiểm định `npm run typecheck` (PASS), `npm run lint` (PASS 0 lỗi/0 cảnh báo), `npm run build` (PASS 31/31 routes).

---

## 4. Checklist Giai đoạn 4 (`04-PHASE-4-AI-INTEGRATION.md`)

- [ ] **P4.1 — Database Migration Phase 4**: Tạo `0005_ai_platform.sql` (`ai_settings`, `ai_usage_daily`, `ai_chat_sessions`, `ai_chat_messages`, `prompt_lab_attempts`, RPC `consume_ai_quota`, RLS & Grants).
- [ ] **P4.2 — Cổng AI đa nhà cung cấp & Trang cấu hình Admin**: Xây dựng `lib/ai/gateway.ts` (hỗ trợ Gemini mặc định & OpenAI tùy chọn, streaming, bảo vệ PII, atomic quota riêng `school` vs `external`, kill switch) và trang `/admin/ai-settings`.
- [ ] **P4.3 — Gia sư AI gợi mở (Socratic Tutor)**: Xây dựng API `/api/ai/tutor` + ngăn kéo chat gắn trong `/learn/...` và `/sandbox/python` (nhận ngữ cảnh bài học/đoạn code/lỗi, gợi ý tư duy không cho chép đáp án, hiển thị số lượt hỏi còn lại trong ngày).
- [ ] **P4.4 — Phòng lab thực hành Prompt**: Thay placeholder `prompt_lab` trong bài học + API `/api/ai/prompt-lab` (học sinh nhập prompt theo tình huống → AI chạy kết quả mô phỏng + chấm điểm & góp ý cải thiện cấu trúc prompt).
- [ ] **P4.5 — Phòng lab Tạo mô hình AI trực quan không code**: Thay placeholder `nocode_ai_lab` bằng ứng dụng TensorFlow.js chạy trên trình duyệt (huấn luyện phân loại Ảnh bằng webcam/tải ảnh hoặc Âm thanh thành 2–4 nhãn và dự đoán trực tiếp, 0đ GPU server).
- [ ] **P4.6 — Trợ lý AI hỗ trợ Giáo viên soạn bài**: Tích hợp trong `/admin/courses/[courseId]` và `/admin/questions` (gợi ý dàn ý/khối bài giảng theo chủ đề SGK KNTT, sinh nhanh câu hỏi theo đúng chuẩn JSON 7 dạng bài tập + kiểm tra bằng Zod trước khi chèn).
- [ ] **P4.7 — Kiểm định Phase 4 & Nghiệm thu Toàn dự án**: Kiểm thử hết lượt hỏi/ngày, tắt kill switch, chống prompt injection, test trọn vẹn hành trình từ Đăng ký → Học → Python → Nộp bài → Chứng chỉ → AI, chạy xanh `yarn lint`, `yarn typecheck`, `yarn build`.

---

## 5. Theo dõi Migration Database

| File Migration | Giai đoạn | Đã tạo SQL | Đã áp dụng lên Supabase | Ghi chú |
|---|---|---|---|---|
| `supabase/migrations/0001_core_lms_schema.sql` | Phase 1 | `[x]` | `[x]` | Reset sạch schema 19 bảng + 10 enum + indexes |
| `supabase/migrations/0002_core_rls_grants_rpc.sql` | Phase 1 | `[x]` | `[x]` | RLS `initPlan`, Hardened Grants, 7 RPC & Seed 4 trụ cột + KNTT 6–9 |
| `supabase/migrations/0003_python_sandbox.sql` | Phase 2 | `[x]` | `[x]` | `python_practice_runs`, `python_saved_snippets`, RPC SHA-256 hidden tests & seed 3 bài Python/Turtle |
| `supabase/migrations/0004_practice_gamification_cert_qa.sql` | Phase 3 | `[x]` | `[ ]` | Submissions, Gamification (XP/Streak/Badges/Titles/Quests), QR Certificates, Q&A & Seed |
| `supabase/migrations/0005_ai_platform.sql` | Phase 4 | `[ ]` | `[ ]` | AI Gateway, Quotas, Tutor, Prompt Lab |

---

## 6. Nhật ký Bàn giao Phiên làm việc (Session Handoff Log)

| Ngày | Phiên / Tác nhân | Đầu mục đã hoàn thành | Kiểm định (`lint`/`typecheck`/`build`) | Việc tiếp theo cần làm |
|---|---|---|---|---|
| 2026-12-30 | Antigravity (Design Interview) | Hoàn tất phỏng vấn yêu cầu & khởi tạo bộ tài liệu thiết kế 4 giai đoạn trong `docs/design/` + cập nhật `AGENTS.md` | N/A (tài liệu thiết kế) | Bắt đầu **P1.1**: Reset migration cũ, viết `0001_core_lms_schema.sql` & `0002_core_rls_grants_rpc.sql` |
| 2026-12-30 | Antigravity (Phase 1 Implementation) | Hoàn thành toàn bộ **Phase 1 (`P1.1` → `P1.9`)**: 2 SQL migrations + seed 4 trụ cột & SGK KNTT 6–9, dọn toàn bộ route tiếng Việt & thi phòng máy cũ, Auth (`school` + `external` không cần email), Public `/`, `/courses`, `/courses/[slug]`, `/verify/[code]`, Learner `/dashboard`, `/learn/[courseSlug]/[lessonSlug]`, 7 dạng bài tập (có chạm-chọn Mobile), `/learn/[courseSlug]/test`, `/profile`, `/notifications`, và toàn bộ Admin `/admin/*` (Block Builder + iSpring + R2 + 7-type Question Bank) | `typecheck`: PASS · `lint`: PASS · `next build`: PASS (27/27 routes) | Chạy `0001` & `0002` trên Supabase SQL Editor, chạy `node scripts/seed-admin.mjs`, sau đó triển khai **Phase 2 (`P2.1`)** |
| 2026-12-31 | Antigravity (Phase 2 Implementation) | Sửa lỗi PostgREST `PGRST201` (`classes!profiles_class_id_fkey`) và hoàn thành toàn bộ **Phase 2 (`P2.1` → `P2.6`)**: `0003_python_sandbox.sql` (SHA-256 hidden tests + seed 3 bài Python/HSG/Turtle), `public/workers/pyodide.worker.js` + Turtle shim, `lib/python/*` (timeout kill-switch, gợi ý lỗi tiếng Việt), `PythonCodeEditor` (phím nhanh Mobile), `TurtleCanvas` (tốc độ + lưới + tải PNG), `PythonPlaygroundBlock`, `PythonPracticeQuestion`, `/sandbox/python` (lưu tối đa 50 snippet), và form soạn + chạy thử lời giải mẫu `python_practice` trong `/admin/questions` | `typecheck`: PASS · `lint`: PASS · `next build`: PASS (28/28 routes) | Chạy `0003_python_sandbox.sql` trên Supabase SQL Editor, kiểm thử Python/Turtle, sau đó triển khai **Phase 3 (`P3.1`)** |
| 2026-12-31 | Antigravity (Phase 3 Implementation) | Hoàn thành toàn bộ **Phase 3 (`P3.1` → `P3.8`)**: `0004_practice_gamification_cert_qa.sql` (14 bảng + anti-farming XP + auto QR certificate + nối XP vào RPC Phase 1–2), bảo mật `/api/r2/presign` cho học sinh trường (`<=25MB`, cô lập thư mục, rate limit), `PracticeAssignmentBlock` (`school` upload/resubmit vs `external` checklist/bài giải), `/admin/submissions` & `/showcase`, Gamification Navbar + Nhiệm vụ ngày `/dashboard` + `/leaderboard` (Lớp/Khối/Toàn web × Tuần/Tổng), xuất Chứng chỉ PDF/PNG có mã QR (`qrcode` + `jspdf`) trên `/profile` & `/verify/[code]` công khai, và `LessonQaSection` cuối mỗi bài học | `typecheck`: PASS · `lint`: PASS · `next build`: PASS (31/31 routes) | Chạy `0004_practice_gamification_cert_qa.sql` trên Supabase SQL Editor, kiểm thử nộp bài/bảng xếp hạng/chứng chỉ QR, sau đó triển khai **Phase 4 (`P4.1`)** |
| 2026-12-31 | Antigravity (UI/UX Pro Max Overhaul) | Nâng cấp toàn diện UI/UX & Responsive 4 khu vực (không đổi backend/DB): hệ màu Indigo Học thuật WCAG AA 4.5:1 + 4 dải màu trụ cột + sửa Dark Mode `--accent`, bộ CSS Typography `.prose` & `.data-table`, `StudentNavbar` gọn 5 mục + thanh tab đáy Mobile + `AdaptiveNavbar` cho `/courses`, Auth chuẩn khung + nút xem mật khẩu, Trang chủ Hero 2 cột + thẻ khóa học theo trụ cột, `LessonViewer` (Chế độ Tập trung + thanh tiến độ đọc + sticky TOC Mobile), sửa lệch số dòng `PythonCodeEditor`, Bục Top 3 `/leaderboard`, thanh tiến trình XP `/dashboard` & `/profile`, và tinh chỉnh `/admin` | `typecheck`: PASS · `lint`: PASS · `next build`: PASS (31/31 routes) | Kiểm thử trực quan Sáng/Tối & Mobile/Desktop, áp dụng `0004` lên Supabase (nếu chưa chạy), sau đó triển khai **Phase 4 (`P4.1`)** |
