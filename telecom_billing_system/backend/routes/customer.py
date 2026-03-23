from flask import Blueprint, request, jsonify
from db import get_db_connection
import base64
from urllib.parse import unquote

# 创建蓝图
bp = Blueprint('customer', __name__, url_prefix='/api/customers')

# 获取用户角色
def get_user_role():
    user_role = request.headers.get('X-User-Role')
    if user_role:
        try:
            decoded_bytes = base64.b64decode(user_role)
            decoded_str = decoded_bytes.decode('utf-8')
            return unquote(decoded_str)
        except:
            pass
    return None

# 检查权限
def check_permission(allowed_roles):
    user_role = get_user_role()
    if not user_role or user_role not in allowed_roles:
        return False
    return True

# 获取客户列表
@bp.route('/', methods=['GET'])
def get_customers():
    try:
        # 获取分页参数
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 10, type=int)
        offset = (page - 1) * per_page
        
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # 获取分页数据
        cursor.execute("""
            SELECT 
                c.CustomerID, c.Name, c.IDCard, c.PhoneNumber, c.Address, c.Status, c.RegistrationDate,
                p.PackageID as CurrentPackageID, p.PackageName as CurrentPackageName, p.MonthlyFee as CurrentPackageFee
            FROM Customers c
            LEFT JOIN CustomerPackages cp ON c.CustomerID = cp.CustomerID AND cp.EndDate IS NULL
            LEFT JOIN Packages p ON cp.PackageID = p.PackageID
            ORDER BY c.Name ASC
            OFFSET ? ROWS FETCH NEXT ? ROWS ONLY
        """, (offset, per_page))
        
        columns = [column[0] for column in cursor.description]
        customers = [dict(zip(columns, row)) for row in cursor.fetchall()]
        
        # 获取总记录数
        cursor.execute("""
            SELECT COUNT(*)
            FROM Customers c
            LEFT JOIN CustomerPackages cp ON c.CustomerID = cp.CustomerID AND cp.EndDate IS NULL
            LEFT JOIN Packages p ON cp.PackageID = p.PackageID
        """)
        total = cursor.fetchone()[0]
        total_pages = (total + per_page - 1) // per_page
        
        conn.close()
        return jsonify({
            "data": customers,
            "page": page,
            "per_page": per_page,
            "total": total,
            "total_pages": total_pages
        }), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# 获取单个客户
@bp.route('/<int:id>', methods=['GET'])
def get_customer(id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("""
            SELECT 
                c.CustomerID, c.Name, c.IDCard, c.PhoneNumber, c.Address, c.Status, c.RegistrationDate,
                p.PackageID as CurrentPackageID, p.PackageName as CurrentPackageName, p.MonthlyFee as CurrentPackageFee,
                u.UserID, u.Username
            FROM Customers c
            LEFT JOIN CustomerPackages cp ON c.CustomerID = cp.CustomerID AND cp.EndDate IS NULL
            LEFT JOIN Packages p ON cp.PackageID = p.PackageID
            LEFT JOIN SystemUsers u ON c.Name = u.RealName AND u.RoleID = 3
            WHERE c.CustomerID = ?
        """, (id,))
        
        columns = [column[0] for column in cursor.description]
        customer = dict(zip(columns, cursor.fetchone()))
        conn.close()
        return jsonify(customer), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# 创建客户
@bp.route('/', methods=['POST'])
def create_customer():
    try:
        # 检查权限：只有超级管理员和业务员可以添加客户
        if not check_permission(['超级管理员', '业务员']):
            return jsonify({"error": "无权限执行此操作"}), 403
        
        data = request.get_json()
        conn = get_db_connection()
        cursor = conn.cursor()
        
        conn.autocommit = False
        
        try:
            cursor.execute("""
                INSERT INTO Customers (Name, IDCard, PhoneNumber, Address)
                VALUES (?, ?, ?, ?)
            """, (data['Name'], data['IDCard'], data['PhoneNumber'], data['Address']))
            
            cursor.execute("SELECT @@IDENTITY AS CustomerID")
            customer_id = cursor.fetchone()[0]
            
            if 'Username' in data and 'Password' in data:
                cursor.execute("""
                    INSERT INTO SystemUsers (Username, Password, RoleID, RealName, Status, CreateDate)
                    VALUES (?, ?, 3, ?, 1, GETDATE())
                """, (data['Username'], data['Password'], data['Name']))
            
            conn.commit()
            conn.close()
            return jsonify({"message": "客户创建成功", "CustomerID": customer_id}), 201
        except Exception as e:
            conn.rollback()
            conn.close()
            return jsonify({"error": str(e)}), 500
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# 更新客户
@bp.route('/<int:id>', methods=['PUT'])
def update_customer(id):
    try:
        # 检查权限：只有超级管理员和业务员可以编辑客户
        if not check_permission(['超级管理员', '业务员']):
            return jsonify({"error": "无权限执行此操作"}), 403
        
        data = request.get_json()
        conn = get_db_connection()
        cursor = conn.cursor()
        
        conn.autocommit = False
        
        try:
            cursor.execute("SELECT Name FROM Customers WHERE CustomerID = ?", (id,))
            customer = cursor.fetchone()
            if not customer:
                conn.close()
                return jsonify({"error": "客户不存在"}), 404
            
            customer_name = customer[0]
            
            cursor.execute("""
                UPDATE Customers
                SET Name = ?, IDCard = ?, PhoneNumber = ?, Address = ?, Status = ?
                WHERE CustomerID = ?
            """, (data['Name'], data['IDCard'], data['PhoneNumber'], data['Address'], data['Status'], id))
            
            if 'Password' in data and data['Password']:
                cursor.execute("""
                    UPDATE SystemUsers
                    SET Password = ?, RealName = ?
                    WHERE RealName = ? AND RoleID = 3
                """, (data['Password'], data['Name'], customer_name))
            
            conn.commit()
            conn.close()
            return jsonify({"message": "客户更新成功"}), 200
        except Exception as e:
            conn.rollback()
            conn.close()
            return jsonify({"error": str(e)}), 500
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# 删除客户
@bp.route('/<int:id>', methods=['DELETE'])
def delete_customer(id):
    try:
        # 检查权限：只有超级管理员和业务员可以删除客户
        if not check_permission(['超级管理员', '业务员']):
            return jsonify({"error": "无权限执行此操作"}), 403
        
        conn = get_db_connection()
        cursor = conn.cursor()
        
        conn.autocommit = False
        
        try:
            cursor.execute("SELECT Name FROM Customers WHERE CustomerID = ?", (id,))
            customer = cursor.fetchone()
            if not customer:
                conn.close()
                return jsonify({"error": "客户不存在"}), 404
            
            customer_name = customer[0]
            
            cursor.execute("SELECT BillID FROM Bills WHERE CustomerID = ?", (id,))
            bill_ids = [row[0] for row in cursor.fetchall()]
            
            if bill_ids:
                placeholders = ','.join('?' for _ in bill_ids)
                cursor.execute(f"DELETE FROM Payments WHERE BillID IN ({placeholders})", bill_ids)
            
            cursor.execute("DELETE FROM Bills WHERE CustomerID = ?", (id,))
            
            cursor.execute("DELETE FROM CustomerPackages WHERE CustomerID = ?", (id,))
            
            cursor.execute("DELETE FROM SystemUsers WHERE RealName = ? AND RoleID = 3", (customer_name,))
            
            cursor.execute("DELETE FROM Customers WHERE CustomerID = ?", (id,))
            
            conn.commit()
            conn.close()
            return jsonify({"message": "客户删除成功"}), 200
        except Exception as e:
            conn.rollback()
            conn.close()
            return jsonify({"error": str(e)}), 500
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# 为客户分配套餐
@bp.route('/<int:customer_id>/assign-package/', methods=['POST'])
def assign_package(customer_id):
    try:
        # 检查权限：只有超级管理员和业务员可以办理套餐
        if not check_permission(['超级管理员', '业务员']):
            return jsonify({"error": "无权限执行此操作"}), 403
        
        data = request.get_json()
        package_id = data['PackageID']
        
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # 检查客户和套餐是否存在
        cursor.execute("SELECT COUNT(*) FROM Customers WHERE CustomerID = ?", (customer_id,))
        if cursor.fetchone()[0] == 0:
            conn.close()
            return jsonify({"error": "客户不存在"}), 404
        
        cursor.execute("SELECT COUNT(*) FROM Packages WHERE PackageID = ?", (package_id,))
        if cursor.fetchone()[0] == 0:
            conn.close()
            return jsonify({"error": "套餐不存在"}), 404
        
        # 将现有套餐标记为过期
        cursor.execute("UPDATE CustomerPackages SET EndDate = GETDATE() WHERE CustomerID = ? AND EndDate IS NULL", (customer_id,))
        
        # 分配新套餐
        cursor.execute("INSERT INTO CustomerPackages (CustomerID, PackageID) VALUES (?, ?)", (customer_id, package_id))
        
        conn.commit()
        conn.close()
        return jsonify({"message": "套餐分配成功"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500
