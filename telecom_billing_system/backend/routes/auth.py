from flask import Blueprint, request, jsonify
from db import get_db_connection

# 创建蓝图
bp = Blueprint('auth', __name__, url_prefix='/api/auth')

# 用户登录
@bp.route('/login', methods=['POST'])
def login():
    try:
        data = request.get_json()
        username = data['username']
        password = data['password']
        
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("""
            SELECT su.UserID, su.Username, su.RealName, r.RoleName, r.RoleID
            FROM SystemUsers su
            JOIN Roles r ON su.RoleID = r.RoleID
            WHERE su.Username = ? AND su.Password = ? AND su.Status = 1
        """, (username, password))
        
        user = cursor.fetchone()
        conn.close()
        
        if user:
            user_id, username, real_name, role_name, role_id = user
            return jsonify({
                "success": True,
                "user": {
                    "user_id": user_id,
                    "username": username,
                    "real_name": real_name,
                    "role_name": role_name,
                    "role_id": role_id
                }
            }), 200
        else:
            return jsonify({"success": False, "message": "用户名或密码错误"}), 401
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# 获取当前用户信息
@bp.route('/current-user', methods=['GET'])
def get_current_user():
    # 实际项目中应该从JWT或session中获取用户ID
    # 这里简化处理，从请求头中获取用户ID
    user_id = request.headers.get('X-User-ID')
    
    if not user_id:
        return jsonify({"error": "未授权"}), 401
    
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("""
            SELECT su.UserID, su.Username, su.RealName, r.RoleName, r.RoleID
            FROM SystemUsers su
            JOIN Roles r ON su.RoleID = r.RoleID
            WHERE su.UserID = ?
        """, user_id)
        
        user = cursor.fetchone()
        conn.close()
        
        if user:
            user_id, username, real_name, role_name, role_id = user
            return jsonify({
                "user_id": user_id,
                "username": username,
                "real_name": real_name,
                "role_name": role_name,
                "role_id": role_id
            }), 200
        else:
            return jsonify({"error": "用户不存在"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# 获取所有角色
@bp.route('/roles', methods=['GET'])
def get_roles():
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT RoleID, RoleName, Description FROM Roles")
        columns = [column[0] for column in cursor.description]
        roles = [dict(zip(columns, row)) for row in cursor.fetchall()]
        conn.close()
        return jsonify(roles), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# 获取所有系统用户
@bp.route('/users', methods=['GET'])
def get_system_users():
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("""
            SELECT su.UserID, su.Username, su.RealName, r.RoleName, su.Status, su.CreateDate
            FROM SystemUsers su
            JOIN Roles r ON su.RoleID = r.RoleID
        """)
        columns = [column[0] for column in cursor.description]
        users = [dict(zip(columns, row)) for row in cursor.fetchall()]
        conn.close()
        return jsonify(users), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500
