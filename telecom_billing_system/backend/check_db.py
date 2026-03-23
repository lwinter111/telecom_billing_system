import pyodbc
import base64
from urllib.parse import quote

conn_str = "DRIVER={ODBC Driver 17 for SQL Server};SERVER=LAPTOP-ULVCRFQL\\SQLEXPRESS;DATABASE=TelecomBilling;Trusted_Connection=yes;charset=utf8"
conn = pyodbc.connect(conn_str, autocommit=True)
cursor = conn.cursor()

print('=== 测试普通用户查询账单 ===')
print()

user_id = 15
user_role = '普通用户'

cursor.execute("""
    SELECT c.CustomerID
    FROM SystemUsers su
    JOIN Customers c ON su.RealName = c.Name
    WHERE su.UserID = ? AND su.RoleID = 3
""", (user_id,))
customer = cursor.fetchone()
print(f'用户ID={user_id}, 角色={user_role} 对应的客户ID:', customer[0] if customer else '未找到')

print()

if customer:
    customer_id = customer[0]
    cursor.execute("""
        SELECT b.*, c.Name AS CustomerName
        FROM Bills b
        LEFT JOIN Customers c ON b.CustomerID = c.CustomerID
        WHERE b.CustomerID = ?
        ORDER BY b.BillMonth DESC, c.Name ASC
    """, (customer_id,))
    
    print(f'客户ID={customer_id} 的账单:')
    for row in cursor.fetchall():
        print(row)

print()

print('=== 测试普通用户查询缴费记录 ===')
print()

cursor.execute("""
    SELECT p.*, b.BillMonth, b.TotalAmount, b.CustomerID, c.Name AS CustomerName
    FROM Payments p
    JOIN Bills b ON p.BillID = b.BillID
    LEFT JOIN Customers c ON b.CustomerID = c.CustomerID
    WHERE b.CustomerID = ?
    ORDER BY p.PaymentDate ASC, c.Name ASC
""", (customer_id,))

print(f'客户ID={customer_id} 的缴费记录:')
for row in cursor.fetchall():
    print(row)

conn.close()
