"""Runs a user program and turns its robot calls into a command list."""
import contextlib
import io
import json
import numbers
import sys
import traceback

FILE = "<program>"
MAX_COMMANDS = 500


def run_program(source, state_json):
    state = json.loads(state_json)
    commands, lines = [], []
    tool = list(state["tool"])

    def add(command):
        if len(commands) >= MAX_COMMANDS:
            raise RuntimeError(f"limit of {MAX_COMMANDS} commands reached")
        frame = sys._getframe(1)
        while frame and frame.f_code.co_filename != FILE:
            frame = frame.f_back
        commands.append(command)
        lines.append(frame.f_lineno if frame else None)

    def move(x, y, z):
        """Move the tool in a straight line to x, y, z in centimetres."""
        point = []
        for name, value, (low, high) in zip("xyz", (x, y, z), state["limits"]):
            if isinstance(value, bool) or not isinstance(value, numbers.Real):
                raise TypeError(f"move() {name} must be a number, got {value!r}")
            if not low <= value <= high:
                raise ValueError(f"move() {name}={value} is outside {low} to {high} cm")
            point.append(value if isinstance(value, int) else float(value))
        add(point)
        tool[:] = point

    def grip():
        add("grip")

    def release():
        add("release")

    def get_cubes():
        """Cube centres when the program starts, as (x, y, z) tuples."""
        return [tuple(cube) for cube in state["cubes"]]

    def get_pose():
        """Tool position after the moves requested so far."""
        return tuple(tool)

    scope = {"__name__": "__main__", "move": move, "grip": grip, "release": release,
             "get_cubes": get_cubes, "get_pose": get_pose}
    output, error = io.StringIO(), None
    with contextlib.redirect_stdout(output):
        try:
            exec(compile(source, FILE, "exec"), scope)
        except SystemExit:
            pass
        except BaseException as exc:
            if isinstance(exc, SyntaxError) and exc.filename == FILE:
                line, text = exc.lineno, exc.msg
            else:
                own = [f.lineno for f in traceback.extract_tb(exc.__traceback__) if f.filename == FILE]
                line, text = (own[-1] if own else None), str(exc)
            error = (f"Line {line}: " if line else "") + type(exc).__name__ + (f": {text}" if text else "")
    return json.dumps({"commands": commands, "lines": lines,
                       "output": output.getvalue()[:4000], "error": error})
