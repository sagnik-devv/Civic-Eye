from flask import jsonify


def success_response(message: str, data=None, meta=None, status_code: int = 200):
    payload = {
        "success": True,
        "message": message,
        "data": data if data is not None else {},
        "meta": meta if meta is not None else {},
    }
    return jsonify(payload), status_code


def error_response(
    message: str,
    code: str = "BAD_REQUEST",
    details=None,
    status_code: int = 400,
):
    payload = {
        "success": False,
        "message": message,
        "error": {
            "code": code,
            "details": details if details is not None else {},
        },
    }
    return jsonify(payload), status_code
