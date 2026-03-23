from flask import Blueprint, request, jsonify
from db import get_db_connection
import base64
from urllib.parse import unquote

# 创建蓝图
bp = Blueprint('bill', __name__, url_prefix='/api/bills')

# 获取账单列表（支持分页）
@bp.route('/', methods=['GET'])
def get_bills():
    try:
        # 获取分页参数
        page = request.args.get('page', default=1, type=int)
        per_page = request.args.get('per_page', default=10, type=int)
        offset = (page - 1) * per_page
        
        # 获取用户角色和ID
        user_role = request.headers.get('X-User-Role')
        user_id = request.headers.get('X-User-ID')
        
        # 解码角色名
        if user_role:
            try:
                decoded_bytes = base64.b64decode(user_role)
                decoded_str = decoded_bytes.decode('utf-8')
                user_role = unquote(decoded_str)
            except:
                pass
        
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # 构建查询条件
        query_conditions = []
        params = []
        
        # 如果是普通用户，只查询自己的账单
        if user_role == '普通用户':
            # 先查询普通用户对应的客户ID
            cursor.execute("""
                SELECT c.CustomerID
                FROM SystemUsers su
                JOIN Customers c ON su.RealName = c.Name
                WHERE su.UserID = ? AND su.RoleID = 3
            """, (user_id,))
            customer = cursor.fetchone()
            if customer:
                query_conditions.append("b.CustomerID = ?")
                params.append(customer[0])
            else:
                # 如果没有找到对应的客户，返回空结果
                conn.close()
                return jsonify({
                    "data": [],
                    "page": page,
                    "per_page": per_page,
                    "total": 0,
                    "total_pages": 0
                }), 200
        
        # 构建查询语句
        where_clause = "WHERE " + " AND ".join(query_conditions) if query_conditions else ""
        
        # 查询总记录数
        cursor.execute(f"""
            SELECT COUNT(*)
            FROM Bills b
            {where_clause}
        """, tuple(params))
        total = cursor.fetchone()[0]
        
        print(f"DEBUG: Total bills = {total}, where_clause = {where_clause}, params = {params}")
        
        # 查询当前页数据
        params.extend([offset, per_page])
        cursor.execute(f"""
            SELECT b.*, c.Name AS CustomerName
            FROM Bills b
            LEFT JOIN Customers c ON b.CustomerID = c.CustomerID
            {where_clause}
            ORDER BY b.BillMonth DESC, c.Name ASC
            OFFSET ? ROWS FETCH NEXT ? ROWS ONLY
        """, tuple(params))
        
        columns = [column[0] for column in cursor.description]
        bills = [dict(zip(columns, row)) for row in cursor.fetchall()]
        
        # 计算总页数
        total_pages = (total + per_page - 1) // per_page
        
        conn.close()
        
        # 返回分页数据
        return jsonify({
            "data": bills,
            "page": page,
            "per_page": per_page,
            "total": total,
            "total_pages": total_pages
        }), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# 获取客户账单（支持分页）
@bp.route('/customer/<int:customer_id>', methods=['GET'])
def get_customer_bills(customer_id):
    try:
        # 获取分页参数
        page = request.args.get('page', default=1, type=int)
        per_page = request.args.get('per_page', default=10, type=int)
        offset = (page - 1) * per_page
        
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # 查询总记录数
        cursor.execute("""
            SELECT COUNT(*)
            FROM Bills b
            LEFT JOIN Customers c ON b.CustomerID = c.CustomerID
            LEFT JOIN Payments p ON b.BillID = p.BillID
            WHERE b.CustomerID = ?
        """, (customer_id,))
        total = cursor.fetchone()[0]
        
        # 查询当前页数据
        cursor.execute("""
            SELECT b.*, c.Name AS CustomerName
            FROM Bills b
            LEFT JOIN Customers c ON b.CustomerID = c.CustomerID
            LEFT JOIN Payments p ON b.BillID = p.BillID
            WHERE b.CustomerID = ?
            ORDER BY b.BillMonth ASC, c.Name ASC
            OFFSET ? ROWS FETCH NEXT ? ROWS ONLY
        """, (customer_id, offset, per_page))
        
        columns = [column[0] for column in cursor.description]
        bills = [dict(zip(columns, row)) for row in cursor.fetchall()]
        
        # 计算总页数
        total_pages = (total + per_page - 1) // per_page
        
        conn.close()
        
        # 返回分页数据
        return jsonify({
            "data": bills,
            "page": page,
            "per_page": per_page,
            "total": total,
            "total_pages": total_pages
        }), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# 生成月度账单
@bp.route('/generate', methods=['POST'])
def generate_bills():
    try:
        data = request.get_json()
        bill_month = data['BillMonth']  # 格式：YYYYMM
        
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # 获取所有有套餐的客户
        cursor.execute("""
            SELECT DISTINCT c.CustomerID
            FROM Customers c
            JOIN CustomerPackages cp ON c.CustomerID = cp.CustomerID
            WHERE cp.EndDate IS NULL
        """)
        customers = cursor.fetchall()
        
        for customer in customers:
            customer_id = customer[0]
            
            # 检查是否已生成该月账单
            cursor.execute("""
                SELECT COUNT(*) FROM Bills 
                WHERE CustomerID = ? AND BillMonth = ?
            """, (customer_id, bill_month))
            if cursor.fetchone()[0] > 0:
                continue
            
            # 获取客户当前套餐
            cursor.execute("""
                SELECT p.PackageID, p.MonthlyFee, p.CallMinutes, p.DataGB, p.SMSCount
                FROM CustomerPackages cp
                JOIN Packages p ON cp.PackageID = p.PackageID
                WHERE cp.CustomerID = ? AND cp.EndDate IS NULL
            """, (customer_id,))
            package = cursor.fetchone()
            
            if package:
                package_id, monthly_fee, call_minutes, data_gb, sms_count = package
                
                # 这里可以根据实际使用情况计算超出费用
                # 示例中简化处理，仅收取月租费
                call_fee = 0
                data_fee = 0
                service_fee = 0
                total_amount = monthly_fee + call_fee + data_fee + service_fee
                
                # 插入账单记录
                cursor.execute("""
                    INSERT INTO Bills (CustomerID, BillMonth, MonthlyFee, CallFee, DataFee, ServiceFee, TotalAmount, DueDate)
                    VALUES (?, ?, ?, ?, ?, ?, ?, DATEADD(DAY, 15, CONVERT(DATETIME, ? + '01', 112)))
                """, (customer_id, bill_month, monthly_fee, call_fee, data_fee, service_fee, total_amount, bill_month))
                
                # 将客户状态设置为欠费（因为有新的未缴费账单）
                cursor.execute("""
                    UPDATE Customers 
                    SET Status = 0 
                    WHERE CustomerID = ?
                """, (customer_id,))
        
        conn.commit()
        conn.close()
        return jsonify({"message": "月度账单生成成功"}), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500