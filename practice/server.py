"""Serve the practice demo on loopback. Only an explicit POST may call a model."""

import json
import os
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from importlib.util import find_spec
from pathlib import Path

HERE = Path(__file__).resolve().parent
if __name__ == "__main__":
    sys.path.insert(0, str(HERE.parent))

FILES = {
    "/index.html": "text/html",
    "/practice.css": "text/css",
    "/practice.js": "text/javascript",
    "/art.js": "text/javascript",
    "/engine.js": "text/javascript",
}
CHOICES = {
    "profile": {"literature": "以书签和藏书作比喻", "design": "以画布和存稿作比喻",
                "business": "以临时订单和正式账本作比喻"},
    "depth": {"intro": "用日常语言", "advanced": "进一步说明同源限制和读写时机"},
    "stuck": {"start": "先邀请学员预测刷新结果", "wrong": "纠正显示成功就等于持久保存的误解",
              "right": "追问换设备后如何验证数据仍然存在"},
}


def enabled():
    """Check local configuration only, without contacting the provider."""
    try:
        from core.settings import model_name
        model_name()
    except (ImportError, ValueError, OSError):
        return False
    key = os.getenv("OPENAI_API_KEY") or os.getenv("DEEPSEEK_API_KEY")
    return bool(key and key.strip() and find_spec("openai"))


def explain(options):
    from core.llm_client import quick_chat

    guidance = "，".join(values[options[field]] for field, values in CHOICES.items())
    return quick_chat(
        f"请{guidance}。解释为什么读书摘录卡刷新后会消失。对比页面内存、"
        "当前浏览器同源的 localStorage 和登录后按账号保存的服务端数据。"
        "提醒登录本身不会自动保存。给一个能立即动手的验证步骤。"
        "用不超过 180 字的中文纯文本，不使用标题。",
        max_tokens=480,
    ).strip()


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass  # Avoid logging URLs and request data.

    def _same_origin(self):
        port = self.server.server_port
        host = self.headers.get("Host")
        if host not in (f"localhost:{port}", f"127.0.0.1:{port}"):
            return False
        origins = self.headers.get_all("Origin", [])
        return (not origins and self.command == "GET") or origins == [f"http://{host}"]

    def _reply(self, code, data, mime="application/json"):
        if isinstance(data, dict):
            data = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Security-Policy", "frame-ancestors 'none'")
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if not self._same_origin():
            return self._reply(403, {})
        if self.path == "/api/status":
            return self._reply(200, {"enabled": enabled()})
        path = "/index.html" if self.path == "/" else self.path
        if path not in FILES:
            return self._reply(404, {})
        try:
            data = (HERE / path[1:]).read_bytes()
        except OSError:
            return self._reply(404, {})
        self._reply(200, data, FILES[path])

    def do_POST(self):
        if not self._same_origin():
            return self._reply(403, {})
        if self.path != "/api/coach":
            return self._reply(404, {})
        if self.headers.get_content_type() != "application/json":
            return self._reply(415, {})
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 1024 or "Transfer-Encoding" in self.headers:
                return self._reply(400, {})
            options = json.loads(self.rfile.read(length).decode("utf-8"))
        except (ValueError, RecursionError):
            return self._reply(400, {})
        if (not isinstance(options, dict) or options.keys() != CHOICES.keys()
                or any(not isinstance(v, str) or v not in CHOICES[k] for k, v in options.items())):
            return self._reply(400, {})
        if not enabled():
            return self._reply(503, {})
        try:
            text = explain(options)
        except Exception:
            # Never expose the provider's response or credentials.
            return self._reply(502, {})
        self._reply(200, {"text": text})


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 8765), Handler) as server:
        print("http://127.0.0.1:8765/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
