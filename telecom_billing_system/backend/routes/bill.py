from flask import Blueprint, request
from sqlalchemy import case, desc, func

from constants import ROLE_ADMIN, ROLE_CUSTOMER, ROLE_STAFF
from models import db, Bill, Customer
from services.bills import build_bill_filters, generate_monthly_bills, serialize_stats_row
from services.identity import find_customer_id_for_user
from utils.auth import get_current_user, require_roles
from utils.response import fail, ok
from utils.sorting import normalize_sorting_args


bp = Blueprint("bill", __name__, url_prefix="/api/bills")


BILL_SORT_FIELDS = {
    "BillID": lambda order: (order(Bill.BillID),),
    "CustomerID": lambda order: (order(Bill.CustomerID), desc(Bill.BillMonth), desc(Bill.BillID)),
    "CustomerName": lambda order: (order(Customer.Name), desc(Bill.BillMonth), desc(Bill.BillID)),
    "BillMonth": lambda order: (order(Bill.BillMonth), order(Bill.BillID)),
    "TotalAmount": lambda order: (order(Bill.TotalAmount), order(Bill.BillID)),
    "DueDate": lambda order: (order(Bill.DueDate), order(Bill.BillID)),
}


@bp.route("/", methods=["GET"])
@require_roles(ROLE_ADMIN, ROLE_STAFF, ROLE_CUSTOMER)
def get_bills():
    page = request.args.get("page", default=1, type=int)
    per_page = request.args.get("per_page", default=10, type=int)
    current_user = get_current_user()

    try:
        customer_id = None
        if current_user["role_id"] == ROLE_CUSTOMER:
            customer_id = find_customer_id_for_user(current_user["user_id"])
            if not customer_id:
                return ok([], total=0, page=page, per_page=per_page, total_pages=0)

        query = build_bill_filters(
            current_user,
            customer_id,
            request.args.get("customerId", ""),
            request.args.get("billMonth", ""),
            request.args.get("status", ""),
        )
        
        results_query = query.with_entities(
            Bill, Customer.Name.label("CustomerName")
        ).outerjoin(Customer, Bill.CustomerID == Customer.CustomerID)

        sort_by, _, direction = normalize_sorting_args(
            request.args.get("sort_by"),
            request.args.get("sort_order"),
            BILL_SORT_FIELDS,
            default_field="BillMonth",
            default_order="desc",
        )

        total = query.count()
        results = results_query.order_by(*BILL_SORT_FIELDS[sort_by](direction))\
            .offset((page - 1) * per_page).limit(per_page).all()

        bills = []
        for bill_obj, customer_name in results:
            b_dict = {
                c.name: getattr(bill_obj, c.name) for c in bill_obj.__table__.columns
            }
            b_dict["CustomerName"] = customer_name
            bills.append(b_dict)

        total_pages = (total + per_page - 1) // per_page
        return ok(bills, total=total, page=page, per_page=per_page, total_pages=total_pages)
    except Exception as exc:
        return fail(str(exc), status=500, code=500)


@bp.route("/generate", methods=["POST"])
@require_roles(ROLE_ADMIN)
def generate_bills():
    data = request.get_json(silent=True) or {}
    bill_month = data.get("BillMonth")
    if not bill_month or len(str(bill_month)) != 6:
        return fail("账单月份格式应为 YYYYMM")

    try:
        created = generate_monthly_bills(bill_month)
        db.session.commit()
        return ok({"created": created}, "账单生成成功", status=201)
    except Exception as exc:
        db.session.rollback()
        return fail(str(exc), status=500, code=500)


@bp.route("/stats", methods=["GET"])
@require_roles(ROLE_ADMIN, ROLE_STAFF)
def get_bill_stats():
    try:
        stats = db.session.query(
            func.count(Bill.BillID).label('TotalBills'),
            func.coalesce(func.sum(case((Bill.PaymentStatus == 1, 1), else_=0)), 0).label('PaidBills'),
            func.coalesce(func.sum(case((Bill.PaymentStatus == 0, 1), else_=0)), 0).label('UnpaidBills'),
            func.coalesce(func.sum(case((Bill.PaymentStatus == 1, Bill.TotalAmount), else_=0)), 0).label('TotalRevenue')
        ).first()
        
        total_customers = db.session.query(func.count(Customer.CustomerID)).scalar() or 0
        
        return ok(serialize_stats_row(
            stats.TotalBills, 
            stats.PaidBills, 
            stats.UnpaidBills, 
            stats.TotalRevenue, 
            total_customers
        ))
    except Exception as exc:
        return fail(str(exc), status=500, code=500)
