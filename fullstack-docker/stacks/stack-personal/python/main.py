"""Minimal FastAPI service wired to the shared MariaDB."""
import os

import pymysql
from fastapi import FastAPI

app = FastAPI(title="python-api")


def get_connection():
    return pymysql.connect(
        host=os.getenv("DB_HOST", "mariadb"),
        port=int(os.getenv("DB_PORT", "3306")),
        user=os.getenv("DB_USER"),
        password=os.getenv("DB_PASSWORD"),
        database=os.getenv("DB_NAME"),
        cursorclass=pymysql.cursors.DictCursor,
    )


@app.get("/")
def root():
    return {"service": "python-api", "message": "Hello from FastAPI"}


@app.get("/health")
def health():
    try:
        conn = get_connection()
        with conn.cursor() as cur:
            cur.execute("SELECT 1")
        conn.close()
        return {"status": "ok", "db": "up"}
    except Exception:
        return {"status": "degraded", "db": "down"}
