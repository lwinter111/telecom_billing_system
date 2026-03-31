from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()

class Role(db.Model):
    __tablename__ = 'Roles'
    RoleID = db.Column(db.Integer, primary_key=True, autoincrement=True)
    RoleName = db.Column(db.String(20), nullable=False)
    Description = db.Column(db.String(100))

class SystemUser(db.Model):
    __tablename__ = 'SystemUsers'
    UserID = db.Column(db.Integer, primary_key=True, autoincrement=True)
    Username = db.Column(db.String(50), nullable=False, unique=True)
    Password = db.Column(db.String(255), nullable=False)
    RoleID = db.Column(db.Integer, db.ForeignKey('Roles.RoleID'))
    CustomerID = db.Column(db.Integer, db.ForeignKey('Customers.CustomerID'), nullable=True)
    RealName = db.Column(db.String(50))
    Status = db.Column(db.Integer, default=1)
    CreateDate = db.Column(db.DateTime)

class Customer(db.Model):
    __tablename__ = 'Customers'
    CustomerID = db.Column(db.Integer, primary_key=True, autoincrement=True)
    Name = db.Column(db.String(50), nullable=False)
    IDCard = db.Column(db.String(18))
    PhoneNumber = db.Column(db.String(11))
    Address = db.Column(db.String(200))
    Status = db.Column(db.Integer, default=1)
    RegistrationDate = db.Column(db.DateTime)
    
    # Relationships
    customer_packages = db.relationship('CustomerPackage', backref='customer', lazy='dynamic')
    bills = db.relationship('Bill', backref='customer', lazy='dynamic')

class Package(db.Model):
    __tablename__ = 'Packages'
    PackageID = db.Column(db.Integer, primary_key=True, autoincrement=True)
    PackageName = db.Column(db.String(50), nullable=False)
    MonthlyFee = db.Column(db.Numeric(10, 2))
    CallMinutes = db.Column(db.Integer)
    DataGB = db.Column(db.Numeric(10, 2))
    SMSCount = db.Column(db.Integer)
    Description = db.Column(db.String(200))

class CustomerPackage(db.Model):
    __tablename__ = 'CustomerPackages'
    AssociationID = db.Column(db.Integer, primary_key=True, autoincrement=True)
    CustomerID = db.Column(db.Integer, db.ForeignKey('Customers.CustomerID'))
    PackageID = db.Column(db.Integer, db.ForeignKey('Packages.PackageID'))
    StartDate = db.Column(db.DateTime, default=db.func.current_timestamp())
    EndDate = db.Column(db.DateTime, nullable=True)
    
    package = db.relationship('Package')

class Bill(db.Model):
    __tablename__ = 'Bills'
    BillID = db.Column(db.Integer, primary_key=True, autoincrement=True)
    CustomerID = db.Column(db.Integer, db.ForeignKey('Customers.CustomerID'))
    BillMonth = db.Column(db.String(6))
    MonthlyFee = db.Column(db.Numeric(10, 2))
    CallFee = db.Column(db.Numeric(10, 2))
    DataFee = db.Column(db.Numeric(10, 2))
    ServiceFee = db.Column(db.Numeric(10, 2))
    TotalAmount = db.Column(db.Numeric(10, 2))
    PaymentStatus = db.Column(db.Integer, default=0)
    DueDate = db.Column(db.DateTime)

class Payment(db.Model):
    __tablename__ = 'Payments'
    PaymentID = db.Column(db.Integer, primary_key=True, autoincrement=True)
    BillID = db.Column(db.Integer, db.ForeignKey('Bills.BillID'))
    PaymentAmount = db.Column(db.Numeric(10, 2))
    PaymentDate = db.Column(db.DateTime)
    PaymentMethod = db.Column(db.String(20))

    bill = db.relationship('Bill', backref='payments')
