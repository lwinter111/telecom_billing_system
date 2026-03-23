# 数据库配置信息 - Windows身份验证
DB_CONFIG = {
    'driver': '{ODBC Driver 17 for SQL Server}',
    'server': 'LAPTOP-ULVCRFQL\\SQLEXPRESS',
    'database': 'TelecomBilling',
    'Trusted_Connection': 'yes',
    'charset': 'utf8'
}

# Flask配置
FLASK_CONFIG = {
    'SECRET_KEY': 'your_secret_key_here',
    'DEBUG': True
}
