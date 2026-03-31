import time

from flask import jsonify, request


BLACKLIST = set()
REQUEST_COUNTS = {}
RATE_LIMIT = 80
WINDOW_SIZE = 60


def setup_gateway(app):
    @app.before_request
    def api_gateway_interceptor():
        if request.method == "OPTIONS":
            return None

        ip = request.remote_addr or "unknown"
        if ip in BLACKLIST:
            return jsonify({"code": 403, "message": "当前设备已被限制访问", "data": None}), 403

        current_time = int(time.time())
        record = REQUEST_COUNTS.get(ip)
        if not record or current_time - record["window_start"] > WINDOW_SIZE:
            REQUEST_COUNTS[ip] = {"count": 1, "window_start": current_time}
        else:
            record["count"] += 1
            if record["count"] > RATE_LIMIT:
                return jsonify({"code": 429, "message": "请求过于频繁，请稍后再试", "data": None}), 429

        request.gateway_start_timestamp = time.time()
