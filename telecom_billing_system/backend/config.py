import os
from pathlib import Path

from dotenv import load_dotenv


BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")


def _env(name: str, default: str = "") -> str:
    return os.getenv(name, default).strip()


DB_CONFIG = {
    "driver": _env("DB_DRIVER", "{ODBC Driver 17 for SQL Server}"),
    "server": _env("DB_SERVER", "LAPTOP-ULVCRFQL\\SQLEXPRESS"),
    "database": _env("DB_NAME", "TelecomBilling"),
    "trusted_connection": _env("DB_TRUSTED_CONNECTION", "yes"),
    "charset": _env("DB_CHARSET", "utf8"),
}


FLASK_CONFIG = {
    "SECRET_KEY": _env("SECRET_KEY", "telecom-billing-secret-key"),
    "DEBUG": _env("FLASK_DEBUG", "false").lower() == "true",
    "TOKEN_MAX_AGE_SECONDS": int(_env("TOKEN_MAX_AGE_SECONDS", "28800")),
}
