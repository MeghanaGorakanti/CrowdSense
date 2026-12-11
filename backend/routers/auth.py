"""Email + password auth: register, login, logout, session check, profile update."""

import uuid

from fastapi import APIRouter, HTTPException, Request, Response

from lib.db import db
from lib.session import (
    create_session,
    destroy_session,
    get_current_user,
    hash_password,
    require_current_user,
    verify_password,
)
from models.app_models import (
    AuthUser,
    LoginIn,
    MeOut,
    ProfileUpdateIn,
    RegisterIn,
    utcnow,
)

router = APIRouter(prefix="/auth", tags=["auth"])


def _to_auth_user(doc: dict) -> AuthUser:
    return AuthUser(id=doc["id"], email=doc["email"], display_name=doc["display_name"])


@router.post("/register", response_model=AuthUser, status_code=201)
async def register(payload: RegisterIn, response: Response) -> AuthUser:
    email = payload.email.strip().lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(
            status_code=409, detail="This email already has an account. Please log in."
        )
    user = {
        "id": str(uuid.uuid4()),
        "email": email,
        "password_hash": hash_password(payload.password),
        "display_name": payload.display_name.strip(),
        "created_at": utcnow(),
    }
    await db.users.insert_one(user)
    await create_session(response, user["id"])
    return _to_auth_user(user)


@router.post("/login", response_model=AuthUser)
async def login(payload: LoginIn, response: Response) -> AuthUser:
    email = payload.email.strip().lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        # One message for both cases — never reveal whether the email exists.
        raise HTTPException(status_code=401, detail="The email or password is incorrect.")
    await create_session(response, user["id"])
    return _to_auth_user(user)


@router.post("/logout", status_code=204)
async def logout(request: Request, response: Response) -> None:
    await destroy_session(request, response)


@router.get("/me", response_model=MeOut)
async def me(request: Request) -> MeOut:
    user = await get_current_user(request)
    return MeOut(user=_to_auth_user(user) if user else None)


@router.patch("/profile", response_model=AuthUser)
async def update_profile(payload: ProfileUpdateIn, request: Request) -> AuthUser:
    user = await require_current_user(request)
    display_name = payload.display_name.strip()
    await db.users.update_one({"id": user["id"]}, {"$set": {"display_name": display_name}})
    user["display_name"] = display_name
    return _to_auth_user(user)
