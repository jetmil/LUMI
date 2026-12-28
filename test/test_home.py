import http.client
import json
import threading
import unittest
from unittest.mock import patch
import serve


class LocalServer(unittest.TestCase):
    def setUp(self):
        srv = serve.create_server(model="test")
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        self.addCleanup(srv.server_close)
        self.addCleanup(srv.shutdown)
        self.port = srv.server_port
        self.origin = f"http://127.0.0.1:{self.port}"

    def request(self, path, body=None, headers=None):
        c = http.client.HTTPConnection("127.0.0.1", self.port, timeout=5)
        try:
            c.request("POST" if body else "GET", path, body, headers or {})
            r = c.getresponse()
            return r.status, r.read()
        finally:
            c.close()

    def test_public_files(self):
        for file in serve.FILES:
            self.assertEqual(self.request("/"+file)[0], 200, file)
        for file in ["/.git/config", "/../serve.py", "/notes.db", "/docs/app.js"]:
            self.assertEqual(self.request(file)[0], 404)
        self.assertEqual(self.request("/", headers={"Host": "other.invalid"})[0], 403)

    def test_chat(self):
        payload = json.dumps({"messages":[{"role":"user","content":"Привет!", "images":["ignore"]}]})
        good = {"Origin":self.origin,"Content-Type":"application/json"}
        with patch("serve.complete",return_value="Привет.") as fake:
            self.assertEqual(self.request("/api/chat",payload,{**good,"Origin":"https://other.invalid"})[0],403)
            self.assertEqual(self.request("/api/chat",payload.replace("user","system"),good)[0],400)
            self.assertFalse(fake.called)
            code,data = self.request("/api/chat",payload,good)
            self.assertEqual(code,200)
            self.assertEqual(json.loads(data)["reply"],"Привет.")
            self.assertNotIn("images",fake.call_args.args[1][-1])
            fake.side_effect = ConnectionRefusedError()
            self.assertEqual(self.request("/api/chat",payload,good)[0],502)


if __name__ == "__main__":
    unittest.main()
