from datetime import date, datetime, time

from dateutil.relativedelta import relativedelta

from constants import CUSTOMER_STATUS_ARREARS, ROLE_CUSTOMER
from models import Bill, Customer, CustomerPackage, Package, db


def build_bill_filters(current_user, customer_id, customer_id_query, bill_month_query, status_query):
    query = db.session.query(Bill)

    if current_user["role_id"] == ROLE_CUSTOMER:
        if customer_id is None:
            return query.filter(False)
        query = query.filter(Bill.CustomerID == customer_id)

    if customer_id_query:
        query = query.filter(Bill.CustomerID == customer_id_query)
    if bill_month_query:
        query = query.filter(Bill.BillMonth.like(f"%{bill_month_query}%"))
    if status_query:
        query = query.filter(Bill.PaymentStatus == int(status_query))

    return query


def serialize_stats_row(total_bills, paid_bills, unpaid_bills, total_revenue, total_customers: int):
    return {
        "totalCustomers": total_customers,
        "totalBills": total_bills or 0,
        "totalPaid": paid_bills or 0,
        "totalUnpaid": unpaid_bills or 0,
        "totalRevenue": float(total_revenue or 0),
    }


def _build_due_date(bill_month: str) -> datetime:
    try:
        year = int(bill_month[:4])
        month = int(bill_month[4:6])
        due_day = date(year, month, 1) + relativedelta(months=1, days=14)
    except ValueError:
        due_day = date.today() + relativedelta(days=15)
    return datetime.combine(due_day, time.min)


def generate_monthly_bills(bill_month: str):
    created = 0

    active_customers = (
        db.session.query(Customer.CustomerID)
        .join(
            CustomerPackage,
            (Customer.CustomerID == CustomerPackage.CustomerID) & (CustomerPackage.EndDate.is_(None)),
        )
        .group_by(Customer.CustomerID)
        .all()
    )

    for customer_tuple in active_customers:
        customer_id = customer_tuple[0]

        existing_bill = db.session.query(Bill).filter_by(CustomerID=customer_id, BillMonth=bill_month).first()
        if existing_bill:
            continue

        package_info = (
            db.session.query(Package.MonthlyFee)
            .join(CustomerPackage, CustomerPackage.PackageID == Package.PackageID)
            .filter(CustomerPackage.CustomerID == customer_id, CustomerPackage.EndDate.is_(None))
            .first()
        )
        if not package_info:
            continue

        monthly_fee = package_info[0]
        due_date = _build_due_date(bill_month)

        new_bill = Bill(
            CustomerID=customer_id,
            BillMonth=bill_month,
            MonthlyFee=monthly_fee,
            CallFee=0,
            DataFee=0,
            ServiceFee=0,
            TotalAmount=monthly_fee,
            DueDate=due_date,
        )
        db.session.add(new_bill)

        db.session.query(Customer).filter_by(CustomerID=customer_id).update({"Status": CUSTOMER_STATUS_ARREARS})
        created += 1

    return created
