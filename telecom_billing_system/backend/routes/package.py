from flask import Blueprint, request, jsonify
from db import get_db_connection

# 创建蓝图
bp = Blueprint('package', __name__, url_prefix='/api/packages')

# 获取套餐列表
@bp.route('/', methods=['GET'])
def get_packages():
    try:
        # 获取分页参数
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 10, type=int)
        offset = (page - 1) * per_page
        
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # 获取分页数据
        cursor.execute("""
            SELECT * FROM Packages
            ORDER BY PackageID ASC
            OFFSET ? ROWS FETCH NEXT ? ROWS ONLY
        """, (offset, per_page))
        
        columns = [column[0] for column in cursor.description]
        packages = [dict(zip(columns, row)) for row in cursor.fetchall()]
        
        # 获取总记录数
        cursor.execute("SELECT COUNT(*) FROM Packages")
        total = cursor.fetchone()[0]
        total_pages = (total + per_page - 1) // per_page
        
        conn.close()
        return jsonify({
            "data": packages,
            "page": page,
            "per_page": per_page,
            "total": total,
            "total_pages": total_pages
        }), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# 获取单个套餐
@bp.route('/<int:id>', methods=['GET'])
def get_package(id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM Packages WHERE PackageID = ?", (id,))
        columns = [column[0] for column in cursor.description]
        package = dict(zip(columns, cursor.fetchone()))
        conn.close()
        if package:
            return jsonify(package), 200
        else:
            return jsonify({"error": "套餐不存在"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# 创建套餐
@bp.route('/', methods=['POST'])
def create_package():
    try:
        data = request.get_json()
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO Packages (PackageName, MonthlyFee, CallMinutes, DataGB, SMSCount, Description)
            VALUES (?, ?, ?, ?, ?, ?)
        """, (
            data['PackageName'], data['MonthlyFee'], data['CallMinutes'],
            data['DataGB'], data['SMSCount'], data['Description']
        ))
        conn.commit()
        conn.close()
        return jsonify({"message": "套餐创建成功"}), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# 更新套餐
@bp.route('/<int:id>', methods=['PUT'])
def update_package(id):
    try:
        data = request.get_json()
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("""
            UPDATE Packages
            SET PackageName = ?, MonthlyFee = ?, CallMinutes = ?, DataGB = ?, SMSCount = ?, Description = ?
            WHERE PackageID = ?
        """, (
            data['PackageName'], data['MonthlyFee'], data['CallMinutes'],
            data['DataGB'], data['SMSCount'], data['Description'], id
        ))
        conn.commit()
        conn.close()
        return jsonify({"message": "套餐更新成功"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# 删除套餐
@bp.route('/<int:id>', methods=['DELETE'])
def delete_package(id):
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("DELETE FROM Packages WHERE PackageID = ?", (id,))
        conn.commit()
        conn.close()
        return jsonify({"message": "套餐删除成功"}), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500
