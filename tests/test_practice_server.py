"""Exercise the local practice API without a model, credentials or third-party packages."""

import json
import sys
import unittest
from http.client import HTTPConnection
from threading import Thread
from types import SimpleNamespace
from unittest.mock import Mock, patch

from practice import server

SAMPLE = {"profile": "design", "depth": "intro", "stuck": "wrong"}


class PracticeServerTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.httpd = server.ThreadingHTTPServer(("127.0.0.1", 0), server.Handler)
        cls.worker = Thread(target=cls.httpd.serve_forever, daemon=True)
        cls.worker.start()

    @classmethod
    def tearDownClass(cls):
        cls.httpd.shutdown()
        cls.worker.join()
        cls.httpd.server_close()

    def request(self, path, data=None, **headers):
        connection = HTTPConnection(*self.httpd.server_address, timeout=3)
        body = None
        if data is not None:
            body = json.dumps(data).encode()
            headers.setdefault("Origin", f"http://127.0.0.1:{connection.port}")
            headers.setdefault("Content-Type", "application/json")
        try:
            connection.request("GET" if body is None else "POST", path, body, headers)
            response = connection.getresponse()
            self.assertEqual(response.getheader("Cache-Control"), "no-store")
            return response.status, response.read()
        finally:
            connection.close()

    def test_only_local_demo_files(self):
        with patch.object(server.Path, "read_bytes", return_value=b"demo") as read:
            self.assertEqual(self.request("/"), (200, b"demo"))
            self.assertEqual(self.request("/server.py")[0], 404)
            self.assertEqual(self.request("/../.env")[0], 404)
            self.assertEqual(self.request("/", Host="other.invalid")[0], 403)
            read.assert_called_once()

    def test_unconfigured_and_invalid_requests_never_call_a_model(self):
        with patch.object(server, "enabled", return_value=False), patch.object(server, "explain") as call:
            self.assertEqual(json.loads(self.request("/api/status")[1]), {"enabled": False})
            self.assertEqual(self.request("/api/coach", SAMPLE)[0], 503)
            self.assertEqual(self.request("/api/coach", SAMPLE, Origin="https://other.invalid")[0], 403)
            for data in [{}, [], dict(SAMPLE, profile=[]), dict(SAMPLE, text="extra"),
                         dict(SAMPLE, depth="unknown"), dict(SAMPLE, stuck="free input")]:
                self.assertEqual(self.request("/api/coach", data)[0], 400)
            call.assert_not_called()

    def test_preset_lesson_and_sanitized_failure(self):
        client = Mock(return_value="试试刷新页面。")
        fake = SimpleNamespace(quick_chat=client)
        with patch.object(server, "enabled", return_value=True), patch.dict(sys.modules, {"core.llm_client": fake}):
            self.assertEqual(json.loads(self.request("/api/status")[1]), {"enabled": True})
            client.assert_not_called()
            code, body = self.request("/api/coach", SAMPLE)
            self.assertEqual((code, json.loads(body)), (200, {"text": "试试刷新页面。"}))
            self.assertIn("画布", client.call_args.args[0])
            client.side_effect = RuntimeError("private provider response")
            self.assertEqual(self.request("/api/coach", SAMPLE), (502, b"{}"))
