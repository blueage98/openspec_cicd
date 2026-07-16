import re
import secrets
import string

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user, require_team_member
from app.errors import conflict, not_found, validation_error, forbidden
from app.models import Team, User
from app.schemas import MemberOut, TeamCreateRequest, TeamJoinRequest, TeamOut

router = APIRouter(prefix="/teams", tags=["teams"])

INVITE_CODE_RE = re.compile(r"^[A-Z]{4}-[0-9]{4}$")


def _generate_invite_code(db: Session) -> str:
    while True:
        letters = "".join(secrets.choice(string.ascii_uppercase) for _ in range(4))
        digits = "".join(secrets.choice(string.digits) for _ in range(4))
        code = f"{letters}-{digits}"
        if not db.query(Team).filter(Team.invite_code == code).first():
            return code


@router.post("", response_model=TeamOut, status_code=status.HTTP_201_CREATED)
def create_team(
    payload: TeamCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    team = Team(
        name=payload.name,
        invite_code=_generate_invite_code(db),
        owner_id=current_user.id,
    )
    db.add(team)
    db.flush()

    current_user.team_id = team.id
    db.commit()
    db.refresh(team)
    return TeamOut.model_validate(team)


@router.post("/join")
def join_team(
    payload: TeamJoinRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.team_id is not None:
        raise conflict("VALIDATION_ERROR", "이미 다른 팀에 소속되어 있습니다")

    if not INVITE_CODE_RE.match(payload.invite_code):
        raise validation_error("형식이 올바르지 않습니다")

    team = db.query(Team).filter(Team.invite_code == payload.invite_code).first()
    if not team:
        raise not_found("해당 초대코드를 찾을 수 없습니다")

    current_user.team_id = team.id
    db.commit()

    member_count = db.query(User).filter(User.team_id == team.id).count()
    return {
        "team": {"id": team.id, "name": team.name, "member_count": member_count},
        "redirect": f"/teams/{team.id}",
    }


@router.get("/{team_id}", response_model=TeamOut)
def get_team(
    team_id: int,
    current_user: User = Depends(require_team_member),
    db: Session = Depends(get_db),
):
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise not_found()
    return TeamOut.model_validate(team)


@router.get("/{team_id}/members", response_model=list[MemberOut])
def list_members(
    team_id: int,
    current_user: User = Depends(require_team_member),
    db: Session = Depends(get_db),
):
    team = db.query(Team).filter(Team.id == team_id).first()
    members = db.query(User).filter(User.team_id == team_id).all()
    return [
        MemberOut(
            id=m.id,
            email=m.email,
            role="owner" if team and m.id == team.owner_id else "member",
            created_at=m.created_at,
        )
        for m in members
    ]


@router.delete("/{team_id}/leave")
def leave_team(
    team_id: int,
    current_user: User = Depends(require_team_member),
    db: Session = Depends(get_db),
):
    team = db.query(Team).filter(Team.id == team_id).first()
    if team and team.owner_id == current_user.id:
        raise forbidden("owner는 팀을 떠날 수 없습니다. 소유권 이전/삭제는 범위 외입니다.")

    current_user.team_id = None
    db.commit()
    return {}
