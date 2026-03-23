from flask import Blueprint, request, jsonify
from db import get_db_connection

# 创建蓝图
bp = Blueprint('staff', __name__, url_prefix='/api/staff')

# 获取业务员列表
@bp.route('/', methods=['GET'])
def get_staff():
    try:
        # 获取分页参数
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 10, type=int)
        offset = (page - 1) * per_page
        
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # 获取分页数据
        cursor.execute("SELECT u.*, r.RoleName FROM SystemUsers u JOIN Roles r ON u.RoleID = r.RoleID WHERE r.RoleName = '业务员' ORDER BY u.UserID ASC OFFSET ? ROWS FETCH NEXT ? ROWS ONLY", (offset, per_page))
        
        columns = [column[0] for column in cursor.description]
        staff = [dict(zip(columns, row)) for row in cursor.fetchall()]
        
        # 获取总记录数
        cursor.execute("SELECT COUNT(*) FROM SystemUsers u JOIN Roles r ON u.RoleID = r.RoleID WHERE r.RoleName = '业务员'")
        total = cursor.fetchone()[0]
        total_pages = (total + per_page - 1) // per_page
        
        conn.close()
        return jsonify({
            "data": staff,
            "page": page,
            "per_page": per_page,
            "total": total,
            "total_pages": total_pages
        }), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# 获取单个业务员
@bp.route('/<int:id>', methods=['GET'])
def get_staff_member(id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT u.*, r.RoleName FROM SystemUsers u JOIN Roles r ON u.RoleID = r.RoleID WHERE u.UserID = ? AND r.RoleName = '业务员'", (id,))
        
        columns = [column[0] for column in cursor.description]
        staff_member = dict(zip(columns, cursor.fetchone()))
        conn.close()
        return jsonify(staff_member), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# 创建业务员
@bp.route('/', methods=['POST'])
def create_staff():
    try:
        data = request.get_json()
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # 获取业务员角色ID
        cursor.execute("SELECT RoleID FROM Roles WHERE RoleName = '业务员'")
        role_id = cursor.fetchone()[0]
        
        # 创建业务员用户
        cursor.execute("INSERT INTO SystemUsers (Username, Password, RoleID, RealName, Status, CreateDate) VALUES (?, ?, ?, ?, 1, GETDATE())", (data['Username'], data['Password'], role_id, data['RealName']))
        
        conn.commit()
        conn.close()
        return jsonify({"message": "业务员创建成功"}), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# 更新业务员
@bp.route('/<int:id>', methods=['PUT'])
def update_staff(id):
    try:
        data = request.get_json()
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # 检查业务员是否存在
        cursor.execute("SELECT 1 FROM SystemUsers u JOIN Roles r ON u.RoleID = r.RoleID WHERE u.UserID = ? AND r.RoleName = '业务员'", (id,))
        if not cursor.fetchone():
            conn.close()
            return jsonify({"error": "业务员不存在"}), 404
        
        # 更新业务员信息
        cursor.execute("""
            UPDATE SystemUsers
            SET Username = ?, RealName = ?, Status = ?
            WHERE UserID = ?
        """, (data['Username'], data['RealName'], data['Status'], id))
        
        # 如果提供了新密码，则更新密码
        if 'Password' in data and data['Password']:
            cursor.execute("""
                UPDATE SystemUsers
                SET Password = ?
                WHERE UserID = ?
            """, (data['Password'], id))
        
        conn.commit()
        conn.close()
        return jsonify({"message": "业务员更新成功"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# 删除业务员
@bp.route('/<int:id>', methods=['DELETE'])
def delete_staff(id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # 检查业务员是否存在
        cursor.execute("SELECT 1 FROM SystemUsers u JOIN Roles r ON u.RoleID = r.RoleID WHERE u.UserID = ? AND r.RoleName = '业务员'", (id,))
        if not cursor.fetchone():
            conn.close()
            return jsonify({"error": "业务员不存在"}), 404
        
        # 删除业务员
        cursor.execute("DELETE FROM SystemUsers WHERE UserID = ?", (id,))
        
        conn.commit()
        conn.close()
        return jsonify({"message": "业务员删除成功"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500
