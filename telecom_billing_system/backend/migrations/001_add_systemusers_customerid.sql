/*
Migration: add CustomerID link for SystemUsers
Target DB: SQL Server

Purpose:
1. Add SystemUsers.CustomerID
2. Backfill existing customer users by matching RealName -> Customers.Name
3. Add index and foreign key constraint
4. Provide verification queries
*/

BEGIN TRY
    BEGIN TRANSACTION;

    PRINT 'Step 1: add CustomerID column if missing';
    IF COL_LENGTH('dbo.SystemUsers', 'CustomerID') IS NULL
    BEGIN
        ALTER TABLE dbo.SystemUsers
        ADD CustomerID INT NULL;
    END

    PRINT 'Step 2: backfill CustomerID for existing normal users';
    ;WITH MatchedUsers AS (
        SELECT
            su.UserID,
            c.CustomerID,
            ROW_NUMBER() OVER (PARTITION BY su.UserID ORDER BY c.CustomerID) AS rn
        FROM dbo.SystemUsers su
        INNER JOIN dbo.Customers c
            ON su.RealName = c.Name
        WHERE su.RoleID = 3
          AND su.CustomerID IS NULL
    )
    UPDATE su
    SET su.CustomerID = mu.CustomerID
    FROM dbo.SystemUsers su
    INNER JOIN MatchedUsers mu
        ON su.UserID = mu.UserID
       AND mu.rn = 1;

    PRINT 'Step 3: create index if missing';
    IF NOT EXISTS (
        SELECT 1
        FROM sys.indexes
        WHERE name = 'IX_SystemUsers_CustomerID'
          AND object_id = OBJECT_ID('dbo.SystemUsers')
    )
    BEGIN
        CREATE INDEX IX_SystemUsers_CustomerID
        ON dbo.SystemUsers(CustomerID);
    END

    PRINT 'Step 4: add foreign key if missing';
    IF NOT EXISTS (
        SELECT 1
        FROM sys.foreign_keys
        WHERE name = 'FK_SystemUsers_Customers'
    )
    BEGIN
        ALTER TABLE dbo.SystemUsers
        ADD CONSTRAINT FK_SystemUsers_Customers
        FOREIGN KEY (CustomerID) REFERENCES dbo.Customers(CustomerID);
    END

    COMMIT TRANSACTION;
    PRINT 'Migration completed successfully.';
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0
        ROLLBACK TRANSACTION;

    PRINT 'Migration failed.';
    THROW;
END CATCH;

PRINT 'Verification 1: current SystemUsers structure';
SELECT
    COLUMN_NAME,
    DATA_TYPE,
    IS_NULLABLE
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_NAME = 'SystemUsers'
ORDER BY ORDINAL_POSITION;

PRINT 'Verification 2: users without CustomerID after backfill';
SELECT
    UserID,
    Username,
    RealName,
    RoleID,
    CustomerID
FROM dbo.SystemUsers
WHERE RoleID = 3
  AND CustomerID IS NULL;

PRINT 'Verification 3: customer-linked normal users';
SELECT
    su.UserID,
    su.Username,
    su.RealName,
    su.CustomerID,
    c.Name AS CustomerName
FROM dbo.SystemUsers su
LEFT JOIN dbo.Customers c
    ON su.CustomerID = c.CustomerID
WHERE su.RoleID = 3
ORDER BY su.UserID;
