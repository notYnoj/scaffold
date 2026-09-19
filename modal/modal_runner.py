# Scaffold's Modal sandbox for running a user's hole code against its 3 tests.
#
# Deploy:   modal deploy modal/modal_runner.py
# Then put the printed https URL into .env as MODAL_RUNNER_URL, and (optionally)
# set MODAL_RUNNER_SECRET on both sides to gate the endpoint.
#
# The server (server/src/integrations/sandbox.ts) POSTs {code, tests} here and
# expects {"results": [{name, pass, expected, actual, error?}]}. This mirrors the
# local node:vm fallback exactly, so the two are interchangeable.
import json
import os
import subprocess

import modal

app = modal.App("scaffold-runner")

# A small image with Node available to execute the (JavaScript) hole code.
image = modal.Image.debian_slim().apt_install("nodejs")

SECRET = os.environ.get("SCAFFOLD_RUNNER_SECRET")


def _normalize(expect: str) -> str:
    """Canonicalize an expected value written as a JSON literal or a bare token."""
    try:
        return json.dumps(json.loads(expect), separators=(",", ":"))
    except Exception:
        return json.dumps(expect)


def _run_one(code: str, test: dict) -> dict:
    expected = _normalize(str(test.get("expect", "")))
    # Define the user's code, then print the JSON of the test call's result.
    harness = code + "\n;process.stdout.write(JSON.stringify(" + test["call"] + "))"
    try:
        out = subprocess.run(
            ["node", "-e", harness],
            capture_output=True, text=True, timeout=2,
        )
        if out.returncode != 0:
            return {"name": test["name"], "pass": False, "expected": expected,
                    "actual": "", "error": out.stderr.strip()[:500]}
        actual = out.stdout.strip()
        try:
            actual = json.dumps(json.loads(actual), separators=(",", ":"))
        except Exception:
            pass
        return {"name": test["name"], "pass": actual == expected,
                "expected": expected, "actual": actual}
    except subprocess.TimeoutExpired:
        return {"name": test["name"], "pass": False, "expected": expected,
                "actual": "", "error": "timed out (2s)"}


# modern Modal: fastapi_endpoint. On older Modal use @modal.web_endpoint instead.
@app.function(image=image, timeout=15)
@modal.fastapi_endpoint(method="POST")
def run(payload: dict):
    if SECRET and payload.get("secret") != SECRET:
        # (The server also sends x-scaffold-secret; keep whichever you wire up.)
        return {"results": [], "error": "unauthorized"}
    code = payload.get("code", "")
    tests = payload.get("tests", [])
    return {"results": [_run_one(code, t) for t in tests]}
