from datetime import datetime

from flask import Blueprint, request
from sqlalchemy import literal

from constants import PAYMENT_METHODS, ROLE_ADMIN, ROLE_CUSTOMER, ROLE_STAFF
from models import Bill, Customer, Payment, db
from services.identity import find_customer_id_for_user
from services.payments import apply_payment, build_payment_filters
from utils.auth import get_current_user, require_roles
from utils.response import fail, ok
from utils.sorting import normalize_sorting_args


bp = Blueprint("payment", __name__, url_prefix="/api/payments")


PAYMENT_SORT_FIELDS = {
    "PaymentID": lambda item: item.get("PaymentID") or 0,
    "CustomerID": lambda item: item.get("CustomerID") or 0,
    "CustomerName": lambda item: (item.get("CustomerName") or "").lower(),
    "BillID": lambda item: item.get("BillID") or 0,
    "PaymentAmount": lambda item: float(item.get("PaymentAmount") or 0),
    "PaymentMethod": lambda item: (item.get("PaymentMethod") or "").lower(),
    "PaymentDate": lambda item: item.get("PaymentDate") or datetime.min,
}


@bp.route("/", methods=["GET"])
@require_roles(ROLE_ADMIN, ROLE_STAFF, ROLE_CUSTOMER)
def get_all_payments():
    page = request.args.get("page", default=1, type=int)
    per_page = request.args.get("per_page", default=10, type=int)
    current_user = get_current_user()

    try:
        customer_id = None
        if current_user["role_id"] == ROLE_CUSTOMER:
            customer_id = find_customer_id_for_user(current_user["user_id"])
            if not customer_id:
                return ok([], total=0, page=page, per_page=per_page, total_pages=0)

        actual_results = (
            build_payment_filters(current_user, customer_id)
            .with_entities(
                Payment.PaymentID.label("PaymentID"),
                Bill.CustomerID.label("CustomerID"),
                Customer.Name.label("CustomerName"),
                Payment.BillID.label("BillID"),
                Payment.PaymentAmount.label("PaymentAmount"),
                Payment.PaymentMethod.label("PaymentMethod"),
                Payment.PaymentDate.label("PaymentDate"),
            )
            .join(Bill, Payment.BillID == Bill.BillID)
            .outerjoin(Customer, Bill.CustomerID == Customer.CustomerID)
            .all()
        )

        fallback_query = (
            db.session.query(
                (-Bill.BillID).label("PaymentID"),
                Bill.CustomerID.label("CustomerID"),
                Customer.Name.label("CustomerName"),
                Bill.BillID.label("BillID"),
                Bill.TotalAmount.label("PaymentAmount"),
                literal("账单同步").label("PaymentMethod"),
                Bill.DueDate.label("PaymentDate"),
            )
            .outerjoin(Customer, Bill.CustomerID == Customer.CustomerID)
            .outerjoin(Payment, Payment.BillID == Bill.BillID)
            .filter(Bill.PaymentStatus == 1, Payment.PaymentID.is_(None))
        )
        if current_user["role_id"] == ROLE_CUSTOMER and customer_id is not None:
            fallback_query = fallback_query.filter(Bill.CustomerID == customer_id)

        fallback_results = fallback_query.all()

        payments = [dict(row._mapping) for row in actual_results]
        payments.extend(dict(row._mapping) for row in fallback_results)

        sort_by, sort_order, _ = normalize_sorting_args(
            request.args.get("sort_by"),
            request.args.get("sort_order"),
            PAYMENT_SORT_FIELDS,
            default_field="PaymentDate",
            default_order="desc",
        )

        payments.sort(
            key=lambda item: (PAYMENT_SORT_FIELDS[sort_by](item), item.get("PaymentID") or 0),
            reverse=sort_order == "desc",
        )

        total = len(payments)
        start = (page - 1) * per_page
        end = start + per_page
        total_pages = (total + per_page - 1) // per_page
        return ok(payments[start:end], total=total, page=page, per_page=per_page, total_pages=total_pages)
    except Exception as exc:
        return fail(str(exc), status=500, code=500)


@bp.route("/", methods=["POST"])
@require_roles(ROLE_ADMIN, ROLE_STAFF, ROLE_CUSTOMER)
def process_payment():
    data = request.get_json(silent=True) or {}
    bill_id = data.get("BillID")

    try:
        payment_amount = float(data.get("PaymentAmount", 0))
    except (TypeError, ValueError):
        return fail("请提供正确的账单和缴费金额", status=400, code=400)

    payment_method = data.get("PaymentMethod")
    if not bill_id or payment_amount <= 0:
        return fail("请提供正确的账单和缴费金额", status=400, code=400)
    if payment_method not in PAYMENT_METHODS:
        return fail("不支持的缴费方式", status=400, code=400)

    current_user = get_current_user()
    try:
        bill = db.session.query(Bill).filter_by(BillID=bill_id).first()
        if not bill:
            return fail("账单不存在", status=404, code=404)
        if bill.PaymentStatus == 1:
            return fail("该账单已缴费", status=400, code=400)

        if current_user["role_id"] == ROLE_CUSTOMER:
            user_customer_id = find_customer_id_for_user(current_user["user_id"])
            if user_customer_id != bill.CustomerID:
                return fail("无权缴纳该账单", status=403, code=403)

        db.session.add(
            Payment(
                BillID=bill_id,
                PaymentAmount=payment_amount,
                PaymentMethod=payment_method,
                PaymentDate=datetime.now(),
            )
        )

        result = apply_payment(bill_id, payment_amount)
        if result.get("error"):
            db.session.rollback()
            return fail(result["error"], status=result["status"], code=result["status"])

        db.session.commit()
        return ok(message="缴费成功", status=201)
    except Exception as exc:
        db.session.rollback()
        return fail(str(exc), status=500, code=500)
