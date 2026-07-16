from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user, require_team_member
from app.errors import not_found, not_owner, too_long
from app.models import Message, User
from app.schemas import MessageCreateRequest, MessageOut

router = APIRouter(tags=["messages"])


@router.post("/teams/{team_id}/messages", response_model=MessageOut, status_code=201)
def post_message(
    team_id: int,
    payload: MessageCreateRequest,
    current_user: User = Depends(require_team_member),
    db: Session = Depends(get_db),
):
    if len(payload.content) > 1000:
        raise too_long("메시지는 1000자 이내", 1000, len(payload.content))

    message = Message(team_id=team_id, user_id=current_user.id, content=payload.content)
    db.add(message)
    db.commit()
    db.refresh(message)
    return MessageOut(
        id=message.id,
        user_id=message.user_id,
        user_email=current_user.email,
        content=message.content,
        created_at=message.created_at,
    )


@router.get("/teams/{team_id}/messages", response_model=list[MessageOut])
def list_messages(
    team_id: int,
    since: Optional[datetime] = Query(default=None),
    current_user: User = Depends(require_team_member),
    db: Session = Depends(get_db),
):
    query = db.query(Message).filter(Message.team_id == team_id)
    if since is not None:
        query = query.filter(Message.created_at > since)
        rows = query.order_by(Message.created_at.asc()).all()
    else:
        rows = query.order_by(Message.created_at.desc()).limit(50).all()
        rows = list(reversed(rows))

    return [
        MessageOut(
            id=m.id,
            user_id=m.user_id,
            user_email=m.user.email,
            content=m.content,
            created_at=m.created_at,
        )
        for m in rows
    ]


@router.delete("/messages/{message_id}")
def delete_message(
    message_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    message = db.query(Message).filter(Message.id == message_id).first()
    if not message:
        raise not_found()
    if message.user_id != current_user.id:
        raise not_owner()

    db.delete(message)
    db.commit()
    return {}
