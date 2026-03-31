from flask import Blueprint, request
from werkzeug.security import check_password_hash, generate_password_hash

from constants import ROLE_ADMIN, ROLE_LABELS
from models import Role, SystemUser, db
from utils.auth import create_token, get_current_user, login_required, require_roles
from utils.response import fail, ok


bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def _serialize_user(sys_user: SystemUser, role_name: str | None = None):
    return {
        "user_id": sys_user.UserID,
        "username": sys_user.Username,
        "real_name": sys_user.RealName,
        "role_id": sys_user.RoleID,
        "role_name": role_name or ROLE_LABELS.get(sys_user.RoleID, "未知角色"),
    }


@bp.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    username = (data.get("username") or "").strip()
    password = data.get("password") or ""
    if not username or not password:
        return fail("请输入用户名和密码")

    record = (
        db.session.query(SystemUser, Role.RoleName)
        .join(Role, SystemUser.RoleID == Role.RoleID)
        .filter(SystemUser.Username == username, SystemUser.Status == 1)
        .first()
    )
    if not record:
        return fail("用户名或密码错误", status=401, code=401)

    sys_user, role_name = record
    is_valid = False
    if sys_user.Password == password:
        is_valid = True
        sys_user.Password = generate_password_hash(password)
        db.session.commit()
    elif check_password_hash(sys_user.Password, password):
        is_valid = True

    if not is_valid:
        return fail("用户名或密码错误", status=401, code=401)

    user = _serialize_user(sys_user, role_name)
    token = create_token(sys_user.UserID, sys_user.RoleID)
    return ok({"token": token, "user": user}, "登录成功")


@bp.route("/current-user", methods=["GET"])
@login_required
def current_user():
    return ok(get_current_user())


@bp.route("/roles", methods=["GET"])
@require_roles(ROLE_ADMIN)
def get_roles():
    roles = Role.query.all()
    data = [
        {
            "RoleID": role.RoleID,
            "RoleName": ROLE_LABELS.get(role.RoleID, role.RoleName),
            "Description": role.Description,
        }
        for role in roles
    ]
    return ok(data)


@bp.route("/users", methods=["GET"])
@require_roles(ROLE_ADMIN)
def get_system_users():
    records = db.session.query(SystemUser, Role.RoleName).join(Role, SystemUser.RoleID == Role.RoleID).all()
    users = [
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
    return ok(users)
