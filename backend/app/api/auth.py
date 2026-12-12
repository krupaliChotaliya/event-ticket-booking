from fastapi import APIRouter, BackgroundTasks, status

from app.api.deps import CurrentUser, DbSession
from app.schemas.auth import (
    LoginRequest,
    RegisterRequest,
    ResendCodeRequest,
    TokenResponse,
    UserResponse,
    VerifyEmailRequest,
)
from app.services import auth as auth_service

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(data: RegisterRequest, db: DbSession, background: BackgroundTasks):
    return auth_service.register(db, data, background)


@router.post("/login", response_model=TokenResponse)
def login(data: LoginRequest, db: DbSession):
    return TokenResponse(access_token=auth_service.login(db, data))


@router.post("/verify-email", response_model=TokenResponse)
def verify_email(data: VerifyEmailRequest, db: DbSession):
    return TokenResponse(access_token=auth_service.verify_email(db, data))


@router.post("/resend-code")
def resend_code(data: ResendCodeRequest, db: DbSession, background: BackgroundTasks):
    auth_service.resend_code(db, data.email, background)
    return {"detail": "If the account exists, a new code has been sent"}


@router.get("/me", response_model=UserResponse)
def me(user: CurrentUser):
    return user
