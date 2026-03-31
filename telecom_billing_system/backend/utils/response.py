from flask import jsonify


def ok(data=None, message="ok", status=200, **extra):
    payload = {
        "code": 0,
        "message": message,
        "data": data,
    }
    payload.update(extra)
    return jsonify(payload), status


def fail(message="error", status=400, code=1, **extra):
    payload = {
        "code": code,
        "message": message,
        "data": None,
    }
    payload.update(extra)
    return jsonify(payload), status
