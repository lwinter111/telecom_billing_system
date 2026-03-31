from functools import wraps

from flask import current_app, g, request
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer

from constants import ROLE_LABELS
from models import Role, SystemUser, db
from utils.response import fail


def _serializer():
    return URLSafeTimedSerializer(current_app.config["SECRET_KEY"], salt="telecom-billing-auth")


def create_token(user_id: int, role_id: int) -> str:
    return _serializer().dumps({"user_id": user_id, "role_id": role_id})


def verify_token(token: str):
    max_age = current_app.config.get("TOKEN_MAX_AGE_SECONDS", 28800)
    return _serializer().loads(token, max_age=max_age)


def extract_token() -> str | None:
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        return auth_header[7:].strip()
    return None


def get_current_user():
    if hasattr(g, "current_user"):
        return g.current_user

    token = extract_token()
    if not token:
        return None

    try:
        payload = verify_token(token)
    except SignatureExpired:
        g.auth_error = "登录状态已过期，请重新登录"
        return None
    except BadSignature:
        g.auth_error = "无效的登录凭证"
        return None

    record = (
        db.session.query(SystemUser, Role.RoleName)
        .join(Role, SystemUser.RoleID == Role.RoleID)
        .filter(SystemUser.UserID == payload["user_id"], SystemUser.Status == 1)
        .first()
    )
    if not record:
        g.auth_error = "用户不存在或已被禁用"
        return None

    user, role_name = record
    g.current_user = {
        "user_id": user.UserID,
        "username": user.Username,
        "real_name": user.RealName,
        "role_id": user.RoleID,
        "role_name": role_name or ROLE_LABELS.get(user.RoleID, "未知角色"),
    }
    return g.current_user


def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user = get_current_user()
        if not user:
            return fail(getattr(g, "auth_error", "未登录"), status=401, code=401)
        return fn(*args, **kwargs)

    return wrapper


def require_roles(*role_ids: int):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            user = get_current_user()
            if not user:
                return fail(getattr(g, "auth_error", "未登录"), status=401, code=401)
            if user["role_id"] not in role_ids:
                return fail("无权限执行该操作", status=403, code=403)
            return fn(*args, **kwargs)

        return wrapper

    return decorator
