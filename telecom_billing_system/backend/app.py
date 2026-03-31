import logging

from flask import Flask
from flask_cors import CORS

from config import FLASK_CONFIG
from db import get_db_connection, get_sqlalchemy_uri
from middleware import setup_gateway
from models import db
from utils.response import fail, ok
from utils.schema import ensure_system_user_customer_link


def _register_blueprints(app: Flask):
    from routes import auth, bill, customer, package, payment, staff

    app.register_blueprint(auth.bp)
    app.register_blueprint(customer.bp)
    app.register_blueprint(package.bp)
    app.register_blueprint(bill.bp)
    app.register_blueprint(payment.bp)
    app.register_blueprint(staff.bp)


def create_app(testing: bool = False) -> Flask:
    app = Flask(__name__)
    app.config.from_mapping(FLASK_CONFIG)
    app.config["SQLALCHEMY_DATABASE_URI"] = get_sqlalchemy_uri()
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    app.config["TESTING"] = testing
    app.url_map.strict_slashes = False

    db.init_app(app)
    setup_gateway(app)
    CORS(app)

    if not testing:
        with app.app_context():
            ensure_system_user_customer_link()

        try:
            from sqlalchemy import text
            with app.app_context():
                db.session.execute(text("SELECT 1"))
            print("Database connection succeeded.")
        except Exception as exc:
            print(f"Database connection failed: {exc}")

    _register_blueprints(app)

    @app.route("/")
    def health_check():
        return ok({"status": "ok"}, "Telecom billing API is running")

    @app.errorhandler(Exception)
    def handle_exception(exc):
        logging.exception("Unhandled exception")
        debug_message = str(exc) if app.debug else "internal error"
        return fail("服务器内部错误", status=500, code=500, debug=debug_message)

    return app


app = create_app()


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
