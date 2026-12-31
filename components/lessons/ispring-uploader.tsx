"use client";

import { AnimatedProgress, Button } from "@/components/ui";
import { unzipSync } from "fflate";
import { CheckCircle2, FileArchive, Trash2, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

const MIME_BY_EXT: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".htm": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".eot": "application/vnd.ms-fontobject",
  ".otf": "font/otf",
  ".txt": "text/plain; charset=utf-8",
};

function guessMime(filename: string): string | null {
  const dot = filename.lastIndexOf(".");
  if (dot === -1) return null;
  return MIME_BY_EXT[filename.slice(dot).toLowerCase()] || null;
}

interface ISpringUploaderProps {
  entryUrl: string;
  storagePrefix: string;
  onChange: (next: { entryUrl: string; storagePrefix: string }) => void;
}

export function ISpringUploader({ entryUrl, storagePrefix, onChange }: ISpringUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState("");

  async function handleZipSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".zip")) {
      toast.error("Vui lòng chọn file .zip xuất HTML5 từ iSpring");
      return;
    }
    if (file.size > 150 * 1024 * 1024) {
      toast.error("Gói iSpring .zip tối đa 150MB");
      return;
    }

    setUploading(true);
    setProgress(5);
    setStatusText("Đang giải nén gói iSpring HTML5 trên trình duyệt...");

    try {
      const buf = new Uint8Array(await file.arrayBuffer());
      const unzipped = unzipSync(buf);

      const rawEntries = Object.entries(unzipped).filter(
        ([name, data]) =>
          !name.endsWith("/") &&
          !name.startsWith("__MACOSX/") &&
          !name.includes("..") &&
          data.byteLength > 0,
      );

      if (rawEntries.length === 0) {
        throw new Error("File .zip rỗng hoặc không hợp lệ");
      }
      if (rawEntries.length > 1500) {
        throw new Error("Gói chứa quá nhiều tệp (tối đa 1.500 tệp)");
      }

      // Strip single shared root folder if teacher zipped the outer directory
      const firstSegments = new Set(rawEntries.map(([name]) => name.split("/")[0]));
      const stripRoot =
        firstSegments.size === 1 && rawEntries.every(([name]) => name.includes("/"));

      const files: Array<{ relativePath: string; contentType: string; bytes: Uint8Array }> = [];
      for (const [origName, bytes] of rawEntries) {
        const cleanPath = stripRoot ? origName.split("/").slice(1).join("/") : origName;
        const mime = guessMime(cleanPath);
        if (!mime) continue; // skip unsupported OS files like .DS_Store / .swf
        files.push({ relativePath: cleanPath, contentType: mime, bytes });
      }

      const entryFile =
        files.find((f) => f.relativePath.toLowerCase() === "index.html") ||
        files.find((f) => f.relativePath.toLowerCase() === "res/index.html") ||
        files.find((f) => f.relativePath.toLowerCase().endsWith("/index.html"));

      if (!entryFile) {
        throw new Error("Không tìm thấy tệp index.html trong gói iSpring HTML5");
      }

      const packageId = `isp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const signedList: Array<{
        relativePath: string;
        uploadUrl: string;
        publicUrl: string;
        contentType: string;
        bytes: Uint8Array;
      }> = [];
      let prefix = "";

      // Request presigned URLs in batches of 50
      setStatusText(`Đang xin đường dẫn tải lên cho ${files.length} tệp...`);
      for (let i = 0; i < files.length; i += 50) {
        const batch = files.slice(i, i + 50);
        const res = await fetch("/api/r2/presign", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kind: "ispring_batch",
            packageId,
            files: batch.map((b) => ({ relativePath: b.relativePath, contentType: b.contentType })),
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Không tạo được presigned URLs");
        prefix = data.prefix;
        for (let j = 0; j < batch.length; j++) {
          signedList.push({
            ...batch[j],
            uploadUrl: data.files[j].uploadUrl,
            publicUrl: data.files[j].publicUrl,
          });
        }
      }

      // Parallel direct upload to R2 (concurrency = 8)
      let uploaded = 0;
      const concurrency = 8;
      let cursor = 0;

      async function worker() {
        while (cursor < signedList.length) {
          const item = signedList[cursor++];
          const putRes = await fetch(item.uploadUrl, {
            method: "PUT",
            headers: { "Content-Type": item.contentType },
            body: new Blob([item.bytes as BlobPart], { type: item.contentType }),
          });
          if (!putRes.ok) {
            throw new Error(`Tải tệp ${item.relativePath} lên R2 thất bại (kiểm tra CORS R2)`);
          }
          uploaded++;
          setProgress(Math.round((uploaded / signedList.length) * 100));
          setStatusText(`Đang tải trực tiếp lên Cloudflare R2: ${uploaded}/${signedList.length} tệp`);
        }
      }

      await Promise.all(Array.from({ length: Math.min(concurrency, signedList.length) }, worker));

      const finalEntry = signedList.find((s) => s.relativePath === entryFile.relativePath);
      if (!finalEntry) throw new Error("Không xác định được URL index.html");

      onChange({ entryUrl: finalEntry.publicUrl, storagePrefix: prefix });
      toast.success(`Đã tải thành công gói iSpring (${files.length} tệp)!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lỗi xử lý gói iSpring .zip");
    } finally {
      setUploading(false);
      setStatusText("");
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-dashed border-border bg-muted/20 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <FileArchive className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <div>
            <p className="text-sm font-medium">Game PowerPoint iSpring (HTML5 .zip)</p>
            <p className="text-xs text-muted-foreground">
              Giải nén ngay trên trình duyệt và đẩy trực tiếp lên Cloudflare R2 (không giới hạn 4.5MB).
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept=".zip"
            className="hidden"
            onChange={handleZipSelect}
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            isLoading={uploading}
            onClick={() => inputRef.current?.click()}
          >
            <Upload className="h-4 w-4" />
            {entryUrl ? "Thay gói .zip mới" : "Chọn file iSpring .zip"}
          </Button>
          {entryUrl && !uploading && (
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              className="text-destructive"
              onClick={() => onChange({ entryUrl: "", storagePrefix: "" })}
              aria-label="Gỡ gói iSpring"
              title="Gỡ gói iSpring"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {uploading && (
        <div className="space-y-1.5">
          <AnimatedProgress value={progress} />
          <p className="text-xs text-muted-foreground">
            {statusText} ({progress}%)
          </p>
        </div>
      )}

      {entryUrl && !uploading && (
        <div className="flex items-center gap-2 rounded-lg bg-success/10 px-3 py-2 text-xs text-success">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span className="truncate">
            Đã sẵn sàng: <strong>{entryUrl}</strong>
          </span>
          {storagePrefix && <span className="sr-only">{storagePrefix}</span>}
        </div>
      )}
    </div>
  );
}
