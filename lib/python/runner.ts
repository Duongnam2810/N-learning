"use client";

import type {
  PythonCheckerMode,
  PythonHiddenTestHashed,
  PythonVisibleTest,
} from "@/types/database";
import { getVietnamesePythonErrorHint } from "./error-hints";
import { comparePythonOutput, comparePythonOutputHash } from "./normalize";
import {
  DEFAULT_PYODIDE_BASE_URL,
  type PythonRunResult,
  type PythonTestCaseResult,
  type PythonTestSuiteResult,
  type TurtleOp,
} from "./types";

export type RuntimeStatus = "idle" | "loading" | "ready" | "error";

interface PendingRequest {
  resolve: (data: {
    ok: boolean;
    stdout: string;
    stderr: string;
    turtleOps: TurtleOp[];
    durationMs: number;
  }) => void;
  reject: (err: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

class PyodideWorkerManager {
  private worker: Worker | null = null;
  private isReady = false;
  private initPromise: Promise<void> | null = null;
  private nextId = 1;
  private pending = new Map<number, PendingRequest>();
  private queue: Promise<unknown> = Promise.resolve();
  private statusListeners = new Set<(status: RuntimeStatus) => void>();
  private currentStatus: RuntimeStatus = "idle";

  private setStatus(status: RuntimeStatus) {
    this.currentStatus = status;
    for (const listener of this.statusListeners) {
      listener(status);
    }
  }

  public getStatus(): RuntimeStatus {
    return this.currentStatus;
  }

  public subscribeStatus(listener: (status: RuntimeStatus) => void): () => void {
    this.statusListeners.add(listener);
    listener(this.currentStatus);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  private resetWorker(reason?: string) {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.isReady = false;
    this.initPromise = null;
    for (const [, req] of this.pending) {
      clearTimeout(req.timer);
      req.reject(new Error(reason || "Worker đã khởi động lại"));
    }
    this.pending.clear();
  }

  private async ensureReady(): Promise<Worker> {
    if (this.worker && this.isReady) {
      return this.worker;
    }
    if (this.initPromise) {
      await this.initPromise;
      if (this.worker) return this.worker;
    }

    this.setStatus("loading");
    const worker = new Worker("/workers/pyodide.worker.js");
    this.worker = worker;

    worker.onmessage = (event: MessageEvent) => {
      const msg = event.data;
      if (!msg) return;
      const req = this.pending.get(msg.id);
      if (!req) return;
      clearTimeout(req.timer);
      this.pending.delete(msg.id);

      if (msg.type === "EXEC_ERROR") {
        req.reject(new Error(msg.error || "Lỗi thực thi Pyodide"));
        return;
      }

      req.resolve({
        ok: Boolean(msg.ok),
        stdout: msg.stdout || "",
        stderr: msg.stderr || "",
        turtleOps: (msg.turtleOps as TurtleOp[]) || [],
        durationMs: Number(msg.durationMs || 0),
      });
    };

    worker.onerror = (err) => {
      this.setStatus("error");
      this.resetWorker(err.message || "Không thể khởi chạy môi trường Python");
    };

    this.initPromise = new Promise<void>((resolve, reject) => {
      const id = this.nextId++;
      const timer = setTimeout(() => {
        this.pending.delete(id);
        this.setStatus("error");
        this.resetWorker("Tải môi trường Python quá thời gian. Vui lòng kiểm tra kết nối mạng.");
        reject(new Error("Tải môi trường Python quá thời gian."));
      }, 45000);

      this.pending.set(id, {
        resolve: () => {
          this.isReady = true;
          this.setStatus("ready");
          resolve();
        },
        reject: (e) => {
          this.setStatus("error");
          reject(e);
        },
        timer,
      });

      worker.postMessage({ id, type: "INIT", baseUrl: DEFAULT_PYODIDE_BASE_URL });
    });

    await this.initPromise;
    return worker;
  }

  private async execOnce(
    code: string,
    stdin: string,
    timeoutMs: number,
  ): Promise<PythonRunResult> {
    try {
      const worker = await this.ensureReady();
      const id = this.nextId++;

      const result = await new Promise<{
        ok: boolean;
        stdout: string;
        stderr: string;
        turtleOps: TurtleOp[];
        durationMs: number;
      }>((resolve, reject) => {
        const timer = setTimeout(() => {
          this.pending.delete(id);
          // Kill infinite loop immediately & let next run cleanly respawn worker
          this.resetWorker("TIMEOUT");
          this.setStatus("idle");
          reject(new Error("__TIMEOUT__"));
        }, timeoutMs);

        this.pending.set(id, { resolve, reject, timer });
        worker.postMessage({
          id,
          type: "EXEC",
          baseUrl: DEFAULT_PYODIDE_BASE_URL,
          code,
          stdin,
        });
      });

      return {
        ok: result.ok,
        stdout: result.stdout,
        stderr: result.stderr,
        errorHint: getVietnamesePythonErrorHint(result.stderr),
        timedOut: false,
        durationMs: result.durationMs,
        turtleOps: result.turtleOps,
      };
    } catch (err) {
      if (err instanceof Error && err.message === "__TIMEOUT__") {
        const sec = (timeoutMs / 1000).toFixed(1).replace(/\.0$/, "");
        const msg = `Chương trình chạy quá thời gian cho phép (${sec} giây) — có thể bị vòng lặp vô hạn (while True). Hãy kiểm tra lại điều kiện dừng vòng lặp nhé!`;
        return {
          ok: false,
          stdout: "",
          stderr: `TimeoutError: Execution exceeded ${timeoutMs}ms`,
          errorHint: msg,
          timedOut: true,
          durationMs: timeoutMs,
          turtleOps: [],
        };
      }
      const message = err instanceof Error ? err.message : "Lỗi khởi chạy Python trên trình duyệt";
      return {
        ok: false,
        stdout: "",
        stderr: message,
        errorHint:
          "Không thể tải môi trường Python (Pyodide). Hãy kiểm tra kết nối Internet hoặc thử bấm Chạy lại.",
        timedOut: false,
        durationMs: 0,
        turtleOps: [],
      };
    }
  }

  public run(code: string, stdin = "", timeoutMs = 5000): Promise<PythonRunResult> {
    const task = this.queue.then(() => this.execOnce(code, stdin, timeoutMs));
    this.queue = task.catch(() => undefined);
    return task;
  }

  public async runTestSuite(
    code: string,
    visibleTests: PythonVisibleTest[],
    hiddenTests: PythonHiddenTestHashed[],
    options: { timeLimitMs?: number; checkerMode?: PythonCheckerMode } = {},
  ): Promise<PythonTestSuiteResult> {
    const timeLimitMs = options.timeLimitMs ?? 3000;
    const checkerMode = options.checkerMode ?? "trimmed_lines";
    const results: PythonTestCaseResult[] = [];
    let passedTests = 0;
    let totalDurationMs = 0;

    for (let i = 0; i < visibleTests.length; i++) {
      const t = visibleTests[i];
      const res = await this.run(code, t.stdin || "", timeLimitMs);
      totalDurationMs += res.durationMs;
      const passed =
        res.ok && !res.timedOut && comparePythonOutput(res.stdout, t.expected_output, checkerMode);
      if (passed) passedTests++;
      results.push({
        id: t.id,
        index: i + 1,
        isHidden: false,
        passed,
        timedOut: res.timedOut,
        durationMs: res.durationMs,
        stdin: t.stdin,
        expectedOutput: t.expected_output,
        actualOutput: res.stdout,
        stderr: res.stderr || undefined,
        note: t.note,
      });
    }

    for (let i = 0; i < hiddenTests.length; i++) {
      const h = hiddenTests[i];
      const res = await this.run(code, h.stdin || "", timeLimitMs);
      totalDurationMs += res.durationMs;
      const passed =
        res.ok &&
        !res.timedOut &&
        (await comparePythonOutputHash(res.stdout, h.expected_sha256, h.checker_mode || checkerMode));
      if (passed) passedTests++;
      results.push({
        id: h.id,
        index: visibleTests.length + i + 1,
        isHidden: true,
        passed,
        timedOut: res.timedOut,
        durationMs: res.durationMs,
        stderr: res.stderr || undefined,
      });
    }

    const totalTests = visibleTests.length + hiddenTests.length;
    return {
      passedTests,
      totalTests,
      isAllPassed: totalTests > 0 && passedTests === totalTests,
      totalDurationMs,
      results,
    };
  }
}

export const pyodideRunner = new PyodideWorkerManager();
