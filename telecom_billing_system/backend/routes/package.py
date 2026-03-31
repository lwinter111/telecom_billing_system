from flask import Blueprint, request
from sqlalchemy import text
from sqlalchemy.exc import DataError, IntegrityError

from constants import ROLE_ADMIN, ROLE_CUSTOMER, ROLE_STAFF
from models import Package, db
from utils.auth import require_roles
from utils.response import fail, ok
from utils.sorting import normalize_sorting_args


bp = Blueprint("package", __name__, url_prefix="/api/packages")


PACKAGE_SORT_FIELDS = {
    "PackageID": lambda order: (order(Package.PackageID),),
    "PackageName": lambda order: (order(Package.PackageName), order(Package.PackageID)),
    "MonthlyFee": lambda order: (order(Package.MonthlyFee), order(Package.PackageID)),
    "CallMinutes": lambda order: (order(Package.CallMinutes), order(Package.PackageID)),
    "DataGB": lambda order: (order(Package.DataGB), order(Package.PackageID)),
    "SMSCount": lambda order: (order(Package.SMSCount), order(Package.PackageID)),
}


def _serialize_package(package: Package):
    return {
        "PackageID": package.PackageID,
        "PackageName": package.PackageName,
        "MonthlyFee": float(package.MonthlyFee) if package.MonthlyFee else 0,
        "CallMinutes": package.CallMinutes,
        "DataGB": float(package.DataGB) if package.DataGB else 0,
        "SMSCount": package.SMSCount,
        "Description": package.Description,
    }


def _validate_package_payload(data):
    package_name = (data.get("PackageName") or "").strip()
    if not package_name:
        return "请输入套餐名称"

    monthly_fee = data.get("MonthlyFee")
    if monthly_fee is None or float(monthly_fee) < 0:
        return "月租费必须大于或等于 0"

    call_minutes = int(data.get("CallMinutes") or 0)
    sms_count = int(data.get("SMSCount") or 0)
    data_gb = float(data.get("DataGB") or 0)

    if call_minutes < 0 or sms_count < 0 or data_gb < 0:
        return "套餐数值字段不能为负数"

    description = data.get("Description")
    if description and len(str(description)) > 200:
        return "描述长度不能超过 200 个字符"

    return None


@bp.route("/", methods=["GET"])
@require_roles(ROLE_ADMIN, ROLE_STAFF, ROLE_CUSTOMER)
def get_packages():
    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 10, type=int)
    offset = (page - 1) * per_page
    sort_by, _, direction = normalize_sorting_args(
        request.args.get("sort_by"),
        request.args.get("sort_order"),
        PACKAGE_SORT_FIELDS,
        default_field="PackageID",
        default_order="asc",
    )

    query = Package.query
    packages = query.order_by(*PACKAGE_SORT_FIELDS[sort_by](direction)).offset(offset).limit(per_page).all()
    total = query.count()
    total_pages = (total + per_page - 1) // per_page
    return ok([_serialize_package(item) for item in packages], total=total, page=page, per_page=per_page, total_pages=total_pages)


@bp.route("/<int:package_id>", methods=["GET"])
@require_roles(ROLE_ADMIN, ROLE_STAFF, ROLE_CUSTOMER)
def get_package(package_id: int):
    package = Package.query.get(package_id)
    if not package:
        return fail("套餐不存在", status=404, code=404)
    return ok(_serialize_package(package))


@bp.route("/", methods=["POST"])
@require_roles(ROLE_ADMIN)
def create_package():
    data = request.get_json(silent=True) or {}
    error = _validate_package_payload(data)
    if error:
        return fail(error, status=400, code=400)

    try:
        package = Package(
            PackageName=data.get("PackageName"),
            MonthlyFee=data.get("MonthlyFee"),
            CallMinutes=data.get("CallMinutes"),
            DataGB=data.get("DataGB"),
            SMSCount=data.get("SMSCount"),
            Description=data.get("Description"),
        )
        db.session.add(package)
        db.session.commit()
        return ok(message="套餐创建成功", status=201)
    except IntegrityError:
        db.session.rollback()
        return fail("套餐名称已存在或数据不符合约束", status=400, code=400)
    except DataError:
        db.session.rollback()
        return fail("套餐数据超出数据库字段范围，请检查月租费或流量大小", status=400, code=400)
    except Exception as exc:
        db.session.rollback()
        return fail(str(exc), status=500, code=500)


@bp.route("/<int:package_id>", methods=["PUT"])
@require_roles(ROLE_ADMIN)
def update_package(package_id: int):
    package = Package.query.get(package_id)
    if not package:
        return fail("套餐不存在", status=404, code=404)

    data = request.get_json(silent=True) or {}
    error = _validate_package_payload(data)
    if error:
        return fail(error, status=400, code=400)

    try:
        package.PackageName = data.get("PackageName")
        package.MonthlyFee = data.get("MonthlyFee")
        package.CallMinutes = data.get("CallMinutes")
        package.DataGB = data.get("DataGB")
        package.SMSCount = data.get("SMSCount")
        package.Description = data.get("Description")
        db.session.commit()
        return ok(message="套餐更新成功")
    except IntegrityError:
        db.session.rollback()
        return fail("套餐名称已存在或数据不符合约束", status=400, code=400)
    except DataError:
        db.session.rollback()
        return fail("套餐数据超出数据库字段范围，请检查月租费或流量大小", status=400, code=400)
    except Exception as exc:
        db.session.rollback()
        return fail(str(exc), status=500, code=500)


@bp.route("/<int:package_id>", methods=["DELETE"])
@require_roles(ROLE_ADMIN)
def delete_package(package_id: int):
    package = Package.query.get(package_id)
    if not package:
        return fail("套餐不存在", status=404, code=404)
    db.session.delete(package)
    db.session.commit()
    return ok(message="套餐删除成功")


@bp.route("/distribution", methods=["GET"])
@require_roles(ROLE_ADMIN, ROLE_STAFF)
def get_package_distribution():
    sql = text(
        """
        SELECT p.PackageName, COUNT(cp.CustomerID) AS UserCount
        FROM Packages p
        LEFT JOIN CustomerPackages cp ON p.PackageID = cp.PackageID AND cp.EndDate IS NULL
        GROUP BY p.PackageName
        ORDER BY p.PackageName
        """
    )
    result = db.session.execute(sql)
    data = [{"name": row[0], "value": row[1]} for row in result]
    return ok(data)
