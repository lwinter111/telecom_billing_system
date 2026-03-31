import datetime

from flask import Blueprint, request
from werkzeug.security import generate_password_hash

from constants import ROLE_ADMIN, ROLE_LABELS, ROLE_STAFF
from models import Role, SystemUser, db
from utils.auth import require_roles
from utils.response import fail, ok
from utils.sorting import normalize_sorting_args


bp = Blueprint("staff", __name__, url_prefix="/api/staff")


STAFF_SORT_FIELDS = {
    "UserID": lambda order: (order(SystemUser.UserID),),
    "Username": lambda order: (order(SystemUser.Username), order(SystemUser.UserID)),
    "RealName": lambda order: (order(SystemUser.RealName), order(SystemUser.UserID)),
    "Status": lambda order: (order(SystemUser.Status), order(SystemUser.UserID)),
    "CreateDate": lambda order: (order(SystemUser.CreateDate), order(SystemUser.UserID)),
}


@bp.route("/", methods=["GET"])
@require_roles(ROLE_ADMIN)
def get_staff():
    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 10, type=int)
    offset = (page - 1) * per_page
    sort_by, _, direction = normalize_sorting_args(
        request.args.get("sort_by"),
        request.args.get("sort_order"),
        STAFF_SORT_FIELDS,
        default_field="UserID",
        default_order="asc",
    )

    base_query = (
        db.session.query(SystemUser, Role.RoleName)
        .join(Role, SystemUser.RoleID == Role.RoleID)
        .filter(SystemUser.RoleID == ROLE_STAFF)
    )
    records = base_query.order_by(*STAFF_SORT_FIELDS[sort_by](direction)).offset(offset).limit(per_page).all()
    total = base_query.count()
    total_pages = (total + per_page - 1) // per_page

    data = [
        {
            "UserID": user.UserID,
            "Username": user.Username,
            "RealName": user.RealName,
            "RoleID": user.RoleID,
            "RoleName": ROLE_LABELS.get(user.RoleID, role_name),
            "Status": user.Status,
            "CreateDate": user.CreateDate.strftime("%Y-%m-%d %H:%M:%S") if user.CreateDate else None,
        }
        for user, role_name in records
    ]
    return ok(data, total=total, page=page, per_page=per_page, total_pages=total_pages)


@bp.route("/<int:user_id>", methods=["GET"])
@require_roles(ROLE_ADMIN)
def get_staff_member(user_id: int):
    record = (
        db.session.query(SystemUser, Role.RoleName)
        .join(Role, SystemUser.RoleID == Role.RoleID)
        .filter(SystemUser.UserID == user_id, SystemUser.RoleID == ROLE_STAFF)
        .first()
    )
    if not record:
        return fail("业务员不存在", status=404, code=404)
    user, role_name = record
    return ok(
        {
            "UserID": user.UserID,
            "Username": user.Username,
            "RealName": user.RealName,
            "RoleID": user.RoleID,
            "RoleName": ROLE_LABELS.get(user.RoleID, role_name),
            "Status": user.Status,
            "CreateDate": user.CreateDate.strftime("%Y-%m-%d %H:%M:%S") if user.CreateDate else None,
        }
    )


@bp.route("/", methods=["POST"])
@require_roles(ROLE_ADMIN)
def create_staff():
    data = request.get_json(silent=True) or {}
    role = Role.query.filter_by(RoleID=ROLE_STAFF).first()
    if not role:
        return fail("缺少业务员角色配置", status=500, code=500)

    user = SystemUser(
        Username=data.get("Username"),
        Password=generate_password_hash(data.get("Password", "")),
        RoleID=ROLE_STAFF,
        RealName=data.get("RealName"),
        Status=1,
        CreateDate=datetime.datetime.now(),
    )
    db.session.add(user)
    db.session.commit()
    return ok(message="业务员创建成功", status=201)


@bp.route("/<int:user_id>", methods=["PUT"])
@require_roles(ROLE_ADMIN)
def update_staff(user_id: int):
    user = SystemUser.query.filter_by(UserID=user_id, RoleID=ROLE_STAFF).first()
    if not user:
        return fail("业务员不存在", status=404, code=404)

    data = request.get_json(silent=True) or {}
    user.Username = data.get("Username")
    user.RealName = data.get("RealName")
    user.Status = data.get("Status", user.Status)
    if data.get("Password"):
        user.Password = generate_password_hash(data["Password"])
    db.session.commit()
    return ok(message="业务员更新成功")


@bp.route("/<int:user_id>", methods=["DELETE"])
@require_roles(ROLE_ADMIN)
def delete_staff(user_id: int):
    user = SystemUser.query.filter_by(UserID=user_id, RoleID=ROLE_STAFF).first()
    if not user:
        return fail("业务员不存在", status=404, code=404)
    db.session.delete(user)
    db.session.commit()
    return ok(message="业务员删除成功")
