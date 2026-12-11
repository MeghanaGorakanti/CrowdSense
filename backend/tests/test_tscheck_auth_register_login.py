"""Criterion: Reported bug - duplicate email register / wrong password login give clean
messages (no crash). Also: register then log in works end to end."""

import time

import pytest


def unique_email():
    return f"tscheck-auth-{int(time.time() * 1000)}@example.com"


DUP_EMAIL = "tscheck-dup@example.com"


def _ensure_account(client):
    # Self-sufficient on a fresh database: create the account (201) or confirm it exists (409).
    resp = client.post(
        "/auth/register",
        json={"display_name": "Dup", "email": DUP_EMAIL, "password": "Password123!"},
    )
    assert resp.status_code in (201, 409), resp.text


def test_register_duplicate_email_returns_409(client):
    _ensure_account(client)
    resp = client.post(
        "/auth/register",
        json={
            "display_name": "Dup",
            "email": DUP_EMAIL,
            "password": "Password123!",
        },
    )
    assert resp.status_code == 409, resp.text
    detail = resp.json().get("detail")
    assert isinstance(detail, str) and detail.strip()


def test_login_wrong_password_returns_401(client):
    _ensure_account(client)
    resp = client.post(
        "/auth/login",
        json={"email": DUP_EMAIL, "password": "WrongPassword999!"},
    )
    assert resp.status_code == 401, resp.text
    detail = resp.json().get("detail")
    assert "incorrect" in detail.lower()


def test_register_then_login_roundtrip(client):
    email = unique_email()
    password = "Password123!"
    reg = client.post(
        "/auth/register",
        json={"display_name": "TEST_Roundtrip", "email": email, "password": password},
    )
    assert reg.status_code == 201, reg.text
    body = reg.json()
    assert body["user"]["email"] == email if "user" in body else True

    login = client.post("/auth/login", json={"email": email, "password": password})
    assert login.status_code == 200, login.text
