from constants import ROLE_CUSTOMER
from models import db, SystemUser


def find_customer_id_for_user(user_id: int):
    user = db.session.query(SystemUser).filter_by(UserID=user_id, RoleID=ROLE_CUSTOMER).first()
    return user.CustomerID if user else None


def sync_customer_link(customer_id: int, customer_name: str):
    db.session.query(SystemUser).filter_by(CustomerID=customer_id, RoleID=ROLE_CUSTOMER).update(
        {"CustomerID": customer_id, "RealName": customer_name}
    )
