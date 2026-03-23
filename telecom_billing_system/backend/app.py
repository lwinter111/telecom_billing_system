from flask import Flask
from flask_cors import CORS
import pyodbc
from config import DB_CONFIG, FLASK_CONFIG

# 创建Flask应用
app = Flask(__name__)
app.config.from_mapping(FLASK_CONFIG)

# 全局设置strict_slashes=False，允许路由匹配带斜杠或不带斜杠的URL
app.url_map.strict_slashes = False

# 允许跨域请求
CORS(app)

# 从db.py导入数据库连接函数
from db import get_db_connection

# 测试数据库连接
try:
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT 1")
    result = cursor.fetchone()
    print("数据库连接成功!")
    conn.close()
except Exception as e:
    print(f"数据库连接失败: {e}")

# 注册路由
from routes import customer, package, bill, payment, auth, staff

app.register_blueprint(customer.bp)
app.register_blueprint(package.bp)
app.register_blueprint(bill.bp)
app.register_blueprint(payment.bp)
app.register_blueprint(auth.bp)
app.register_blueprint(staff.bp)

# 健康检查路由
@app.route('/')
def health_check():
    return {"status": "ok", "message": "电信收费管理系统API服务运行正常"}

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000)
