from constants import (
    BILL_STATUS_PAID,
    BILL_STATUS_UNPAID,
    CUSTOMER_STATUS_ACTIVE,
    CUSTOMER_STATUS_ARREARS,
    ROLE_CUSTOMER,
)
from models import Bill, Customer, Payment, db


def build_payment_filters(current_user, customer_id):
    query = db.session.query(Payment)
    if current_user["role_id"] == ROLE_CUSTOMER:
        if customer_id is None:
            return query.filter(False)
        query = query.join(Bill, Payment.BillID == Bill.BillID).filter(Bill.CustomerID == customer_id)
    return query


def apply_payment(bill_id, payment_amount):
    bill = db.session.query(Bill).filter_by(BillID=bill_id).first()
    if not bill:
        return {"error": "账单不存在", "status": 404}

    customer_id = bill.CustomerID
    total_amount = float(bill.TotalAmount or 0)
    bill_month = bill.BillMonth
    due_date = bill.DueDate
    monthly_fee = bill.MonthlyFee

    bill.PaymentStatus = BILL_STATUS_PAID

    if abs(payment_amount - total_amount) > 0.01:
        db.session.query(Customer).filter_by(CustomerID=customer_id).update({"Status": CUSTOMER_STATUS_ARREARS})
        unpaid_amount = total_amount - payment_amount
        if payment_amount < total_amount:
            db.session.add(
                Bill(
                    CustomerID=customer_id,
                    BillMonth=bill_month,
                    MonthlyFee=monthly_fee,
                    TotalAmount=unpaid_amount,
                    PaymentStatus=BILL_STATUS_UNPAID,
                    DueDate=due_date,
                )
            )
    else:
        unpaid_count = (
            db.session.query(Bill)
            .filter_by(CustomerID=customer_id, PaymentStatus=BILL_STATUS_UNPAID)
            .filter(Bill.BillID != bill_id)
            .count()
        )
        if unpaid_count == 0:
            db.session.query(Customer).filter_by(CustomerID=customer_id).update({"Status": CUSTOMER_STATUS_ACTIVE})

    return {"customer_id": customer_id, "total_amount": total_amount}
