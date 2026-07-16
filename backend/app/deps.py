from fastapi import Depends, Header
from sqlalchemy.orm import Session

from app.database import get_db
from app.errors import token_expired, forbidden
from app.models import User
from app.security import decode_access_token


def get_current_user(
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> User:
    if not authorization or not authorization.startswith("Bearer "):
        raise token_expired()
    token = authorization.removeprefix("Bearer ").strip()
    user_id = decode_access_token(token)
    if user_id is None:
        raise token_expired()
    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise token_expired()
    return user


def require_team_member(team_id: int, current_user: User = Depends(get_current_user)) -> User:
    """Path parameter `team_id` must match the route's `{team_id}` segment name."""
    if current_user.team_id != team_id:
        raise forbidden("이 팀의 멤버가 아닙니다")
    return current_user
