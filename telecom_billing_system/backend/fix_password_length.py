from db import get_db_connection

def fix_db():
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("ALTER TABLE SystemUsers ALTER COLUMN Password VARCHAR(255);")
        conn.commit()
        print("Successfully updated Password column length to VARCHAR(255).")
    except Exception as e:
        print(f"Failed to update database schema: {e}")
    finally:
        if 'conn' in locals() and conn:
            conn.close()

if __name__ == '__main__':
    fix_db()
