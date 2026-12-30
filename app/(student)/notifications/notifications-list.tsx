"use client";

import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/app/(student)/learn/actions";
import { Badge, Button, Card, CardContent, EmptyState } from "@/components/ui";
import { formatDate } from "@/lib/utils";
import type { UserNotification } from "@/types/database";
import { Bell, CheckCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function NotificationsList({ notifications }: { notifications: UserNotification[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Trung tâm thông báo</h1>
          <p className="text-sm text-muted-foreground">
            Cập nhật thông báo lớp học, bài giảng mới và kết quả học tập.
          </p>
        </div>
        {unreadCount > 0 && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            isLoading={isPending}
            onClick={() =>
              startTransition(async () => {
                await markAllNotificationsReadAction();
                router.refresh();
              })
            }
          >
            <CheckCheck className="h-4 w-4" />
            Đánh dấu đã đọc tất cả ({unreadCount})
          </Button>
        )}
      </div>

      {notifications.length === 0 ? (
        <Card>
          <CardContent className="py-10">
            <EmptyState
              icon={<Bell className="h-6 w-6" />}
              title="Chưa có thông báo nào"
              description="Khi thầy/cô đăng thông báo mới hoặc có kết quả học tập, thông báo sẽ hiện ở đây."
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {notifications.map((n) => (
            <Card key={n.id} className={n.is_read ? "opacity-80" : "border-primary/40 bg-primary/5"}>
              <CardContent className="flex flex-wrap items-start justify-between gap-3 py-4">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    {!n.is_read && <Badge variant="primary" className="text-2xs">Mới</Badge>}
                    <h2 className="text-sm font-semibold">{n.title}</h2>
                  </div>
                  {n.body && <p className="text-xs text-muted-foreground">{n.body}</p>}
                  <p className="text-2xs text-muted-foreground">{formatDate(n.created_at, true)}</p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {n.link_url && n.link_url !== "/notifications" && (
                    <Link
                      href={n.link_url}
                      className="rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-primary hover:bg-muted"
                    >
                      Mở liên kết
                    </Link>
                  )}
                  {!n.is_read && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={isPending}
                      onClick={() =>
                        startTransition(async () => {
                          await markNotificationReadAction(n.id);
                          router.refresh();
                        })
                      }
                    >
                      Đã đọc
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
