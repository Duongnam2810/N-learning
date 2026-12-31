"use client";

import { cn } from "@/lib/utils";
import ImageExt from "@tiptap/extension-image";
import LinkExt from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Code,
  Code2,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
} from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: string;
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = "Nhập nội dung... (Hỗ trợ công thức LaTeX dạng $2^8 = 256$ hoặc $$x = \\frac{a}{b}$$)",
  minHeight = "200px",
}: RichTextEditorProps) {
  const imgInputRef = useRef<HTMLInputElement>(null);
  const [uploadingImg, setUploadingImg] = useState(false);

  const editor = useEditor({
    extensions: [
      StarterKit,
      LinkExt.configure({ openOnClick: false }),
      ImageExt.configure({ HTMLAttributes: { class: "rounded-lg max-w-full my-2" } }),
      Placeholder.configure({ placeholder }),
    ],
    content: value || "",
    immediatelyRender: false,
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getHTML());
    },
    editorProps: {
      attributes: {
        class: "prose prose-sm max-w-none p-3 focus:outline-none",
        style: `min-height: ${minHeight}`,
      },
    },
  });

  async function handleImageFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !editor) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ảnh minh họa tối đa 5MB");
      return;
    }

    setUploadingImg(true);
    try {
      const res = await fetch("/api/r2/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "image",
          filename: file.name,
          contentType: file.type || "image/png",
          folder: "images",
        }),
      });
      const signed = await res.json();
      if (!res.ok) throw new Error(signed.error || "Không tạo được link tải ảnh");

      const putRes = await fetch(signed.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type || "image/png" },
        body: file,
      });
      if (!putRes.ok) throw new Error("Tải ảnh lên Cloudflare R2 thất bại (kiểm tra CORS)");

      editor.chain().focus().setImage({ src: signed.publicUrl, alt: file.name }).run();
      toast.success("Đã chèn ảnh minh họa");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lỗi tải ảnh");
    } finally {
      setUploadingImg(false);
      if (imgInputRef.current) imgInputRef.current.value = "";
    }
  }

  function addLink() {
    if (!editor) return;
    const url = window.prompt("Nhập đường dẫn (https://...):");
    if (!url) return;
    editor.chain().focus().setLink({ href: url }).run();
  }

  if (!editor) {
    return (
      <div className="rounded-lg border border-input bg-card p-3 text-xs text-muted-foreground">
        Đang khởi tạo trình soạn thảo...
      </div>
    );
  }

  const btn = (active: boolean) =>
    cn(
      "flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
      active && "bg-primary/15 text-primary",
    );

  return (
    <div className="overflow-hidden rounded-lg border border-input bg-card shadow-card">
      <div className="flex flex-wrap items-center gap-1 border-b border-border bg-muted/40 px-2 py-1.5">
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={btn(editor.isActive("bold"))}
          aria-label="In đậm"
          title="In đậm"
        >
          <Bold className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={btn(editor.isActive("italic"))}
          aria-label="In nghiêng"
          title="In nghiêng"
        >
          <Italic className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={btn(editor.isActive("heading", { level: 2 }))}
          aria-label="Tiêu đề lớn"
          title="Tiêu đề lớn"
        >
          <Heading2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          className={btn(editor.isActive("heading", { level: 3 }))}
          aria-label="Tiêu đề nhỏ"
          title="Tiêu đề nhỏ"
        >
          <Heading3 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={btn(editor.isActive("bulletList"))}
          aria-label="Danh sách gạch đầu dòng"
          title="Danh sách gạch đầu dòng"
        >
          <List className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={btn(editor.isActive("orderedList"))}
          aria-label="Danh sách đánh số"
          title="Danh sách đánh số"
        >
          <ListOrdered className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={btn(editor.isActive("blockquote"))}
          aria-label="Trích dẫn / Lưu ý"
          title="Trích dẫn / Lưu ý"
        >
          <Quote className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleCode().run()}
          className={btn(editor.isActive("code"))}
          aria-label="Mã inline"
          title="Mã inline"
        >
          <Code className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleCodeBlock().run()}
          className={btn(editor.isActive("codeBlock"))}
          aria-label="Khối mã Python / HTML"
          title="Khối mã Python / HTML"
        >
          <Code2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={addLink}
          className={btn(editor.isActive("link"))}
          aria-label="Chèn liên kết"
          title="Chèn liên kết"
        >
          <Link2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={uploadingImg}
          onClick={() => imgInputRef.current?.click()}
          className={btn(false)}
          aria-label="Tải ảnh minh họa lên R2"
          title="Tải ảnh minh họa lên R2"
        >
          <ImagePlus className="h-3.5 w-3.5" />
        </button>
        <input
          ref={imgInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleImageFile}
        />
        <span className="ml-auto hidden pr-1 text-2xs text-muted-foreground sm:inline">
          Hỗ trợ LaTeX: $2^n$ hoặc $$a/b$$
        </span>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
