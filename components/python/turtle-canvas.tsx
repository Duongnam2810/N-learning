"use client";

import { Button } from "@/components/ui";
import type { TurtleOp } from "@/lib/python/types";
import { Download, Grid, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

const LOGICAL_WIDTH = 520;
const LOGICAL_HEIGHT = 360;

type DrawSpeed = "slow" | "normal" | "instant";

export function TurtleCanvas({ ops }: { ops: TurtleOp[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [speed, setSpeed] = useState<DrawSpeed>("normal");
  const [showGrid, setShowGrid] = useState(true);
  const [replayTick, setReplayTick] = useState(0);

  const drawFrame = useCallback(
    (ctx: CanvasRenderingContext2D, uptoIndex: number, withGrid: boolean) => {
      const cx = LOGICAL_WIDTH / 2;
      const cy = LOGICAL_HEIGHT / 2;
      const toX = (x: number) => cx + x;
      const toY = (y: number) => cy - y;

      let bg = "#ffffff";
      let cursor = { x: 0, y: 0, heading: 0, visible: true, color: "#1d4ed8" };

      // Resolve latest bgcolor/clear up to uptoIndex
      let startIdx = 0;
      for (let i = 0; i <= uptoIndex && i < ops.length; i++) {
        const op = ops[i];
        if (op.op === "bgcolor") bg = op.color;
        if (op.op === "clear") startIdx = i + 1;
      }

      ctx.save();
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      if (withGrid) {
        ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
        ctx.lineWidth = 1;
        for (let x = 20; x < LOGICAL_WIDTH; x += 40) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, LOGICAL_HEIGHT);
          ctx.stroke();
        }
        for (let y = 20; y < LOGICAL_HEIGHT; y += 40) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(LOGICAL_WIDTH, y);
          ctx.stroke();
        }
        // Center axes
        ctx.strokeStyle = "rgba(100, 116, 139, 0.38)";
        ctx.beginPath();
        ctx.moveTo(cx, 0);
        ctx.lineTo(cx, LOGICAL_HEIGHT);
        ctx.moveTo(0, cy);
        ctx.lineTo(LOGICAL_WIDTH, cy);
        ctx.stroke();
      }

      // First pass inside active window: filled polygons so strokes render crisply on top
      for (let i = startIdx; i <= uptoIndex && i < ops.length; i++) {
        const op = ops[i];
        if (op.op === "fill_end" && op.points.length >= 3) {
          ctx.beginPath();
          ctx.moveTo(toX(op.points[0][0]), toY(op.points[0][1]));
          for (let p = 1; p < op.points.length; p++) {
            ctx.lineTo(toX(op.points[p][0]), toY(op.points[p][1]));
          }
          ctx.closePath();
          ctx.fillStyle = op.color;
          ctx.fill();
        }
      }

      // Second pass: lines, dots, text, cursor
      for (let i = startIdx; i <= uptoIndex && i < ops.length; i++) {
        const op = ops[i];
        if (op.op === "line") {
          if (op.penDown) {
            ctx.beginPath();
            ctx.moveTo(toX(op.x1), toY(op.y1));
            ctx.lineTo(toX(op.x2), toY(op.y2));
            ctx.strokeStyle = op.color;
            ctx.lineWidth = op.width;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.stroke();
          }
          cursor = {
            x: op.x2,
            y: op.y2,
            heading: op.heading,
            visible: op.visible,
            color: op.color,
          };
        } else if (op.op === "dot") {
          ctx.beginPath();
          ctx.arc(toX(op.x), toY(op.y), op.size / 2, 0, Math.PI * 2);
          ctx.fillStyle = op.color;
          ctx.fill();
        } else if (op.op === "write") {
          ctx.fillStyle = op.color;
          ctx.font = op.font || "14px sans-serif";
          ctx.textAlign = op.align || "left";
          ctx.fillText(op.text, toX(op.x), toY(op.y));
        } else if (op.op === "cursor") {
          cursor = {
            x: op.x,
            y: op.y,
            heading: op.heading,
            visible: op.visible,
            color: op.color,
          };
        }
      }

      // Draw Turtle triangular cursor
      if (cursor.visible) {
        ctx.save();
        ctx.translate(toX(cursor.x), toY(cursor.y));
        ctx.rotate((-cursor.heading * Math.PI) / 180);
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(-7, -6);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-7, 6);
        ctx.closePath();
        ctx.fillStyle = "#16a34a";
        ctx.fill();
        ctx.strokeStyle = "#14532d";
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    },
    [ops],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 2) : 1;
    canvas.width = LOGICAL_WIDTH * dpr;
    canvas.height = LOGICAL_HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (ops.length === 0 || speed === "instant") {
      drawFrame(ctx, ops.length - 1, showGrid);
      return;
    }

    let rafId = 0;
    let current = 0;
    const opsPerFrame =
      speed === "slow" ? 1 : Math.max(2, Math.ceil(ops.length / 75));

    const tick = () => {
      drawFrame(ctx, current, showGrid);
      if (current < ops.length - 1) {
        current = Math.min(ops.length - 1, current + opsPerFrame);
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [ops, speed, showGrid, replayTick, drawFrame]);

  function handleDownloadPng() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `n-learning-turtle-${Date.now()}.png`;
    a.click();
    toast.success("Đã tải hình vẽ Turtle (.png)");
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 text-2xs">
          <span className="text-muted-foreground">Tốc độ vẽ:</span>
          {(
            [
              ["slow", "Chậm"],
              ["normal", "Vừa"],
              ["instant", "Tức thì"],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              aria-pressed={speed === val}
              onClick={() => setSpeed(val)}
              className={`min-h-8 rounded-md border px-2.5 py-1 text-2xs font-medium transition-colors sm:min-h-7 ${
                speed === val
                  ? "border-primary bg-primary/12 text-primary"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setShowGrid((g) => !g)}
            aria-label={showGrid ? "Ẩn lưới tọa độ" : "Hiện lưới tọa độ"}
            aria-pressed={showGrid}
            title="Bật/tắt lưới tọa độ"
          >
            <Grid className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{showGrid ? "Ẩn lưới" : "Hiện lưới"}</span>
          </Button>
          {ops.length > 0 && (
            <>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setReplayTick((t) => t + 1)}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Vẽ lại
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={handleDownloadPng}>
                <Download className="h-3.5 w-3.5" />
                Tải PNG
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-white shadow-inner">
        <canvas
          ref={canvasRef}
          className="mx-auto block aspect-[520/360] w-full max-w-[520px]"
        />
      </div>
    </div>
  );
}
