from flask import Blueprint, request, jsonify
from db import get_db_connection
import base64
from urllib.parse import unquote

# 创建蓝图
bp = Blueprint('payment', __name__, url_prefix='/api/payments')

# 获取所有缴费记录
@bp.route('/', methods=['GET'])
def get_all_payments():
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
        
        # 如果是普通用户，只查询自己的缴费记录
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
        count_query = "SELECT COUNT(*) FROM Payments p JOIN Bills b ON p.BillID = b.BillID LEFT JOIN Customers c ON b.CustomerID = c.CustomerID " + where_clause
        cursor.execute(count_query, tuple(params))
        total = cursor.fetchone()[0]
        
        # 查询分页数据
        params.extend([offset, per_page])
        data_query = "SELECT p.*, b.BillMonth, b.TotalAmount, b.CustomerID, c.Name AS CustomerName FROM Payments p JOIN Bills b ON p.BillID = b.BillID LEFT JOIN Customers c ON b.CustomerID = c.CustomerID " + where_clause + " ORDER BY p.PaymentDate ASC, c.Name ASC OFFSET ? ROWS FETCH NEXT ? ROWS ONLY"
        cursor.execute(data_query, tuple(params))
        columns = [column[0] for column in cursor.description]
        payments = [dict(zip(columns, row)) for row in cursor.fetchall()]
        
        conn.close()
        
        # 计算总页数
        total_pages = (total + per_page - 1) // per_page
        
        return jsonify({
            "data": payments,
            "page": page,
            "per_page": per_page,
            "total": total,
            "total_pages": total_pages
        }), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# 获取缴费记录
@bp.route('/customer/<int:customer_id>', methods=['GET'])
def get_customer_payments(customer_id):
    try:
        # 获取分页参数
        page = request.args.get('page', default=1, type=int)
        per_page = request.args.get('per_page', default=10, type=int)
        offset = (page - 1) * per_page
        
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # 查询总记录数
        cursor.execute("SELECT COUNT(*) FROM Payments p JOIN Bills b ON p.BillID = b.BillID LEFT JOIN Customers c ON b.CustomerID = c.CustomerID WHERE b.CustomerID = ?", (customer_id,))
        total = cursor.fetchone()[0]
        
        # 查询分页数据
        cursor.execute("SELECT p.*, b.BillMonth, b.TotalAmount, b.CustomerID, c.Name AS CustomerName FROM Payments p JOIN Bills b ON p.BillID = b.BillID LEFT JOIN Customers c ON b.CustomerID = c.CustomerID WHERE b.CustomerID = ? ORDER BY p.PaymentDate ASC, c.Name ASC OFFSET ? ROWS FETCH NEXT ? ROWS ONLY", (customer_id, offset, per_page))
        columns = [column[0] for column in cursor.description]
        payments = [dict(zip(columns, row)) for row in cursor.fetchall()]
        
        conn.close()
        
        # 计算总页数
        total_pages = (total + per_page - 1) // per_page
        
        return jsonify({
            "data": payments,
            "page": page,
            "per_page": per_page,
            "total": total,
            "total_pages": total_pages
        }), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# 处理缴费
@bp.route('/', methods=['POST'])
def process_payment():
    try:
        data = request.get_json()
        bill_id = data['BillID']
        payment_amount = data['PaymentAmount']
        payment_method = data['PaymentMethod']
        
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
        
        # 开始事务
        conn.autocommit = False
        
        try:
            # 获取账单信息（包括应缴费金额）
            cursor.execute("SELECT CustomerID, TotalAmount FROM Bills WHERE BillID = ?", (bill_id,))
            bill_info = cursor.fetchone()
            if not bill_info:
                conn.close()
                return jsonify({"error": "账单不存在"}), 404
            
            customer_id = bill_info[0]
            total_amount = bill_info[1]
            
            # 如果是普通用户，检查是否有权限缴纳该账单
            if user_role == '普通用户':
                cursor.execute("""
                    SELECT c.CustomerID
                    FROM SystemUsers su
                    JOIN Customers c ON su.RealName = c.Name
                    WHERE su.UserID = ? AND su.RoleID = 3
                """, (user_id,))
                user_customer = cursor.fetchone()
                if not user_customer or user_customer[0] != customer_id:
                    conn.close()
                    return jsonify({"error": "无权限缴纳该账单"}), 403
            
            # 插入缴费记录
            cursor.execute("INSERT INTO Payments (BillID, PaymentAmount, PaymentMethod) VALUES (?, ?, ?)", (bill_id, payment_amount, payment_method))
            
            # 更新账单状态
            cursor.execute("UPDATE Bills SET PaymentStatus = 1 WHERE BillID = ?", (bill_id,))
            
            # 检查实际缴费金额是否与应缴费金额匹配
            if abs(payment_amount - total_amount) > 0.01:  # 允许0.01的误差
                # 如果不匹配，将客户状态设置为欠费
                cursor.execute("UPDATE Customers SET Status = 0 WHERE CustomerID = ?", (customer_id,))
                
                # 计算未缴费金额
                unpaid_amount = total_amount - payment_amount
                
                # 如果实际缴费金额小于应缴费金额，生成新账单
                if payment_amount < total_amount:
                    # 获取当前账单月份
                    cursor.execute("SELECT BillMonth FROM Bills WHERE BillID = ?", (bill_id,))
                    current_month = cursor.fetchone()[0]
                    
                    # 获取当前账单的DueDate和MonthlyFee
                    cursor.execute("SELECT DueDate, MonthlyFee FROM Bills WHERE BillID = ?", (bill_id,))
                    bill_details = cursor.fetchone()
                    due_date = bill_details[0]
                    monthly_fee = bill_details[1]
                    
                    # 生成新账单，金额为未缴费金额
                    cursor.execute("INSERT INTO Bills (CustomerID, BillMonth, MonthlyFee, TotalAmount, PaymentStatus, DueDate) VALUES (?, ?, ?, ?, 0, ?)", (customer_id, current_month, monthly_fee, unpaid_amount, due_date))
            else:
                # 检查客户是否还有未缴费账单
                cursor.execute("SELECT COUNT(*) FROM Bills WHERE CustomerID = ? AND PaymentStatus = 0", (customer_id,))
                if cursor.fetchone()[0] == 0:
                    # 如果所有账单都已缴费且金额匹配，将客户状态更新为正常
                    cursor.execute("UPDATE Customers SET Status = 1 WHERE CustomerID = ?", (customer_id,))
            
            conn.commit()
            conn.close()
            return jsonify({"message": "缴费成功"}), 201
        except Exception as e:
            conn.rollback()
            conn.close()
            return jsonify({"error": str(e)}), 500
    except Exception as e:
        return jsonify({"error": str(e)}), 500