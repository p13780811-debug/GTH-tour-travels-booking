import io
import json
import sys
import unittest
from pathlib import Path
from unittest.mock import MagicMock
from urllib.error import HTTPError

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import public_read_keepalive as health

class KeepaliveTests(unittest.TestCase):
    def response(self, payload, status=200):
        opener = MagicMock()
        response = opener.open.return_value.__enter__.return_value
        response.status = status
        response.read.side_effect = io.BytesIO(json.dumps(payload).encode()).read
        response.headers = {}
        return opener

    def test_strict_public_request(self):
        opener = self.response({"items": [{"id": 1}]})
        health.check(health.ROUTES[0], opener)
        req = opener.open.call_args.args[0]
        self.assertEqual(req.get_header("User-agent"), "GTH-Release-Audit/1.0")
        self.assertEqual(req.get_header("Accept"), "application/json")
        self.assertEqual(opener.open.call_args.kwargs["timeout"], 12)

    def test_invalid_or_empty_payloads_fail(self):
        for payload in ({"items": []}, {"error": "down", "items": [1]}, {"items": "bad"}, []):
            with self.subTest(payload=payload), self.assertRaises(ValueError):
                health.check(health.ROUTES[0], self.response(payload))

    def test_http_403_remains_failure(self):
        opener = MagicMock()
        opener.open.side_effect = HTTPError(health.ORIGIN, 403, "Forbidden", {}, None)
        with self.assertRaisesRegex(ValueError, "HTTP 403"):
            health.check(health.ROUTES[0], opener)

    def test_redirect_is_not_followed(self):
        self.assertIsNone(health.NoRedirect().redirect_request(None, None, 302, "", {}, "https://example.org"))
