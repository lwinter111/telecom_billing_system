from flask import Blueprint, request
from sqlalchemy import desc, func, or_
from sqlalchemy.exc import DataError, IntegrityError
from werkzeug.security import generate_password_hash

from constants import ROLE_ADMIN, ROLE_CUSTOMER, ROLE_STAFF
from models import db, Customer, CustomerPackage, Package, SystemUser, Bill, Payment
from utils.auth import require_roles
from utils.response import fail, ok
from utils.sorting import normalize_sorting_args


bp = Blueprint("customer", __name__, url_prefix="/api/customers")


CUSTOMER_SORT_FIELDS = {
    "CustomerID": lambda order: (order(Customer.CustomerID),),
    "Name": lambda order: (order(Customer.Name), order(Customer.CustomerID)),
    "PhoneNumber": lambda order: (order(Customer.PhoneNumber), order(Customer.CustomerID)),
    "Status": lambda order: (order(Customer.Status), order(Customer.CustomerID)),
    "RegistrationDate": lambda order: (order(Customer.RegistrationDate), order(Customer.CustomerID)),
    "CurrentPackageName": lambda order: (order(Package.PackageName), desc(Customer.CustomerID)),
}


@bp.route("/", methods=["GET"])
@require_roles(ROLE_ADMIN, ROLE_CUSTOMER, ROLE_STAFF)
def get_customers():
    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 10, type=int)
    keyword = (request.args.get("keyword") or "").strip()
    status = request.args.get("status", default=None, type=int)

    try:
        query = db.session.query(
            Customer.CustomerID,
            Customer.Name,
            Customer.IDCard,
            Customer.PhoneNumber,
            Customer.Address,
            Customer.Status,
            Customer.RegistrationDate,
            Package.PackageID.label('CurrentPackageID'),
            Package.PackageName.label('CurrentPackageName'),
            Package.MonthlyFee.label('CurrentPackageFee')
        ).outerjoin(
            CustomerPackage, (Customer.CustomerID == CustomerPackage.CustomerID) & (CustomerPackage.EndDate.is_(None))
        ).outerjoin(
            Package, CustomerPackage.PackageID == Package.PackageID
        )

        if keyword:
            keyword_like = f"%{keyword}%"
            query = query.filter(
                or_(
                    Customer.Name.like(keyword_like),
                    Customer.PhoneNumber.like(keyword_like),
                )
            )

        if status is not None:
            query = query.filter(Customer.Status == status)

        sort_by, _, direction = normalize_sorting_args(
            request.args.get("sort_by"),
            request.args.get("sort_order"),
            CUSTOMER_SORT_FIELDS,
            default_field="CustomerID",
            default_order="asc",
        )

        total = query.count()
        results = query.order_by(*CUSTOMER_SORT_FIELDS[sort_by](direction)).offset((page - 1) * per_page).limit(per_page).all()
        customers = [dict(row._mapping) for row in results]

        total_pages = (total + per_page - 1) // per_page
        return ok(customers, total=total, page=page, per_page=per_page, total_pages=total_pages)
    except Exception as exc:
        return fail(str(exc), status=500, code=500)


@bp.route("/<int:customer_id>", methods=["GET"])
@require_roles(ROLE_ADMIN, ROLE_CUSTOMER, ROLE_STAFF)
def get_customer(customer_id: int):
    try:
        query = db.session.query(
            Customer.CustomerID,
            Customer.Name,
            Customer.IDCard,
            Customer.PhoneNumber,
            Customer.Address,
            Customer.Status,
            Customer.RegistrationDate,
            Package.PackageID.label('CurrentPackageID'),
            Package.PackageName.label('CurrentPackageName'),
            Package.MonthlyFee.label('CurrentPackageFee'),
            SystemUser.UserID,
            SystemUser.Username
        ).outerjoin(
            CustomerPackage, (Customer.CustomerID == CustomerPackage.CustomerID) & (CustomerPackage.EndDate.is_(None))
        ).outerjoin(
            Package, CustomerPackage.PackageID == Package.PackageID
        ).outerjoin(
            SystemUser, (SystemUser.CustomerID == Customer.CustomerID) & (SystemUser.RoleID == ROLE_CUSTOMER)
        ).filter(Customer.CustomerID == customer_id)

        row = query.first()
        if not row:
            return fail("客户不存在", status=404, code=404)

        return ok(dict(row._mapping))
    except Exception as exc:
        return fail(str(exc), status=500, code=500)


@bp.route("/", methods=["POST"])
@require_roles(ROLE_ADMIN, ROLE_STAFF)
def create_customer():
    data = request.get_json(silent=True) or {}
    if not data.get("Name") or not data.get("IDCard") or not data.get("PhoneNumber"):
        return fail("请完整填写客户基本信息")

    username = (data.get("Username") or "").strip()
    password = data.get("Password") or ""
    if not username or not password:
        return fail("请填写登录用户名和密码")

    try:
        new_customer = Customer(
            Name=data.get("Name"),
            IDCard=data.get("IDCard"),
            PhoneNumber=data.get("PhoneNumber"),
            Address=data.get("Address"),
            RegistrationDate=func.now()
        )
        db.session.add(new_customer)
        db.session.flush()

        new_user = SystemUser(
            Username=username,
            Password=generate_password_hash(password),
            RoleID=ROLE_CUSTOMER,
            CustomerID=new_customer.CustomerID,
            RealName=data.get("Name"),
            Status=1,
            CreateDate=func.now()
        )
        db.session.add(new_user)

        db.session.commit()
        return ok({"CustomerID": new_customer.CustomerID}, "客户创建成功", status=201)
    except IntegrityError:
        db.session.rollback()
        return fail("客户身份证号、手机号或登录用户名已存在", status=400, code=400)
    except DataError:
        db.session.rollback()
        return fail("输入数据超出数据库字段限制，请检查手机号、身份证号或密码长度", status=400, code=400)
    except Exception as exc:
        db.session.rollback()
        return fail(str(exc), status=500, code=500)


@bp.route("/<int:customer_id>", methods=["PUT"])
@require_roles(ROLE_ADMIN, ROLE_STAFF)
def update_customer(customer_id: int):
    data = request.get_json(silent=True) or {}
    try:
        customer = db.session.query(Customer).filter_by(CustomerID=customer_id).first()
        if not customer:
            return fail("客户不存在", status=404, code=404)

        customer.Name = data.get("Name")
        customer.IDCard = data.get("IDCard")
        customer.PhoneNumber = data.get("PhoneNumber")
        customer.Address = data.get("Address")
        customer.Status = data.get("Status", 1)

        system_user = db.session.query(SystemUser).filter_by(CustomerID=customer_id, RoleID=ROLE_CUSTOMER).first()
        if system_user:
            system_user.RealName = data.get("Name")
            if data.get("Password"):
                system_user.Password = generate_password_hash(data["Password"])

        db.session.commit()
        return ok(message="客户更新成功")
    except Exception as exc:
        db.session.rollback()
        return fail(str(exc), status=500, code=500)


@bp.route("/<int:customer_id>", methods=["DELETE"])
@require_roles(ROLE_ADMIN, ROLE_STAFF)
def delete_customer(customer_id: int):
    try:
        customer = db.session.query(Customer).filter_by(CustomerID=customer_id).first()
        if not customer:
            return fail("客户不存在", status=404, code=404)

        bill_ids = [b.BillID for b in db.session.query(Bill.BillID).filter_by(CustomerID=customer_id).all()]
        if bill_ids:
            db.session.query(Payment).filter(Payment.BillID.in_(bill_ids)).delete(synchronize_session=False)

        db.session.query(Bill).filter_by(CustomerID=customer_id).delete(synchronize_session=False)
        db.session.query(CustomerPackage).filter_by(CustomerID=customer_id).delete(synchronize_session=False)
        db.session.query(SystemUser).filter_by(CustomerID=customer_id, RoleID=ROLE_CUSTOMER).delete(synchronize_session=False)

        db.session.delete(customer)
        db.session.commit()
        return ok(message="客户删除成功")
    except Exception as exc:
        db.session.rollback()
        return fail(str(exc), status=500, code=500)


@bp.route("/<int:customer_id>/assign-package", methods=["POST"])
@require_roles(ROLE_ADMIN, ROLE_STAFF)
def assign_package(customer_id: int):
    data = request.get_json(silent=True) or {}
    package_id = data.get("PackageID")
    if not package_id:
        return fail("请选择套餐")

    try:
        customer = db.session.query(Customer).filter_by(CustomerID=customer_id).first()
        if not customer:
            return fail("客户不存在", status=404, code=404)

        package = db.session.query(Package).filter_by(PackageID=package_id).first()
        if not package:
            return fail("套餐不存在", status=404, code=404)

        active_cp = db.session.query(CustomerPackage).filter_by(CustomerID=customer_id, EndDate=None).first()
        if active_cp:
            active_cp.EndDate = func.now()

        new_cp = CustomerPackage(
            CustomerID=customer_id,
            PackageID=package_id,
            StartDate=func.now()
        )
        db.session.add(new_cp)
        db.session.commit()
        return ok(message="套餐分配成功")
    except IntegrityError:
        db.session.rollback()
        return fail("套餐分配失败，请检查客户和套餐数据是否有效", status=400, code=400)
    except Exception as exc:
        db.session.rollback()
        return fail(str(exc), status=500, code=500)
