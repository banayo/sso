from pydantic_settings import BaseSettings
from pydantic import field_validator

class Settings(BaseSettings):
    database_url: str
    secret_key: str
    
    authentik_issuer: str = ""
    authentik_client_id: str = ""
    authentik_client_secret: str = ""
    authentik_redirect_uri: str = ""
    jwt_algorithm: str = "HS256"

    @field_validator("database_url", mode="before")
    @classmethod
    def assemble_db_connection(cls, v: str) -> str:
        if isinstance(v, str):
            if v.startswith("postgresql://"):
                v = v.replace("postgresql://", "postgresql+psycopg://", 1)
            import os
            if os.path.exists("/.dockerenv"):
                for local_host in ["@localhost:", "@127.0.0.1:", "@localhost/", "@127.0.0.1/"]:
                    if local_host in v:
                        replacement = "@db:" if local_host.endswith(":") else "@db/"
                        v = v.replace(local_host, replacement, 1)
        return v

settings = Settings()