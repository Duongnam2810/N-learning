# 02 — PHASE 2: PYTHON SANDBOX, TURTLE GRAPHICS & AUTO-GRADER

> **Mục tiêu giai đoạn**: Biến N-learning thành môi trường thực hành lập trình Python sống động **ngay trên trình duyệt với 0đ chi phí máy chủ**, phục vụ trọn vẹn cả 2 nhánh nâng cao đã chốt: **(1) Thuật toán & ôn HSG Tin học THCS** (chấm bộ test case nhập/xuất tự động) và **(2) Ứng dụng thực tế & Đồ họa Turtle** (vẽ trực quan trên HTML5 Canvas).
>
> **Phụ thuộc**: Hoàn thành toàn bộ Checklist Giai đoạn 1 trong [PROGRESS-TRACKER.md](./PROGRESS-TRACKER.md).

---

## 1. Phạm vi (In-Scope & Out-of-Scope)

### Trong phạm vi (In-Scope)
1. **Động cơ chạy Python trong Web Worker (Pyodide WebAssembly)**:
   - Tải Pyodide theo cơ chế **lazy-load** (chỉ tải khi học sinh mở bài có Python hoặc `/sandbox/python`, không làm chậm trang chủ hay các khóa Office/SGK lý thuyết).
   - Chạy tách biệt trong Web Worker để không bao giờ treo giao diện (Main Thread).
   - **Cơ chế cắt vòng lặp vô hạn (Timeout Kill-Switch)**: Hủy & khởi động lại Worker nếu code chạy quá `5.000 ms` (chạy tự do) hoặc `3.000 ms` (mỗi test case), thông báo lỗi thân thiện bằng tiếng Việt.
   - Hỗ trợ đầy đủ `print()` (`stdout`), `input()` (`stdin` qua khung nhập dữ liệu hoặc hộp thoại khi chạy tự do), và thư viện chuẩn Python (`math`, `random`, `collections`, `itertools`, `string`, `re`, `statistics`, `datetime`).
   - **Gợi ý lỗi tiếng Việt cho học sinh THCS**: Chuyển đổi các lỗi phổ biến (`SyntaxError`, `IndentationError`, `NameError`, `TypeError`, `ZeroDivisionError`, `IndexError`, `ValueError`, `EOFError`) thành câu giải thích dễ hiểu ngay dưới traceback gốc.
2. **Đồ họa Turtle trên HTML5 Canvas (cho Nhánh 2 — Ứng dụng & Đồ họa)**:
   - Cung cấp module `turtle` tương thích chạy mượt trong Pyodide Worker, truyền chuỗi lệnh vẽ về `<canvas>` trên Main Thread.
   - Hỗ trợ đầy đủ các lệnh học sinh THCS hay dùng: `forward/fd`, `backward/bk`, `left/lt`, `right/rt`, `penup/pu`, `pendown/pd`, `goto/setpos`, `setx`, `sety`, `setheading/seth`, `home`, `circle`, `dot`, `color`, `pencolor`, `fillcolor`, `begin_fill`, `end_fill`, `pensize/width`, `speed`, `hideturtle/ht`, `showturtle/st`, `clear`, `reset`, `bgcolor`, `write`, `Screen`, `Turtle`.
   - Có thanh điều chỉnh tốc độ vẽ (Chậm / Vừa / Vẽ ngay lập tức), nút Xóa, và nút **Tải hình vẽ PNG**.
3. **Trình soạn thảo Code thân thiện Mobile + Desktop**:
   - Đánh số dòng, tô màu cú pháp Python, tự thụt lề 4 dấu cách sau dấu `:`, nút Khôi phục code mẫu, Phóng to toàn màn hình.
   - **Desktop**: Giao diện 2 cột có thể kéo đổi kích thước (Trái: Code Editor | Phải: Tab `Kết quả Console` / `Đồ họa Turtle` / `Bộ Test case`).
   - **Mobile**: Giao diện dạng Tab chuyển đổi gọn gàng + **Thanh phím tắt ký tự nhanh** (`Tab`, `:`, `()`, `[]`, `""`, `=`, `+`, `-`, `*`, `/`, `<`, `>`, `#`) đặt ngay trên bàn phím để học sinh gõ Python dễ dàng trên điện thoại.
4. **Hệ thống bài tập lập trình chấm Test case tự động (`python_practice`)**:
   - Kích hoạt dạng câu hỏi `python_practice` (đã khai báo enum từ Phase 1) trong cả `quick_exercise` của bài học và bài Test cuối khóa (tùy chọn).
   - Hỗ trợ **Test mẫu hiển thị (visible tests)** để học sinh tự thử nghiệm và **Test chấm ẩn (hidden tests)** để đánh giá thuật toán/biên dữ liệu (HSG).
   - Bảo mật Test ẩn trên trình duyệt: RPC chỉ gửi `stdin` + mã băm chuẩn hóa (`expected_sha256`) cho test ẩn (không gửi plaintext đáp án) để học sinh không xem lén kết quả mong đợi qua Network tab!
   - Lưu lịch sử chạy, mã nguồn gần nhất và trạng thái `is_all_passed` vào bảng `python_practice_runs` (và bản nháp tự lưu trong `localStorage`).
5. **Kích hoạt Block `python_playground` trong bài học & Sân chơi `/sandbox/python`**:
   - Thay placeholder `python_playground` ở Phase 1 bằng trình chạy tương tác thật (chế độ `standard` hoặc `turtle`).
   - Xây dựng trang `/sandbox/python` cho học sinh lập trình tự do và lưu/quản lý các đoạn code cá nhân (`python_saved_snippets`, giới hạn 50 snippet/học sinh).
6. **Trình soạn đề Python cho Giáo viên (`/admin/questions`)**:
   - Form soạn đề `python_practice`: nhập đề bài, code khung khởi đầu, lời giải mẫu, danh sách test hiển thị & test ẩn, chọn chế độ so khớp kết quả (`trimmed_lines`, `exact`, `float_tolerance`).
   - Bắt buộc có nút **"Chạy thử lời giải mẫu"** ngay trong trang quản trị để giáo viên kiểm chứng 100% test case đều PASS trước khi xuất bản cho học sinh.

### Ngoài phạm vi
- Chấm XP/Huy hiệu khi pass bài Python → đặt sẵn hook gọi RPC ở Phase 3.
- Gia sư AI giải thích lỗi code Python → tích hợp vào ngăn kéo bên cạnh Editor ở Phase 4.

---

## 2. Kiến trúc Thực thi & Cô lập (Worker Architecture)

```mermaid
flowchart TB
    UI["Main Thread (React 19)\nCode Editor + Stdin Input + Console + Turtle Canvas"]
    MGR["PyodideRunner Manager (lib/python/runner.ts)\nTimeout Guard (5s/3s) + Worker Pool"]
    WK["Web Worker (pyodide.worker.ts)\nPyodide WASM Runtime + Turtle Shim + Stdin/Stdout Redirect"]
    DB["Supabase RPC\nget_python_exercise / record_python_submission"]

    UI -->|"run(code, stdin, mode)"| MGR
    MGR -->|"postMessage(EXEC)"| WK
    WK -->|"STDOUT / STDERR / TURTLE_OPS / RESULT"| MGR
    MGR -->|"onTimeout -> worker.terminate() & respawn"| WK
    MGR --> UI
    UI -->|"Sau khi chạy test suite"| DB
```

### Quy tắc kỹ thuật bắt buộc
1. **Nguồn Pyodide**: Tải từ jsDelivr CDN phiên bản ghim cố định (VD: `https://cdn.jsdelivr.net/pyodide/v0.27.5/full/`) và cấu hình `NEXT_PUBLIC_PYODIDE_BASE_URL` để dễ chuyển sang self-host trên Cloudflare R2 nếu mạng phòng máy trường chặn CDN công cộng!
2. **Xử lý `input()` an toàn không cần `SharedArrayBuffer`**:
   - Không phụ thuộc COOP/COEP headers (vì header đó làm hỏng nhúng YouTube & iSpring iframe!).
   - Thay vào đó: redirect `sys.stdin` bằng `io.StringIO(stdinText)`. Nếu học sinh gọi `input()` khi ô Dữ liệu đầu vào đang trống ở chế độ chạy tự do, bắt `EOFError` và hiển thị hộp nhắc trực quan: *"Chương trình của em có dùng lệnh `input()`. Hãy nhập dữ liệu đầu vào vào ô **Dữ liệu nhập (Input)** bên cạnh (mỗi dòng 1 giá trị) rồi bấm Chạy lại nhé!"*
3. **Chuẩn hóa so khớp kết quả (`checker_mode`)**:
   - `trimmed_lines` (mặc định): cắt khoảng trắng cuối mỗi dòng, xóa dòng trống thừa ở cuối chuỗi, chuẩn hóa `\r\n` → `\n`.
   - `exact`: so khớp chính xác từng ký tự.
   - `float_tolerance`: so khớp từng token số thực với sai số `tolerance` (mặc định `1e-4`).
4. **Bảo vệ Test ẩn (Zero-Server-Cost Integrity)**:
   - Khi học sinh mở bài tập `python_practice`, RPC `get_python_exercise` trả về:
     - `visible_tests`: `{ id, stdin, expected_output, note }`
     - `hidden_tests`: `{ id, stdin, expected_sha256, checker_mode, float_tolerance }` *(KHÔNG trả `expected_output`)*
   - Worker chạy từng test ẩn → chuẩn hóa output → băm SHA-256 (`crypto.subtle.digest`) → so khớp với `expected_sha256`.
   - Với `float_tolerance`, cho phép định dạng làm tròn chuẩn trước khi băm (VD: quy ước đề bài in 2 chữ số thập phân `f"{x:.2f}"`).

---

## 3. Cơ sở Dữ liệu Phase 2 (`supabase/migrations/0003_python_sandbox.sql`)

### Các bảng mới
1. **`public.python_practice_runs`**
   - `id UUID PK DEFAULT gen_random_uuid()`
   - `school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE`
   - `student_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE`
   - `question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE`
   - `source_code TEXT NOT NULL`
   - `passed_tests INT NOT NULL DEFAULT 0`
   - `total_tests INT NOT NULL DEFAULT 0`
   - `is_all_passed BOOLEAN NOT NULL DEFAULT false`
   - `execution_time_ms INT`
   - `attempts_count INT NOT NULL DEFAULT 1`
   - `first_passed_at TIMESTAMPTZ`
   - `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`
   - `UNIQUE (student_id, question_id)`

2. **`public.python_saved_snippets`** (Code tự do lưu tại `/sandbox/python`)
   - `id UUID PK DEFAULT gen_random_uuid()`
   - `school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE`
   - `user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE`
   - `title TEXT NOT NULL`, `mode TEXT NOT NULL DEFAULT 'standard' CHECK (mode IN ('standard', 'turtle'))`
   - `source_code TEXT NOT NULL DEFAULT ''`, `stdin_text TEXT NOT NULL DEFAULT ''`
   - `created_at TIMESTAMPTZ NOT NULL DEFAULT now()`, `updated_at TIMESTAMPTZ NOT NULL DEFAULT now()`
   - Giới hạn tối đa 50 snippet/user (kiểm tra trong Server Action / trigger).

### RLS, Hardened Grants & RPCs
- Bật RLS (`initPlan`) + `GRANT SELECT, INSERT, UPDATE, DELETE` có điều kiện `user_id = (SELECT auth.uid())` cho `python_saved_snippets`.
- `python_practice_runs`: `student` chỉ `SELECT` bài của mình; ghi nhận kết quả qua RPC `record_python_submission` (`SECURITY DEFINER`); `teacher`/`admin` được `SELECT` học sinh trong trường/lớp mình phụ trách.
- **RPC `public.get_python_exercise(p_question_id UUID) -> JSONB`**:
  - Kiểm tra câu hỏi có `question_type = 'python_practice'` và cùng `school_id`.
  - Trả về `prompt_html`, `starter_code`, `mode`, `time_limit_ms`, `visible_tests`, `hidden_tests` (chỉ có `id`, `stdin`, `expected_sha256`, `checker_mode`), và lần chạy gần nhất của học sinh trong `python_practice_runs`.
  - Chỉ trả `reference_solution` khi caller là `teacher`/`admin` HOẶC học sinh đã `is_all_passed = true` và đề cho phép xem lời giải mẫu.
- **RPC `public.record_python_submission(p_question_id UUID, p_source_code TEXT, p_passed_tests INT, p_total_tests INT, p_execution_time_ms INT, p_block_id UUID DEFAULT NULL) -> JSONB`**:
  - Upsert `python_practice_runs` (tăng `attempts_count`, giữ nguyên `first_passed_at` nếu đã từng pass).
  - Nếu có `p_block_id` và `is_all_passed = true`, tự động cập nhật `lesson_progress.exercises_state_json[p_block_id]` (để tính tiến độ bài học).
  - Đặt điểm móc gọi cộng XP (kích hoạt thật ở Phase 3).

---

## 4. Hợp đồng Dữ liệu JSON Chuẩn (Python Contracts)

### 4.1 `questions` với `question_type = 'python_practice'`

```json
// options_json (công khai cho học sinh qua RPC)
{
  "mode": "standard",
  "starter_code": "n = int(input())\n# Viết code của em ở đây\n",
  "time_limit_ms": 3000,
  "checker_mode": "trimmed_lines",
  "allow_solution_after_pass": true,
  "visible_tests": [
    {
      "id": "vt1",
      "stdin": "5\n",
      "expected_output": "15",
      "note": "Tổng từ 1 đến 5 là 15"
    },
    {
      "id": "vt2",
      "stdin": "1\n",
      "expected_output": "1",
      "note": "Trường hợp biên n = 1"
    }
  ]
}
```

```json
// answer_key_json (BÍ MẬT — chỉ staff & RPC đọc; RPC tính SHA-256 khi gửi hidden_tests)
{
  "reference_solution": "n = int(input())\nprint(n * (n + 1) // 2)\n",
  "hidden_tests": [
    {
      "id": "ht1",
      "stdin": "100\n",
      "expected_output": "5050"
    },
    {
      "id": "ht2",
      "stdin": "10000\n",
      "expected_output": "50005000"
    }
  ]
}
```

### 4.2 `lesson_blocks` với `block_type = 'python_playground'`
```json
{
  "mode": "turtle",
  "starter_code": "import turtle\nt = turtle.Turtle()\nt.color('#2563eb')\nfor i in range(4):\n    t.forward(100)\n    t.right(90)\n",
  "default_stdin": "",
  "readonly": false,
  "instructions_html": "<p>Thử đổi số lần lặp thành 6 và góc quay thành 60 để vẽ hình lục giác đều!</p>"
}
```

---

## 5. Danh sách File & Component Cần Xây dựng

- **Engine & Worker**:
  - `lib/python/pyodide.worker.ts` — Web Worker tải Pyodide, redirect `stdin`/`stdout`/`stderr`, nạp `turtle` shim, thực thi code & chạy batch test cases.
  - `lib/python/turtle-shim.ts` — Mã nguồn Python mô phỏng module `turtle` đẩy danh sách lệnh vẽ sang Canvas.
  - `lib/python/runner.ts` — Singleton quản lý Worker, hàng đợi chạy, timeout kill-switch & auto-respawn.
  - `lib/python/error-hints.ts` — Bộ dịch gợi ý lỗi Python sang tiếng Việt thân thiện cho học sinh lớp 6–9.
  - `lib/python/normalize.ts` — Chuẩn hóa output + băm SHA-256 đồng nhất với RPC/Server.
- **UI Components**:
  - `components/python/python-code-editor.tsx` — Editor code (dùng CodeMirror 6 hoặc trình editor nhẹ hỗ trợ mobile) + thanh phím tắt ký tự mobile.
  - `components/python/turtle-canvas.tsx` — Canvas vẽ đồ họa Turtle (tốc độ vẽ, replay, tải PNG).
  - `components/python/python-playground-block.tsx` — Thay placeholder `python_playground` trong `lesson-block-renderer.tsx`.
  - `components/python/python-practice-question.tsx` — Chạy thử test mẫu, nộp chấm toàn bộ test (visible + hidden), bảng kết quả từng test, lưu code vào DB & `localStorage`.
- **Routes & Admin**:
  - `app/(student)/sandbox/python/page.tsx` + `view.tsx` — Sân chơi lập trình tự do & quản lý snippet.
  - Cập nhật `components/admin/question-form-dialog.tsx` để hỗ trợ đầy đủ `python_practice` + nút **"Chạy thử bằng lời giải mẫu"** gọi trực tiếp `PyodideRunner`.
- **Seed nội dung mẫu Python**:
  - Ít nhất 2 bài học hoàn chỉnh: 1 bài **Python Cơ bản / Thuật toán** (có `python_playground` + bài tập `python_practice` có visible & hidden test) và 1 bài **Đồ họa Turtle** (vẽ đa giác/hoa văn trực quan trên Canvas).

---

## 6. Tiêu chí Nghiệm thu Giai đoạn 2 (Definition of Done)

- [ ] Migration `0003_python_sandbox.sql` áp dụng sạch, đầy đủ RLS + Hardened Grants; `student` không đọc được `expected_output` của hidden tests.
- [ ] Pyodide tải theo cơ chế lazy (không tải trên trang `/` hoặc khóa Office/SGK không có Python) và chạy mượt trong Web Worker.
- [ ] Thử chạy `while True: pass`: hệ thống tự cắt sau 5 giây, không treo trình duyệt, hiện thông báo lỗi vòng lặp vô hạn tiếng Việt và lần chạy tiếp theo vẫn hoạt động ngay.
- [ ] Thử chạy chương trình dùng `input()` và `print()`: nhận đúng dữ liệu đầu vào nhiều dòng, hiển thị gợi ý lỗi tiếng Việt khi gõ sai cú pháp.
- [ ] Thử chạy mã vẽ **Turtle** (hình vuông, vòng tròn tô màu, vòng lặp vẽ sao): vẽ đúng trên `<canvas>`, điều chỉnh được tốc độ vẽ và tải được file `.png`.
- [ ] Bài tập `python_practice` chấm đúng cả visible tests lẫn hidden tests, lưu trạng thái pass vào `python_practice_runs` và tự đánh dấu pass block tương ứng trong `lesson_progress`.
- [ ] Giáo viên tạo được câu hỏi `python_practice` trong `/admin/questions` và bấm **"Chạy thử lời giải mẫu"** kiểm chứng PASS trước khi lưu.
- [ ] Giao diện `/sandbox/python` và khối Python trong bài học thao tác tốt trên cả Desktop (2 cột) và Mobile (tab + thanh phím tắt ký tự).
- [ ] Chạy xanh `yarn lint`, `yarn typecheck`, `yarn build`, và cập nhật `docs/design/PROGRESS-TRACKER.md`.
