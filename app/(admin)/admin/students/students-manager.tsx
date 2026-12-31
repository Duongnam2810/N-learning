"use client";

import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
} from "@/components/ui";
import { formatDate } from "@/lib/utils";
import type { Profile, SchoolClass } from "@/types/database";
import {
  Copy,
  Download,
  FileSpreadsheet,
  KeyRound,
  Lock,
  Plus,
  Search,
  Unlock,
  Upload,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  createStudentAction,
  resetStudentPasswordAction,
  toggleStudentLockAction,
  updateStudentClassAction,
} from "./actions";

interface CreatedAccount {
  row?: number;
  student_code: string;
  full_name: string;
  class_name: string;
  username: string;
  password: string;
}

export function StudentsManager({
  students,
  classes,
}: {
  students: Profile[];
  classes: SchoolClass[];
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [classFilter, setClassFilter] = useState("all");
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    created: CreatedAccount[];
    errors: Array<{ row: number; reason: string }>;
  } | null>(null);
  const [latestPassword, setLatestPassword] = useState<{
    name: string;
    username: string;
    password: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const filtered = students.filter((s) => {
    if (typeFilter !== "all" && s.student_type !== typeFilter) return false;
    if (classFilter !== "all" && s.class_id !== classFilter) return false;
    const q = search.trim().toLowerCase();
    return (
      !q ||
      s.full_name.toLowerCase().includes(q) ||
      s.username.toLowerCase().includes(q) ||
      (s.student_code || "").toLowerCase().includes(q)
    );
  });

  function handleCreateSingle(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    const fullName = String(formData.get("full_name") || "");
    startTransition(async () => {
      const res = await createStudentAction(formData);
      if (!res.ok || !res.data) {
        toast.error(res.error || "Không thể tạo học sinh");
        return;
      }
      setLatestPassword({
        name: fullName,
        username: res.data.username,
        password: res.data.password,
      });
      toast.success(`Đã tạo tài khoản cho ${fullName}!`);
      form.reset();
      router.refresh();
    });
  }

  async function handleImportExcel(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setImportResult(null);

    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/students/import", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Lỗi nhập file Excel");
        return;
      }
      setImportResult(data);
      toast.success(`Đã tạo thành công ${data.created?.length || 0} tài khoản học sinh!`);
      router.refresh();
    } catch {
      toast.error("Không thể gửi file Excel lên máy chủ");
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function downloadCredentialsCsv(rows: CreatedAccount[]) {
    const bom = "\uFEFF";
    const header = ["STT", "Mã HS", "Họ và tên", "Lớp", "Tên đăng nhập", "Mật khẩu tạm"];
    const lines = rows.map((r, idx) =>
      [idx + 1, r.student_code, r.full_name, r.class_name, r.username, r.password]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(","),
    );
    const blob = new Blob([bom + [header.join(","), ...lines].join("\r\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `phieu-tai-khoan-hoc-sinh-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {latestPassword && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-success/40 bg-success/10 p-4 sm:flex-row sm:items-center">
          <div className="text-sm">
            <p className="font-semibold text-success">
              Thông tin đăng nhập mới cho {latestPassword.name}
            </p>
            <p className="mt-0.5 text-foreground">
              Tên đăng nhập:{" "}
              <code className="rounded bg-card px-1.5 py-0.5 font-mono font-semibold">
                {latestPassword.username}
              </code>{" "}
              · Mật khẩu tạm:{" "}
              <code className="rounded bg-card px-1.5 py-0.5 font-mono font-semibold">
                {latestPassword.password}
              </code>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                navigator.clipboard.writeText(
                  `${latestPassword.name} | TK: ${latestPassword.username} | MK: ${latestPassword.password}`,
                );
                toast.success("Đã sao chép thông tin tài khoản");
              }}
            >
              <Copy className="h-3.5 w-3.5" />
              Sao chép
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setLatestPassword(null)}>
              Đóng
            </Button>
          </div>
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 text-success" />
              Nhập danh sách Học sinh hàng loạt từ Excel (.xlsx)
            </CardTitle>
            <CardDescription>
              Tự động tạo lớp còn thiếu, gán nhóm học sinh trường và xuất phiếu tài khoản phát lớp.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/api/students/template"
              className="inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-accent sm:h-8"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Tải file mẫu Excel
            </a>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx"
              className="hidden"
              onChange={handleImportExcel}
            />
            <Button size="sm" isLoading={importing} onClick={() => fileInputRef.current?.click()}>
              <Upload className="h-4 w-4" />
              Chọn file Excel & Import
            </Button>
          </div>
        </CardHeader>

        {importResult && (
          <CardContent className="space-y-3 border-t border-border pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm">
                <Badge variant="success">Tạo thành công: {importResult.created.length}</Badge>
                {importResult.errors.length > 0 && (
                  <Badge variant="destructive">Lỗi: {importResult.errors.length}</Badge>
                )}
              </div>
              {importResult.created.length > 0 && (
                <Button
                  size="sm"
                  variant="success"
                  onClick={() => downloadCredentialsCsv(importResult.created)}
                >
                  <Download className="h-4 w-4" />
                  Tải phiếu tài khoản (CSV)
                </Button>
              )}
            </div>
            {importResult.errors.length > 0 && (
              <div className="max-h-40 overflow-y-auto rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-destructive">
                {importResult.errors.map((err, i) => (
                  <p key={i}>
                    Dòng {err.row}: {err.reason}
                  </p>
                ))}
              </div>
            )}
          </CardContent>
        )}
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Thêm nhanh 1 học sinh trường</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleCreateSingle}
            className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end"
          >
            <Input name="full_name" label="Họ và tên (*)" placeholder="Nguyễn Văn A" required />
            <Select name="class_id" label="Lớp học (*)" required defaultValue={classes[0]?.id || ""}>
              <option value="" disabled>
                -- Chọn lớp --
              </option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} (Khối {c.grade_level})
                </option>
              ))}
            </Select>
            <Input name="student_code" label="Mã HS (tùy chọn)" placeholder="Tự sinh nếu trống" />
            <Input name="date_of_birth" type="date" label="Ngày sinh" />
            <Button type="submit" isLoading={isPending} disabled={classes.length === 0}>
              <Plus className="h-4 w-4" />
              Tạo tài khoản
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Danh sách học sinh ({filtered.length})</CardTitle>
            <CardDescription>Phân tách rõ học sinh trong trường và học sinh tự do</CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên, username, mã HS..."
              className="w-52"
              icon={<Search className="h-4 w-4" />}
            />
            <Select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-40"
              options={[
                { value: "all", label: "Mọi nhóm HS" },
                { value: "school", label: "Học sinh trường" },
                { value: "external", label: "Học sinh tự do" },
              ]}
            />
            <Select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="w-36"
            >
              <option value="all">Tất cả lớp</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  Lớp {c.name}
                </option>
              ))}
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="data-table w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="py-2.5 pr-3">Họ và tên</th>
                  <th className="py-2.5 pr-3">Tên đăng nhập</th>
                  <th className="py-2.5 pr-3">Nhóm</th>
                  <th className="py-2.5 pr-3">Lớp học</th>
                  <th className="py-2.5 pr-3">Trạng thái</th>
                  <th className="py-2.5 pr-3">Đăng nhập gần nhất</th>
                  <th className="py-2.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s.id} className="border-b border-border/60 hover:bg-muted/40">
                    <td className="py-2.5 pr-3 font-medium">
                      {s.full_name}
                      {s.student_code && (
                        <span className="ml-1.5 font-mono text-2xs text-muted-foreground">
                          ({s.student_code})
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-xs text-muted-foreground">
                      @{s.username}
                    </td>
                    <td className="py-2.5 pr-3">
                      <Badge variant={s.student_type === "school" ? "primary" : "secondary"}>
                        {s.student_type === "school" ? "Trường" : "Tự do"}
                      </Badge>
                    </td>
                    <td className="py-2.5 pr-3">
                      <select
                        aria-label={`Lớp của ${s.full_name}`}
                        value={s.class_id || ""}
                        disabled={isPending}
                        onChange={(e) =>
                          startTransition(async () => {
                            const res = await updateStudentClassAction(s.id, e.target.value);
                            if (!res.ok) toast.error(res.error || "Lỗi cập nhật lớp");
                            else {
                              toast.success("Đã cập nhật lớp học sinh");
                              router.refresh();
                            }
                          })
                        }
                        className="rounded-md border border-input bg-card px-2 py-1 text-xs"
                      >
                        <option value="">Tự do (chưa xếp lớp)</option>
                        {classes.map((c) => (
                          <option key={c.id} value={c.id}>
                            Lớp {c.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 pr-3">
                      <Badge variant={s.status === "active" ? "success" : "destructive"}>
                        {s.status === "active" ? "Hoạt động" : "Đã khóa"}
                      </Badge>
                    </td>
                    <td className="py-2.5 pr-3 text-xs text-muted-foreground">
                      {formatDate(s.last_login_at, true)}
                    </td>
                    <td className="py-2.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isPending}
                          onClick={() => {
                            if (!confirm(`Cấp lại mật khẩu mới cho ${s.full_name}?`)) return;
                            startTransition(async () => {
                              const res = await resetStudentPasswordAction(s.id);
                              if (!res.ok || !res.data) toast.error(res.error || "Lỗi");
                              else {
                                setLatestPassword({
                                  name: s.full_name,
                                  username: s.username,
                                  password: res.data.newPassword,
                                });
                              }
                            });
                          }}
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                          Cấp MK
                        </Button>
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          aria-label={s.status === "locked" ? "Mở khóa" : "Khóa tài khoản"}
                          disabled={isPending}
                          onClick={() =>
                            startTransition(async () => {
                              await toggleStudentLockAction(s.id, s.status === "locked");
                              router.refresh();
                            })
                          }
                        >
                          {s.status === "locked" ? (
                            <Unlock className="h-4 w-4 text-success" />
                          ) : (
                            <Lock className="h-4 w-4 text-muted-foreground" />
                          )}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
