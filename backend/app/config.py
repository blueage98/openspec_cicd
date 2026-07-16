import os

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./taskflow.db")
JWT_SECRET = os.getenv("JWT_SECRET", "dev-secret-change-in-production")
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_HOURS = 24
