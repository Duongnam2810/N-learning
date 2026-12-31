// N-learning Pyodide Web Worker (Classic Worker for reliable importScripts in Next.js 16 Turbopack)
// Runs Python completely in-browser with isolated stdin/stdout/stderr and a full Canvas Turtle shim.

let pyodide = null;
let initializedBaseUrl = null;

const TURTLE_SHIM_PYTHON = `
import sys, math, types

_TURTLE_OPS = []
_MAX_OPS = 20000

def _emit(op):
    if len(_TURTLE_OPS) < _MAX_OPS:
        _TURTLE_OPS.append(op)

def _reset_ops():
    _TURTLE_OPS.clear()

class _Screen:
    def __init__(self):
        self._bgcolor = "#ffffff"
    def bgcolor(self, color=None):
        if color is None:
            return self._bgcolor
        self._bgcolor = str(color)
        _emit({"op": "bgcolor", "color": self._bgcolor})
    def title(self, text=""):
        pass
    def setup(self, width=500, height=400, startx=None, starty=None):
        pass
    def clear(self):
        _emit({"op": "clear"})
    def clearscreen(self):
        self.clear()
    def exitonclick(self):
        pass
    def mainloop(self):
        pass
    def done(self):
        pass
    def tracer(self, *args, **kwargs):
        pass
    def update(self):
        pass

_default_screen = _Screen()

class Turtle:
    def __init__(self):
        self._x = 0.0
        self._y = 0.0
        self._heading = 0.0
        self._pen_down = True
        self._pen_color = "#1d4ed8"
        self._fill_color = "#93c5fd"
        self._pen_size = 2
        self._visible = True
        self._speed = 6
        self._filling = False
        self._fill_points = []
        _emit({
            "op": "cursor", "x": 0.0, "y": 0.0, "heading": 0.0,
            "visible": True, "color": self._pen_color
        })

    def _move_to(self, nx, ny):
        ox, oy = self._x, self._y
        self._x, self._y = float(nx), float(ny)
        if self._filling:
            self._fill_points.append([self._x, self._y])
        _emit({
            "op": "line",
            "x1": ox, "y1": oy, "x2": self._x, "y2": self._y,
            "color": self._pen_color,
            "width": self._pen_size,
            "penDown": self._pen_down,
            "heading": self._heading,
            "visible": self._visible
        })

    def forward(self, distance):
        rad = math.radians(self._heading)
        self._move_to(self._x + math.cos(rad) * float(distance), self._y + math.sin(rad) * float(distance))
    fd = forward

    def backward(self, distance):
        self.forward(-float(distance))
    bk = backward
    back = backward

    def right(self, angle):
        self._heading = (self._heading - float(angle)) % 360.0
        _emit({"op": "cursor", "x": self._x, "y": self._y, "heading": self._heading, "visible": self._visible, "color": self._pen_color})
    rt = right

    def left(self, angle):
        self._heading = (self._heading + float(angle)) % 360.0
        _emit({"op": "cursor", "x": self._x, "y": self._y, "heading": self._heading, "visible": self._visible, "color": self._pen_color})
    lt = left

    def goto(self, x, y=None):
        if y is None and isinstance(x, (tuple, list)):
            x, y = x[0], x[1]
        self._move_to(float(x), float(y))
    setpos = goto
    setposition = goto

    def setx(self, x):
        self._move_to(float(x), self._y)

    def sety(self, y):
        self._move_to(self._x, float(y))

    def setheading(self, to_angle):
        self._heading = float(to_angle) % 360.0
        _emit({"op": "cursor", "x": self._x, "y": self._y, "heading": self._heading, "visible": self._visible, "color": self._pen_color})
    seth = setheading

    def home(self):
        self._move_to(0.0, 0.0)
        self.setheading(0.0)

    def pos(self):
        return (self._x, self._y)
    position = pos
    def xcor(self):
        return self._x
    def ycor(self):
        return self._y
    def heading(self):
        return self._heading

    def penup(self):
        self._pen_down = False
    pu = penup
    up = penup

    def pendown(self):
        self._pen_down = True
    pd = pendown
    down = pendown

    def pensize(self, width=None):
        if width is None:
            return self._pen_size
        self._pen_size = max(1, float(width))
    width = pensize

    def pencolor(self, *args):
        if not args:
            return self._pen_color
        if len(args) == 3:
            r, g, b = args
            if max(r, g, b) <= 1:
                r, g, b = int(r * 255), int(g * 255), int(b * 255)
            self._pen_color = f"rgb({int(r)},{int(g)},{int(b)})"
        else:
            self._pen_color = str(args[0])

    def fillcolor(self, *args):
        if not args:
            return self._fill_color
        if len(args) == 3:
            r, g, b = args
            if max(r, g, b) <= 1:
                r, g, b = int(r * 255), int(g * 255), int(b * 255)
            self._fill_color = f"rgb({int(r)},{int(g)},{int(b)})"
        else:
            self._fill_color = str(args[0])

    def color(self, *args):
        if not args:
            return (self._pen_color, self._fill_color)
        if len(args) == 1:
            self.pencolor(args[0])
            self.fillcolor(args[0])
        elif len(args) == 2:
            self.pencolor(args[0])
            self.fillcolor(args[1])
        elif len(args) == 3:
            self.pencolor(*args)
            self.fillcolor(*args)

    def begin_fill(self):
        self._filling = True
        self._fill_points = [[self._x, self._y]]
        _emit({"op": "fill_begin", "color": self._fill_color, "x": self._x, "y": self._y})

    def end_fill(self):
        if self._filling:
            _emit({"op": "fill_end", "color": self._fill_color, "points": list(self._fill_points)})
        self._filling = False
        self._fill_points = []

    def circle(self, radius, extent=None, steps=None):
        radius = float(radius)
        extent = 360.0 if extent is None else float(extent)
        if steps is None:
            steps = max(12, min(72, int(abs(extent) / 5)))
        step_angle = extent / steps
        step_len = 2.0 * abs(radius) * math.sin(math.radians(abs(step_angle) / 2.0))
        if radius < 0:
            step_angle = -step_angle
        if extent < 0:
            step_len = -step_len
        for _ in range(int(steps)):
            self._heading = (self._heading + step_angle / 2.0) % 360.0
            self.forward(step_len)
            self._heading = (self._heading + step_angle / 2.0) % 360.0

    def dot(self, size=None, color=None):
        d_size = max(self._pen_size + 4, 2 * self._pen_size) if size is None else float(size)
        d_color = self._pen_color if color is None else str(color)
        _emit({"op": "dot", "x": self._x, "y": self._y, "size": d_size, "color": d_color})

    def write(self, arg, move=False, align="left", font=("Arial", 14, "normal")):
        size = font[1] if isinstance(font, (tuple, list)) and len(font) >= 2 else 14
        family = font[0] if isinstance(font, (tuple, list)) and len(font) >= 1 else "sans-serif"
        weight = "bold " if isinstance(font, (tuple, list)) and len(font) >= 3 and "bold" in str(font[2]).lower() else ""
        _emit({
            "op": "write",
            "x": self._x, "y": self._y,
            "text": str(arg),
            "color": self._pen_color,
            "align": align if align in ("left", "center", "right") else "left",
            "font": f"{weight}{size}px {family}"
        })

    def speed(self, speed=None):
        if speed is None:
            return self._speed
        self._speed = speed

    def shape(self, name=None):
        pass

    def hideturtle(self):
        self._visible = False
        _emit({"op": "cursor", "x": self._x, "y": self._y, "heading": self._heading, "visible": False, "color": self._pen_color})
    ht = hideturtle

    def showturtle(self):
        self._visible = True
        _emit({"op": "cursor", "x": self._x, "y": self._y, "heading": self._heading, "visible": True, "color": self._pen_color})
    st = showturtle

    def clear(self):
        _emit({"op": "clear"})

    def reset(self):
        self.clear()
        self.__init__()

_mod = types.ModuleType("turtle")
_mod.Turtle = Turtle
_mod.Pen = Turtle
_mod.Screen = lambda: _default_screen
_mod._TURTLE_OPS = _TURTLE_OPS
_mod._reset_ops = _reset_ops

_default_turtle = None
def _get_default():
    global _default_turtle
    if _default_turtle is None:
        _default_turtle = Turtle()
    return _default_turtle

def _reset_default():
    global _default_turtle
    _default_turtle = None
    _reset_ops()

_mod._reset_default = _reset_default

for _fn in [
    "forward", "fd", "backward", "bk", "back", "right", "rt", "left", "lt",
    "goto", "setpos", "setposition", "setx", "sety", "setheading", "seth",
    "home", "pos", "position", "xcor", "ycor", "heading",
    "penup", "pu", "up", "pendown", "pd", "down", "pensize", "width",
    "pencolor", "fillcolor", "color", "begin_fill", "end_fill",
    "circle", "dot", "write", "speed", "shape", "hideturtle", "ht",
    "showturtle", "st", "clear", "reset"
]:
    def _make(name):
        def _wrapped(*args, **kwargs):
            return getattr(_get_default(), name)(*args, **kwargs)
        return _wrapped
    setattr(_mod, _fn, _make(_fn))

_mod.bgcolor = _default_screen.bgcolor
_mod.title = _default_screen.title
_mod.setup = _default_screen.setup
_mod.done = _default_screen.done
_mod.mainloop = _default_screen.mainloop
_mod.exitonclick = _default_screen.exitonclick
_mod.tracer = _default_screen.tracer
_mod.update = _default_screen.update

sys.modules["turtle"] = _mod
`;

const EXEC_HELPER_PYTHON = `
import io, sys, json, traceback, turtle

def _nlearning_exec(user_code, stdin_text):
    turtle._reset_default()
    old_stdin, old_stdout, old_stderr = sys.stdin, sys.stdout, sys.stderr
    buf_out = io.StringIO()
    buf_err = io.StringIO()
    sys.stdin = io.StringIO(stdin_text or "")
    sys.stdout = buf_out
    sys.stderr = buf_err
    ok = True
    try:
        ns = {"__name__": "__main__"}
        compiled = compile(user_code, "<main.py>", "exec")
        exec(compiled, ns)
    except BaseException as exc:
        ok = False
        tb_lines = traceback.format_exception(type(exc), exc, exc.__traceback__)
        # Filter internal frames from <exec> helper for cleaner student output
        filtered = [line for line in tb_lines if "_nlearning_exec" not in line]
        buf_err.write("".join(filtered))
    finally:
        sys.stdin, sys.stdout, sys.stderr = old_stdin, old_stdout, old_stderr

    return json.dumps({
        "ok": ok,
        "stdout": buf_out.getvalue(),
        "stderr": buf_err.getvalue(),
        "turtleOps": list(turtle._TURTLE_OPS)
    })
`;

async function ensurePyodide(baseUrl) {
  if (pyodide && initializedBaseUrl === baseUrl) return pyodide;
  const normalizedBase = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  importScripts(`${normalizedBase}pyodide.js`);
  pyodide = await loadPyodide({ indexURL: normalizedBase });
  pyodide.runPython(TURTLE_SHIM_PYTHON);
  pyodide.runPython(EXEC_HELPER_PYTHON);
  initializedBaseUrl = baseUrl;
  return pyodide;
}

self.onmessage = async (event) => {
  const { id, type, baseUrl, code, stdin } = event.data || {};
  try {
    if (type === "INIT") {
      await ensurePyodide(baseUrl);
      self.postMessage({ id, ok: true, type: "INIT_DONE" });
      return;
    }

    if (type === "EXEC") {
      const py = await ensurePyodide(baseUrl);
      const t0 = performance.now();
      py.globals.set("__nl_code", code || "");
      py.globals.set("__nl_stdin", stdin || "");
      const rawJson = py.runPython("_nlearning_exec(__nl_code, __nl_stdin)");
      const durationMs = Math.round(performance.now() - t0);
      const parsed = JSON.parse(rawJson);
      self.postMessage({
        id,
        type: "EXEC_DONE",
        ok: parsed.ok,
        stdout: parsed.stdout || "",
        stderr: parsed.stderr || "",
        turtleOps: parsed.turtleOps || [],
        durationMs,
      });
    }
  } catch (err) {
    self.postMessage({
      id,
      type: "EXEC_ERROR",
      error: err instanceof Error ? err.message : String(err),
    });
  }
};
