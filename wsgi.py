"""WSGI entry point - for PythonAnywhere or any WSGI host.

The same ApiCore that powers the dev server handles /api/*, and this module
serves the static files itself, so the whole app runs on one Python web app.
"""

import json
import mimetypes
import os
from email.message import Message
from http import HTTPStatus

from server import ApiCore, ROOT

INDEX = os.path.join(ROOT, 'index.html')
DATA_ROOT = os.path.join(ROOT, 'data')


def _headers_from_environ(environ):
    headers = Message()
    for key, value in environ.items():
        if key.startswith('HTTP_'):
            headers[key[5:].replace('_', '-').title()] = value
        elif key in ('CONTENT_TYPE', 'CONTENT_LENGTH'):
            headers[key.replace('_', '-').title()] = value
    return headers


def _respond(start_response, status, ctype, data, extra=None):
    phrase = HTTPStatus(status).phrase if status in HTTPStatus._value2member_map_ else 'OK'
    headers = [('Content-Type', ctype), ('Content-Length', str(len(data)))]
    if extra:
        headers.extend(extra)
    start_response(f'{status} {phrase}', headers)
    return [data]


def application(environ, start_response):
    method = (environ.get('REQUEST_METHOD') or 'GET').upper()
    path = environ.get('PATH_INFO') or '/'

    try:
        length = int(environ.get('CONTENT_LENGTH') or 0)
    except ValueError:
        length = 0
    body = environ['wsgi.input'].read(length) if length > 0 else b''

    # ---- the API ----
    result = ApiCore(_headers_from_environ(environ)).handle(method, path, body)
    if result is not None:
        status, payload = result
        data = json.dumps(payload, ensure_ascii=False).encode('utf-8')
        return _respond(start_response, status, 'application/json; charset=utf-8', data, [('Cache-Control', 'no-store')])

    # ---- static files ----
    if method not in ('GET', 'HEAD'):
        return _respond(start_response, 405, 'text/plain', b'method not allowed')

    rel = path.lstrip('/')
    file_path = os.path.normpath(os.path.join(ROOT, rel)) if rel else INDEX
    if os.path.isdir(file_path):
        file_path = os.path.join(file_path, 'index.html')

    # never expose the data folder
    if os.path.commonpath([os.path.abspath(file_path), DATA_ROOT]) == DATA_ROOT and os.path.abspath(file_path) != ROOT:
        return _respond(start_response, 404, 'text/plain', b'not found')

    if not os.path.isfile(file_path):
        return _respond(start_response, 404, 'text/plain', b'not found')

    ctype = mimetypes.guess_type(file_path)[0] or 'application/octet-stream'
    if ctype.startswith('text/') or ctype in ('application/javascript', 'application/json', 'application/manifest+json'):
        ctype += '; charset=utf-8'
    with open(file_path, 'rb') as f:
        data = f.read()
    return _respond(start_response, 200, ctype, data)
