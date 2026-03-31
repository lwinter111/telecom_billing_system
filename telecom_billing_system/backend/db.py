import urllib.parse
import os

from config import DB_CONFIG, BASE_DIR

def is_sqlite():
    return DB_CONFIG['driver'].lower() == 'sqlite'

try:
    if not is_sqlite():
        import pyodbc
        pyodbc.pooling = True
except ImportError:
    pass

def get_connection_string():
    if is_sqlite():
        return ""
    return (
        f"DRIVER={DB_CONFIG['driver']};"
        f"SERVER={DB_CONFIG['server']};"
        f"DATABASE={DB_CONFIG['database']};"
        f"Trusted_Connection={DB_CONFIG['trusted_connection']};"
        f"charset={DB_CONFIG['charset']}"
    )

def get_db_connection():
    if is_sqlite():
        import sqlite3
        db_path = os.path.join(BASE_DIR, 'telecom_billing.db')
        return sqlite3.connect(db_path)
    import pyodbc
    return pyodbc.connect(get_connection_string(), autocommit=True)

def get_sqlalchemy_uri():
    if is_sqlite():
        db_path = os.path.join(BASE_DIR, 'telecom_billing.db')
        return f"sqlite:///{db_path}"
    
    params = urllib.parse.quote_plus(get_connection_string())
    return f"mssql+pyodbc:///?odbc_connect={params}"
