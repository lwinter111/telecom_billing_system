import pyodbc
from config import DB_CONFIG

# 启用连接池
pyodbc.pooling = True

# 数据库连接函数
def get_db_connection():
    conn_str = f"DRIVER={DB_CONFIG['driver']};SERVER={DB_CONFIG['server']};DATABASE={DB_CONFIG['database']};Trusted_Connection={DB_CONFIG['Trusted_Connection']};charset={DB_CONFIG['charset']}"
    # 使用连接池获取连接
    conn = pyodbc.connect(conn_str, autocommit=True)
    return conn
