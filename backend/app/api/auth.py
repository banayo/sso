from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
import httpx
from typing import Optional

from app.core.database import get_db
from app.core.config import settings
from app.core.auth import create_access_token
from app.model.users import User, UserRole
from app.schemas.user import UserResponse

router = APIRouter(prefix="/auth", tags=["authentication"])

class CallbackRequest(BaseModel):
    code: str
    redirect_uri: Optional[str] = None

class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

@router.post("/callback", response_model=TokenResponse)
async def auth_callback(
    data: CallbackRequest,
    db: Session = Depends(get_db)
):
    # DEVELOPMENT / TESTING FALLBACK (MOCK LOGIN)
    # If client_id is not set, or code starts with "mock-"
    is_mock = not settings.authentik_client_id or data.code.startswith("mock-")
    
    if is_mock:
        # Determine which mock user based on the code suffix
        user_id = 1 # default demo_user
        if "admin" in data.code.lower():
            user_id = 2 # demo_admin
        elif "tech" in data.code.lower():
            user_id = 3 # demo_tech
            
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            # Fallback if seed doesn't exist for some reason
            # Create a mock user
            role = UserRole.USER
            if "admin" in data.code.lower():
                role = UserRole.ADMIN
            elif "tech" in data.code.lower():
                role = UserRole.TECH
                
            emp_id_suffix = "002" if role == UserRole.ADMIN else ("003" if role == UserRole.TECH else "001")
            user = User(
                line_user_id=f"mock-{role.lower()}-sub",
                name=f"Mock {role.capitalize()}",
                emp_id=f"EMP{emp_id_suffix}",
                role=role,
                phone="0800000000",
                profile_image_url=None
            )
            db.add(user)
            db.commit()
            db.refresh(user)

        jwt_payload = {
            "user_id": user.id,
            "emp_id": user.emp_id,
            "role": user.role
        }
        access_token = create_access_token(jwt_payload)
        return TokenResponse(
            access_token=access_token,
            token_type="bearer",
            user=user
        )

    # ACTUAL SSO AUTHENTIK INTEGRATION FLOW
    issuer = settings.authentik_issuer.rstrip("/")
    discovery_url = f"{issuer}/.well-known/openid-configuration"
    
    # Step 1: Discover OIDC Endpoints
    async with httpx.AsyncClient() as client:
        try:
            disc_response = await client.get(discovery_url, timeout=5.0)
            disc_response.raise_for_status()
            oidc_config = disc_response.json()
            token_endpoint = oidc_config["token_endpoint"]
            userinfo_endpoint = oidc_config["userinfo_endpoint"]
        except Exception as e:
            # Fallback construct paths if discovery fails
            # Authentik endpoints are at the base domain, not under the issuer path
            from urllib.parse import urlparse
            parsed = urlparse(issuer)
            base_url = f"{parsed.scheme}://{parsed.netloc}"
            token_endpoint = f"{base_url}/application/o/token/"
            userinfo_endpoint = f"{base_url}/application/o/userinfo/"

    # Step 2: Exchange Authorization Code for Access Token
    async with httpx.AsyncClient() as client:
        exchange_data = {
            "grant_type": "authorization_code",
            "code": data.code,
            "redirect_uri": data.redirect_uri or settings.authentik_redirect_uri,
            "client_id": settings.authentik_client_id,
            "client_secret": settings.authentik_client_secret
        }
        try:
            exchange_response = await client.post(token_endpoint, data=exchange_data, timeout=5.0)
            exchange_response.raise_for_status()
            tokens = exchange_response.json()
            access_token = tokens["access_token"]
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Failed to exchange code with Authentik: {str(e)}"
            )

    # Step 3: Fetch User Information from Authentik Userinfo Endpoint
    async with httpx.AsyncClient() as client:
        userinfo_headers = {"Authorization": f"Bearer {access_token}"}
        try:
            userinfo_response = await client.get(userinfo_endpoint, headers=userinfo_headers, timeout=5.0)
            userinfo_response.raise_for_status()
            user_info = userinfo_response.json()
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Failed to fetch user profile from Authentik: {str(e)}"
            )

    # Step 4: Map Userinfo claims to Database User
    sub = user_info.get("sub")
    if not sub:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Authentik userinfo response missing 'sub' claim"
        )

    # Try finding user by line_user_id (maps OIDC sub)
    user = db.query(User).filter(User.line_user_id == sub).first()
    
    # Try finding user by matching employee ID (using username/preferred_username or email prefix)
    preferred_username = user_info.get("preferred_username") or user_info.get("nickname")
    email = user_info.get("email")
    emp_id = preferred_username or (email.split("@")[0] if email else None)

    if not user and emp_id:
        user = db.query(User).filter(User.emp_id.ilike(emp_id)).first()

    # Determine role based on groups claim mapping
    groups = user_info.get("groups", [])
    groups_lower = [g.lower() for g in groups]
    
    role = UserRole.USER
    if any(g in groups_lower for g in ["admin", "admins"]):
        role = UserRole.ADMIN
    elif any(g in groups_lower for g in ["tech", "technician", "technicians"]):
        role = UserRole.TECH

    if not user:
        # Create user
        user = User(
            line_user_id=sub,
            name=user_info.get("name") or preferred_username or "SSO User",
            emp_id=emp_id.upper() if emp_id else f"EMP-{sub[:8]}".upper(),
            role=role,
            phone=user_info.get("phone_number"),
            profile_image_url=user_info.get("picture")
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    else:
        # Sync user profile attributes
        user.line_user_id = sub
        user.role = role
        if user_info.get("name"):
            user.name = user_info.get("name")
        if user_info.get("picture"):
            user.profile_image_url = user_info.get("picture")
        db.commit()
        db.refresh(user)

    # Step 5: Issue local JWT Token
    jwt_payload = {
        "user_id": user.id,
        "emp_id": user.emp_id,
        "role": user.role
    }
    local_token = create_access_token(jwt_payload)

    return TokenResponse(
        access_token=local_token,
        token_type="bearer",
        user=user
    )
