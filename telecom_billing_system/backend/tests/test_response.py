import unittest
from pathlib import Path
import sys

from flask import Flask

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from utils.response import fail, ok


class ResponseHelpersTestCase(unittest.TestCase):
    def setUp(self):
        self.app = Flask(__name__)
        self.ctx = self.app.app_context()
        self.ctx.push()

    def tearDown(self):
        self.ctx.pop()

    def test_ok_response_shape(self):
        response, status = ok({"value": 1}, "success", total=3)
        payload = response.get_json()

        self.assertEqual(status, 200)
        self.assertEqual(payload["code"], 0)
        self.assertEqual(payload["message"], "success")
        self.assertEqual(payload["data"], {"value": 1})
        self.assertEqual(payload["total"], 3)

    def test_fail_response_shape(self):
        response, status = fail("bad request", status=400, code=123)
        payload = response.get_json()

        self.assertEqual(status, 400)
        self.assertEqual(payload["code"], 123)
        self.assertEqual(payload["message"], "bad request")
        self.assertIsNone(payload["data"])


if __name__ == "__main__":
    unittest.main()
