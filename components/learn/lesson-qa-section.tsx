"use client";

import {
  deleteOwnLessonCommentAction,
  moderateLessonCommentAction,
  postLessonCommentAction,
} from "@/app/(student)/phase3-actions";
import { TitleBadge } from "@/components/gamification/title-badge";
import { Badge, Button, Card, CardContent, Textarea } from "@/components/ui";
import { formatDate } from "@/lib/utils";
import type { LessonCommentItem, Profile } from "@/types/database";
import { Eye, EyeOff, MessageSquare, Pin, Reply, Send, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

export function LessonQaSection({
  lessonId,
  courseSlug,
  lessonSlug,
  profile,
  comments,
}: {
  lessonId: string;
  courseSlug: string;
  lessonSlug: string;
  profile: Profile;
  comments: LessonCommentItem[];
}) {
  const router = useRouter();
  const [newContent, setNewContent] = useState("");
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState("");
  const [isPending, startTransition] = useTransition();

  const isStaff = profile.role === "teacher" || profile.role === "admin";
  const topLevel = comments
    .filter((c) => !c.parent_id)
    .sort((a, b) => Number(b.is_pinned) - Number(a.is_pinned));

  function handlePost(parentId?: string | null) {
    const content = parentId ? replyContent : newContent;
    if (content.trim().length < 2) {
      toast.error("Vui lòng nhập ít nhất 2 ký tự");
      return;
    }

    startTransition(async () => {
      const res = await postLessonCommentAction({
        lessonId,
        courseSlug,
        lessonSlug,
        content,
        parentId: parentId || null,
      });
      if (res.error) {
        toast.error(res.error);
        return;
      }
      if (parentId) {
        setReplyContent("");
        setReplyingTo(null);
      } else {
        setNewContent("");
      }
      toast.success(parentId ? "Đã gửi câu trả lời!" : "Đã đăng câu hỏi!");
      router.refresh();
    });
  }

  function handleModerate(commentId: string, opts: { isPinned?: boolean; isHidden?: boolean }) {
    startTransition(async () => {
      const res = await moderateLessonCommentAction({
        commentId,
        courseSlug,
        lessonSlug,
        ...opts,
      });
      if (res.error) toast.error(res.error);
      else router.refresh();
    });
  }

  function handleDelete(commentId: string) {
    if (!confirm("Xóa bình luận này?")) return;
    startTransition(async () => {
      const res = await deleteOwnLessonCommentAction({ commentId, courseSlug, lessonSlug });
      if (res.error) toast.error(res.error);
      else {
        toast.success("Đã xóa bình luận");
        router.refresh();
      }
    });
  }

  return (
    <Card>
      <CardContent className="space-y-5 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <MessageSquare className="h-4 w-4 text-primary" aria-hidden="true" />
            Hỏi đáp &amp; Thảo luận bài học ({topLevel.length})
          </h2>
          <span className="text-2xs text-muted-foreground">
            Giao tiếp lịch sự, tôn trọng thầy/cô và bạn bè
          </span>
        </div>

        {/* New question box */}
        <div className="space-y-2.5">
          <Textarea
            label="Đặt câu hỏi hoặc chia sẻ cách làm hay về bài học này"
            rows={2}
            placeholder="Ví dụ: Em chưa hiểu rõ phần công thức =AVERAGE(...) ở mục 2..."
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
          />
          <div className="flex justify-end">
            <Button
              type="button"
              size="sm"
              isLoading={isPending}
              onClick={() => handlePost(null)}
            >
              <Send className="h-3.5 w-3.5" />
              Gửi câu hỏi
            </Button>
          </div>
        </div>

        {/* Thread list */}
        <div className="space-y-3">
          {topLevel.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border py-6 text-center text-xs text-muted-foreground">
              Chưa có câu hỏi nào. Hãy là người đầu tiên đặt câu hỏi nếu em còn vướng mắc nhé!
            </p>
          ) : (
            topLevel.map((comment) => {
              const replies = comments.filter((c) => c.parent_id === comment.id);
              return (
                <div
                  key={comment.id}
                  className={`space-y-3 rounded-xl border p-4 ${
                    comment.is_hidden
                      ? "border-destructive/30 bg-destructive/5 opacity-70"
                      : comment.is_pinned
                        ? "border-primary/40 bg-primary/5"
                        : "border-border bg-background"
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="font-bold text-foreground">{comment.author_name}</span>
                        {comment.author_role !== "student" ? (
                          <Badge variant="primary" className="text-2xs">
                            Giáo viên
                          </Badge>
                        ) : (
                          <TitleBadge
                            name={comment.author_title_name}
                            color={comment.author_title_color}
                          />
                        )}
                        {comment.is_pinned && (
                          <Badge variant="warning" className="gap-1 text-2xs">
                            <Pin className="h-3 w-3" />
                            Giáo viên ghim
                          </Badge>
                        )}
                        {comment.is_hidden && (
                          <Badge variant="destructive" className="text-2xs">
                            Đã ẩn
                          </Badge>
                        )}
                        <span className="text-2xs text-muted-foreground">
                          · {formatDate(comment.created_at, true)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            setReplyingTo(replyingTo === comment.id ? null : comment.id)
                          }
                        >
                          <Reply className="h-3.5 w-3.5" />
                          Trả lời
                        </Button>
                        {isStaff && (
                          <>
                            <Button
                              type="button"
                              size="icon-sm"
                              variant="ghost"
                              aria-label={comment.is_pinned ? "Bỏ ghim" : "Ghim câu trả lời"}
                              disabled={isPending}
                              onClick={() =>
                                handleModerate(comment.id, { isPinned: !comment.is_pinned })
                              }
                            >
                              <Pin
                                className={`h-3.5 w-3.5 ${
                                  comment.is_pinned ? "text-warning" : "text-muted-foreground"
                                }`}
                              />
                            </Button>
                            <Button
                              type="button"
                              size="icon-sm"
                              variant="ghost"
                              aria-label={comment.is_hidden ? "Hiện lại" : "Ẩn bình luận"}
                              disabled={isPending}
                              onClick={() =>
                                handleModerate(comment.id, { isHidden: !comment.is_hidden })
                              }
                            >
                              {comment.is_hidden ? (
                                <Eye className="h-3.5 w-3.5 text-success" />
                              ) : (
                                <EyeOff className="h-3.5 w-3.5 text-muted-foreground" />
                              )}
                            </Button>
                          </>
                        )}
                        {(isStaff || comment.user_id === profile.id) && (
                          <Button
                            type="button"
                            size="icon-sm"
                            variant="ghost"
                            aria-label="Xóa bình luận"
                            disabled={isPending}
                            onClick={() => handleDelete(comment.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-destructive" />
                          </Button>
                        )}
                      </div>
                    </div>

                    <p className="whitespace-pre-wrap text-sm text-foreground">{comment.content}</p>
                  </div>

                  {/* Replies */}
                  {replies.length > 0 && (
                    <div className="space-y-2 border-l-2 border-primary/25 pl-4">
                      {replies.map((rep) => (
                        <div
                          key={rep.id}
                          className={`rounded-lg border p-3 text-xs ${
                            rep.is_hidden
                              ? "border-destructive/30 bg-destructive/5 opacity-70"
                              : "border-border bg-card"
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-bold text-foreground">{rep.author_name}</span>
                              {rep.author_role !== "student" ? (
                                <Badge variant="primary" className="text-2xs">
                                  Giáo viên
                                </Badge>
                              ) : (
                                <TitleBadge
                                  name={rep.author_title_name}
                                  color={rep.author_title_color}
                                />
                              )}
                              <span className="text-2xs text-muted-foreground">
                                · {formatDate(rep.created_at, true)}
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              {isStaff && (
                                <button
                                  type="button"
                                  aria-label={rep.is_hidden ? "Hiện trả lời" : "Ẩn trả lời"}
                                  onClick={() =>
                                    handleModerate(rep.id, { isHidden: !rep.is_hidden })
                                  }
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                                >
                                  {rep.is_hidden ? (
                                    <Eye className="h-3.5 w-3.5 text-success-text" />
                                  ) : (
                                    <EyeOff className="h-3.5 w-3.5" />
                                  )}
                                </button>
                              )}
                              {(isStaff || rep.user_id === profile.id) && (
                                <button
                                  type="button"
                                  aria-label="Xóa trả lời"
                                  onClick={() => handleDelete(rep.id)}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-destructive-text transition-colors hover:bg-destructive/10"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                          <p className="mt-1.5 whitespace-pre-wrap text-sm text-foreground">
                            {rep.content}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {replyingTo === comment.id && (
                    <div className="space-y-2 border-l-2 border-primary/40 pl-4">
                      <Textarea
                        rows={2}
                        aria-label={`Nội dung trả lời ${comment.author_name}`}
                        placeholder={`Trả lời ${comment.author_name}...`}
                        value={replyContent}
                        onChange={(e) => setReplyContent(e.target.value)}
                      />
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          isLoading={isPending}
                          onClick={() => handlePost(comment.id)}
                        >
                          Gửi trả lời
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setReplyingTo(null)}
                        >
                          Hủy
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </CardContent>
    </Card>
  );
}
