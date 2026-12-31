export const DEFAULT_PYODIDE_BASE_URL =
  process.env.NEXT_PUBLIC_PYODIDE_BASE_URL ||
  "https://cdn.jsdelivr.net/pyodide/v0.27.5/full/";

export type TurtleOp =
  | { op: "bgcolor"; color: string }
  | { op: "clear" }
  | {
      op: "line";
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      color: string;
      width: number;
      penDown: boolean;
      heading: number;
      visible: boolean;
    }
  | { op: "dot"; x: number; y: number; size: number; color: string }
  | { op: "fill_begin"; color: string; x: number; y: number }
  | { op: "fill_end"; color: string; points: Array<[number, number]> }
  | {
      op: "write";
      x: number;
      y: number;
      text: string;
      color: string;
      align: "left" | "center" | "right";
      font: string;
    }
  | { op: "cursor"; x: number; y: number; heading: number; visible: boolean; color: string };

export interface PythonRunResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  errorHint: string | null;
  timedOut: boolean;
  durationMs: number;
  turtleOps: TurtleOp[];
}

export interface PythonTestCaseResult {
  id: string;
  index: number;
  isHidden: boolean;
  passed: boolean;
  timedOut: boolean;
  durationMs: number;
  stdin?: string;
  expectedOutput?: string;
  actualOutput?: string;
  stderr?: string;
  note?: string;
}

export interface PythonTestSuiteResult {
  passedTests: number;
  totalTests: number;
  isAllPassed: boolean;
  totalDurationMs: number;
  results: PythonTestCaseResult[];
}
