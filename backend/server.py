"""Backend REST independiente para Mente en Equilibrio (solo biblioteca estándar)."""

from __future__ import annotations

import hashlib
import hmac
import json
import os
import secrets
import sqlite3
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse


ROOT = Path(__file__).resolve().parent
DB_PATH = Path(os.environ.get("MENTE_DB_PATH", ROOT / "mente_en_equilibrio.db"))
HOST = os.environ.get("MENTE_HOST", "0.0.0.0")
PORT = int(os.environ.get("MENTE_PORT", "8000"))
ITERATIONS = 310_000
TOKENS: dict[str, int] = {}


def connect() -> sqlite3.Connection:
    db = sqlite3.connect(DB_PATH)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA foreign_keys = ON")
    return db


def initialize() -> None:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with connect() as db:
        db.executescript("""
            CREATE TABLE IF NOT EXISTS usuarios (
                idUsuario INTEGER PRIMARY KEY AUTOINCREMENT,
                nombreUsuario TEXT NOT NULL,
                nombreNormalizado TEXT NOT NULL UNIQUE,
                contrasenaHash TEXT NOT NULL,
                contrasenaSal TEXT NOT NULL,
                creadoEn TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE IF NOT EXISTS registros (
                idRegistro INTEGER PRIMARY KEY AUTOINCREMENT,
                idUsuario INTEGER NOT NULL REFERENCES usuarios(idUsuario) ON DELETE CASCADE,
                idAmbito INTEGER NOT NULL CHECK (idAmbito BETWEEN 1 AND 4),
                fechaHora TEXT NOT NULL,
                estadoSincronizacion TEXT NOT NULL DEFAULT 'sincronizado',
                datos TEXT NOT NULL DEFAULT '{}',
                creadoEn TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                actualizadoEn TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
            CREATE INDEX IF NOT EXISTS idx_registros_usuario_fecha
                ON registros(idUsuario, fechaHora DESC);
        """)


def password_hash(password: str, salt: bytes) -> bytes:
    return hashlib.pbkdf2_hmac("sha256", password.encode(), salt, ITERATIONS)


class ApiHandler(BaseHTTPRequestHandler):
    server_version = "MenteEnEquilibrioAPI/1.0"

    def log_message(self, fmt: str, *args: object) -> None:
        # No registrar cuerpos, contraseñas, ni cabeceras de autorización.
        super().log_message(fmt, *args)

    def send_json(self, status: int, payload: object) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Authorization, Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
        self.end_headers()
        self.wfile.write(body)

    def body(self) -> dict:
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if size > 64 * 1024:
                raise ValueError("Cuerpo demasiado grande")
            value = json.loads(self.rfile.read(size) or b"{}")
            if not isinstance(value, dict):
                raise ValueError("Se esperaba un objeto JSON")
            return value
        except (ValueError, json.JSONDecodeError):
            raise ValueError("JSON inválido") from None

    def user_id(self) -> int | None:
        scheme, _, token = self.headers.get("Authorization", "").partition(" ")
        return TOKENS.get(token) if scheme.lower() == "bearer" else None

    def do_OPTIONS(self) -> None:
        self.send_json(204, {})

    def do_GET(self) -> None:
        path = urlparse(self.path).path.rstrip("/")
        if path == "/health":
            self.send_json(200, {"status": "ok", "service": "mente-en-equilibrio"})
            return
        uid = self.user_id()
        if uid is None:
            self.send_json(401, {"error": "Autenticación requerida"})
            return
        if path == "/api/registros":
            with connect() as db:
                rows = db.execute("SELECT * FROM registros WHERE idUsuario=? ORDER BY fechaHora DESC, idRegistro DESC", (uid,)).fetchall()
            self.send_json(200, [self.record(row) for row in rows])
            return
        if path.startswith("/api/registros/"):
            record_id = self.path_id(path)
            if record_id is None:
                return
            with connect() as db:
                row = db.execute("SELECT * FROM registros WHERE idRegistro=? AND idUsuario=?", (record_id, uid)).fetchone()
            if row is None:
                self.send_json(404, {"error": "Registro no encontrado"})
            else:
                self.send_json(200, self.record(row))
            return
        self.send_json(404, {"error": "Endpoint no encontrado"})

    def do_POST(self) -> None:
        path = urlparse(self.path).path.rstrip("/")
        try:
            data = self.body()
            if path == "/api/auth/registro":
                name = str(data.get("nombreUsuario", "")).strip()
                normalized = name.lower()
                password = data.get("contrasena")
                if not (3 <= len(name) <= 30 and name.isalnum()):
                    self.send_json(400, {"error": "El nombre debe tener 3 a 30 caracteres alfanuméricos"})
                    return
                if not isinstance(password, str) or len(password) < 8 or len(password) > 128:
                    self.send_json(400, {"error": "La contraseña debe tener entre 8 y 128 caracteres"})
                    return
                salt = secrets.token_bytes(16)
                try:
                    with connect() as db:
                        cur = db.execute("INSERT INTO usuarios(nombreUsuario,nombreNormalizado,contrasenaHash,contrasenaSal) VALUES(?,?,?,?)",
                                         (name, normalized, password_hash(password, salt).hex(), salt.hex()))
                        uid = cur.lastrowid
                except sqlite3.IntegrityError:
                    self.send_json(409, {"error": "El nombre de usuario ya está registrado"})
                    return
                token = secrets.token_urlsafe(32)
                TOKENS[token] = uid
                self.send_json(201, {"token": token, "usuario": {"idUsuario": uid, "nombreUsuario": name}})
                return
            if path == "/api/auth/login":
                normalized = str(data.get("nombreUsuario", "")).strip().lower()
                password = data.get("contrasena")
                with connect() as db:
                    user = db.execute("SELECT * FROM usuarios WHERE nombreNormalizado=?", (normalized,)).fetchone()
                if user is None or not isinstance(password, str) or not hmac.compare_digest(
                    password_hash(password, bytes.fromhex(user["contrasenaSal"])).hex(), user["contrasenaHash"]
                ):
                    self.send_json(401, {"error": "Credenciales inválidas"})
                    return
                token = secrets.token_urlsafe(32)
                TOKENS[token] = user["idUsuario"]
                self.send_json(200, {"token": token, "usuario": {"idUsuario": user["idUsuario"], "nombreUsuario": user["nombreUsuario"]}})
                return
            uid = self.user_id()
            if uid is None:
                self.send_json(401, {"error": "Autenticación requerida"})
                return
            if path == "/api/registros":
                record = self.validate_record(data)
                with connect() as db:
                    cur = db.execute("INSERT INTO registros(idUsuario,idAmbito,fechaHora,estadoSincronizacion,datos) VALUES(?,?,?,?,?)",
                                     (uid, record["idAmbito"], record["fechaHora"], record["estadoSincronizacion"], json.dumps(record["datos"], ensure_ascii=False)))
                    row = db.execute("SELECT * FROM registros WHERE idRegistro=?", (cur.lastrowid,)).fetchone()
                self.send_json(201, self.record(row))
                return
            self.send_json(404, {"error": "Endpoint no encontrado"})
        except ValueError as exc:
            self.send_json(400, {"error": str(exc)})

    def do_PUT(self) -> None:
        path = urlparse(self.path).path.rstrip("/")
        uid = self.user_id()
        if uid is None:
            self.send_json(401, {"error": "Autenticación requerida"})
            return
        if not path.startswith("/api/registros/"):
            self.send_json(404, {"error": "Endpoint no encontrado"})
            return
        record_id = self.path_id(path)
        if record_id is None:
            return
        try:
            record = self.validate_record(self.body())
        except ValueError as exc:
            self.send_json(400, {"error": str(exc)})
            return
        with connect() as db:
            cur = db.execute("UPDATE registros SET idAmbito=?,fechaHora=?,estadoSincronizacion=?,datos=?,actualizadoEn=CURRENT_TIMESTAMP WHERE idRegistro=? AND idUsuario=?",
                             (record["idAmbito"], record["fechaHora"], record["estadoSincronizacion"], json.dumps(record["datos"], ensure_ascii=False), record_id, uid))
            row = db.execute("SELECT * FROM registros WHERE idRegistro=? AND idUsuario=?", (record_id, uid)).fetchone()
        if cur.rowcount == 0:
            self.send_json(404, {"error": "Registro no encontrado"})
        else:
            self.send_json(200, self.record(row))

    def do_DELETE(self) -> None:
        path = urlparse(self.path).path.rstrip("/")
        uid = self.user_id()
        if uid is None:
            self.send_json(401, {"error": "Autenticación requerida"})
            return
        if not path.startswith("/api/registros/"):
            self.send_json(404, {"error": "Endpoint no encontrado"})
            return
        record_id = self.path_id(path)
        if record_id is None:
            return
        with connect() as db:
            cur = db.execute("DELETE FROM registros WHERE idRegistro=? AND idUsuario=?", (record_id, uid))
        if cur.rowcount == 0:
            self.send_json(404, {"error": "Registro no encontrado"})
        else:
            self.send_json(200, {"eliminado": True, "idRegistro": record_id})

    def path_id(self, path: str) -> int | None:
        try:
            return int(path.rsplit("/", 1)[1])
        except ValueError:
            self.send_json(400, {"error": "Identificador inválido"})
            return None

    @staticmethod
    def validate_record(data: dict) -> dict:
        try:
            scope = int(data["idAmbito"])
        except (KeyError, TypeError, ValueError):
            raise ValueError("idAmbito debe ser un número entre 1 y 4") from None
        if scope not in range(1, 5):
            raise ValueError("idAmbito debe ser un número entre 1 y 4")
        when = data.get("fechaHora")
        if not isinstance(when, str) or not when.strip() or len(when) > 40:
            raise ValueError("fechaHora es obligatoria (máximo 40 caracteres)")
        details = data.get("datos", {})
        if not isinstance(details, dict):
            raise ValueError("datos debe ser un objeto JSON")
        status = data.get("estadoSincronizacion", "sincronizado")
        if not isinstance(status, str) or len(status) > 30:
            raise ValueError("estadoSincronizacion inválido")
        return {"idAmbito": scope, "fechaHora": when.strip(), "estadoSincronizacion": status, "datos": details}

    @staticmethod
    def record(row: sqlite3.Row) -> dict:
        result = dict(row)
        result["datos"] = json.loads(result["datos"])
        return result


if __name__ == "__main__":
    initialize()
    print(f"Mente en Equilibrio API escuchando en http://{HOST}:{PORT}")
    ThreadingHTTPServer((HOST, PORT), ApiHandler).serve_forever()
