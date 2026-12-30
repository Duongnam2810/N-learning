"use client";

import { Button, Select } from "@/components/ui";
import { formatFileSize } from "@/lib/utils";
import { ATTACHMENT_ROLE_LABELS, type AttachmentRole } from "@/types/database";
import { FileText, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

export interface UploadedAttachment {
  id?: string;
  attachment_role: AttachmentRole;
  title: string;
  file_url: string;
  storage_key: string;
  mime_type: string;
  file_size_bytes: number;
}

export function AttachmentUploader({
  attachments,
  onChange,
}: {
  attachments: UploadedAttachment[];
  onChange: (next: UploadedAttachment[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [selectedRole, setSelectedRole] = useState<AttachmentRole>("starter_file");

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) {
      toast.error("Tệp đính kèm tối đa 50MB");
      return;
    }

    setUploading(true);
    try {
      const res = await fetch("/api/r2/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "attachment",
          filename: file.name,
          contentType: file.type || "application/octet-stream",
          folder: "attachments",
        }),
      });
      const signed = await res.json();
      if (!res.ok) throw new Error(signed.error || "Không tạo được đường dẫn tải lên");

      const putRes = await fetch(signed.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type || "application/octet-stream" },
        body: file,
      });
      if (!putRes.ok) throw new Error("Tải tệp lên Cloudflare R2 thất bại");

      onChange([
        ...attachments,
        {
          attachment_role: selectedRole,
          title: file.name,
          file_url: signed.publicUrl,
          storage_key: signed.key,
          mime_type: file.type || "application/octet-stream",
          file_size_bytes: file.size,
        },
      ]);
      toast.success(`Đã đính kèm ${file.name}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lỗi tải tài liệu");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-[200px] flex-1">
          <Select
            label="Phân loại file đính kèm"
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value as AttachmentRole)}
            options={[
              { value: "starter_file", label: ATTACHMENT_ROLE_LABELS.starter_file },
              { value: "solution_file", label: ATTACHMENT_ROLE_LABELS.solution_file },
              { value: "reference", label: ATTACHMENT_ROLE_LABELS.reference },
            ]}
          />
        </div>
        <div>
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.zip,.py,.txt,.png,.jpg,.jpeg"
            className="hidden"
            onChange={handleFile}
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            isLoading={uploading}
            onClick={() => inputRef.current?.click()}
          >
            <Upload className="h-3.5 w-3.5" />
            Tải file lên R2
          </Button>
        </div>
      </div>

      {attachments.length > 0 && (
        <div className="space-y-1.5">
          {attachments.map((att, idx) => (
            <div
              key={`${att.storage_key}-${idx}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs"
            >
              <div className="flex min-w-0 items-center gap-2">
                <FileText className="h-4 w-4 shrink-0 text-primary" />
                <span className="truncate font-medium">{att.title}</span>
                <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-2xs font-medium text-primary">
                  {ATTACHMENT_ROLE_LABELS[att.attachment_role]}
                </span>
                <span className="shrink-0 text-muted-foreground">
                  ({formatFileSize(att.file_size_bytes)})
                </span>
              </div>
              <button
                type="button"
                aria-label={`Xóa tệp ${att.title}`}
                onClick={() => onChange(attachments.filter((_, i) => i !== idx))}
                className="text-destructive hover:underline"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
