import sys
import unittest
from pathlib import Path

from flask import Flask

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from services.bills import serialize_stats_row
from utils.auth import create_token, verify_token


class BillingServicesTestCase(unittest.TestCase):
    def test_serialize_stats_row(self):
        payload = serialize_stats_row(10, 6, 4, 88.5, total_customers=12)
        self.assertEqual(
            payload,
            {
                "totalCustomers": 12,
                "totalBills": 10,
                "totalPaid": 6,
                "totalUnpaid": 4,
                "totalRevenue": 88.5,
            },
        )


class AuthHelpersTestCase(unittest.TestCase):
    def setUp(self):
        self.app = Flask(__name__)
        self.app.config["SECRET_KEY"] = "test-secret"
        self.app.config["TOKEN_MAX_AGE_SECONDS"] = 60
        self.ctx = self.app.app_context()
        self.ctx.push()

    def tearDown(self):
        self.ctx.pop()

    def test_token_roundtrip(self):
        token = create_token(7, 2)
        payload = verify_token(token)
        self.assertEqual(payload["user_id"], 7)
        self.assertEqual(payload["role_id"], 2)


if __name__ == "__main__":
    unittest.main()

