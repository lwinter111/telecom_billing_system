from sqlalchemy import text

from models import db


def ensure_system_user_customer_link():
    if db.engine.dialect.name != "mssql":
        return

    try:
        db.session.execute(text(
            """
            IF COL_LENGTH('SystemUsers', 'CustomerID') IS NULL
            BEGIN
                ALTER TABLE SystemUsers ADD CustomerID INT NULL;
            END
            """
        ))
        db.session.execute(text(
            """
            IF COL_LENGTH('SystemUsers', 'Password') IS NULL
            BEGIN
                ALTER TABLE SystemUsers ADD Password NVARCHAR(255) NOT NULL DEFAULT '';
            END
            ELSE
            BEGIN
                ALTER TABLE SystemUsers ALTER COLUMN Password NVARCHAR(255) NOT NULL;
            END
            """
        ))
        db.session.execute(text(
            """
            IF COL_LENGTH('Packages', 'DataGB') IS NOT NULL
            BEGIN
                ALTER TABLE Packages ALTER COLUMN DataGB DECIMAL(12, 2) NULL;
            END
            """
        ))
        db.session.execute(text(
            """
            UPDATE su
            SET su.CustomerID = c.CustomerID
            FROM SystemUsers su
            INNER JOIN Customers c ON su.RealName = c.Name
            WHERE su.RoleID = 3 AND su.CustomerID IS NULL
            """
        ))
        db.session.execute(text(
            """
            IF NOT EXISTS (
                SELECT 1
                FROM sys.indexes
                WHERE name = 'IX_SystemUsers_CustomerID'
                  AND object_id = OBJECT_ID('SystemUsers')
            )
            BEGIN
                CREATE INDEX IX_SystemUsers_CustomerID ON SystemUsers(CustomerID);
            END
            """
        ))
        db.session.commit()
    except Exception as exc:
        db.session.rollback()
        print(f"Schema compatibility check skipped: {exc}")
