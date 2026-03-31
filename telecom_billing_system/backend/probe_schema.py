from db import get_db_connection
import json

def probe():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT TABLE_NAME, COLUMN_NAME, DATA_TYPE, CHARACTER_MAXIMUM_LENGTH
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_NAME IN ('SystemUsers', 'Customers', 'Packages', 'Bills', 'Payments', 'Roles', 'CustomerPackages')
        ORDER BY TABLE_NAME, ORDINAL_POSITION
    """)
    rows = cursor.fetchall()
    schema = {}
    for row in rows:
        t, c, dt, ml = row
        if t not in schema: schema[t] = []
        schema[t].append(f"{c} ({dt}, {ml})")
    
    with open('schema_output.json', 'w', encoding='utf-8') as f:
        json.dump(schema, f, indent=2, ensure_ascii=False)

if __name__ == '__main__':
    probe()
