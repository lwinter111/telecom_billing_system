import sys
import unittest
from pathlib import Path
from unittest.mock import MagicMock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import create_app


class AppRoutesTestCase(unittest.TestCase):
    def setUp(self):
        self.app = create_app(testing=True)
        self.client = self.app.test_client()

    def test_health_endpoint(self):
        response = self.client.get("/")
        payload = response.get_json()

        self.assertEqual(response.status_code, 200)
        self.assertEqual(payload["code"], 0)
        self.assertEqual(payload["data"]["status"], "ok")

    def test_current_user_requires_auth(self):
        response = self.client.get("/api/auth/current-user")
        payload = response.get_json()

        self.assertEqual(response.status_code, 401)
        self.assertEqual(payload["code"], 401)

    @patch("routes.auth.db.session")
    @patch("routes.auth.check_password_hash")
    def test_login_success_returns_token_and_user(self, mock_check_password_hash, mock_session):
        mock_check_password_hash.return_value = True
        user = MagicMock()
        user.UserID = 8
        user.Username = "tester"
        user.RealName = "测试用户"
        user.RoleID = 2
        mock_query = MagicMock()
        mock_query.join.return_value.filter.return_value.first.return_value = (user, "业务员")
        mock_session.query.return_value = mock_query

        response = self.client.post("/api/auth/login", json={"username": "tester", "password": "secret"})
        payload = response.get_json()

        self.assertEqual(response.status_code, 200)
        self.assertEqual(payload["code"], 0)
        self.assertEqual(payload["data"]["user"]["username"], "tester")
        self.assertTrue(payload["data"]["token"])

    @patch("routes.auth.db.session")
    def test_login_rejects_invalid_credentials(self, mock_session):
        mock_query = MagicMock()
        mock_query.join.return_value.filter.return_value.first.return_value = None
        mock_session.query.return_value = mock_query

        response = self.client.post("/api/auth/login", json={"username": "bad", "password": "bad"})
        payload = response.get_json()

        self.assertEqual(response.status_code, 401)
        self.assertEqual(payload["code"], 401)


if __name__ == "__main__":
    unittest.main()
