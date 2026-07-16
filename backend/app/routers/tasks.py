from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user, require_team_member
from app.errors import forbidden, not_found, validation_error
from app.models import Task, TaskStatus, Team, User
from app.schemas import (
    TaskCreateRequest,
    TaskOut,
    TaskStatusUpdateRequest,
    TaskUpdateRequest,
)

router = APIRouter(tags=["tasks"])


def _validate_assignee(db: Session, team_id: int, assignee_id: Optional[int]):
    if assignee_id is None:
        return
    assignee = db.query(User).filter(User.id == assignee_id).first()
    if not assignee or assignee.team_id != team_id:
        raise validation_error("팀 멤버만 담당자로 지정할 수 있습니다")


@router.post("/teams/{team_id}/tasks", response_model=TaskOut, status_code=201)
def create_task(
    team_id: int,
    payload: TaskCreateRequest,
    current_user: User = Depends(require_team_member),
    db: Session = Depends(get_db),
):
    _validate_assignee(db, team_id, payload.assignee_id)

    task = Task(
        team_id=team_id,
        title=payload.title,
        status=TaskStatus.TODO,
        creator_id=current_user.id,
        assignee_id=payload.assignee_id,
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return TaskOut.model_validate(task)


@router.get("/teams/{team_id}/tasks", response_model=list[TaskOut])
def list_tasks(
    team_id: int,
    filter: Optional[str] = Query(default=None, pattern="^(me|unassigned)$"),
    current_user: User = Depends(require_team_member),
    db: Session = Depends(get_db),
):
    query = db.query(Task).filter(Task.team_id == team_id)
    if filter == "me":
        query = query.filter(Task.assignee_id == current_user.id)
    elif filter == "unassigned":
        query = query.filter(Task.assignee_id.is_(None))
    return query.order_by(Task.created_at.desc()).all()


def _get_task_or_404(db: Session, task_id: int) -> Task:
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise not_found()
    return task


@router.get("/tasks/{task_id}", response_model=TaskOut)
def get_task(
    task_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    task = _get_task_or_404(db, task_id)
    if current_user.team_id != task.team_id:
        raise forbidden("이 팀의 멤버가 아닙니다")
    return TaskOut.model_validate(task)


@router.put("/tasks/{task_id}", response_model=TaskOut)
def update_task(
    task_id: int,
    payload: TaskUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    task = _get_task_or_404(db, task_id)
    if current_user.team_id != task.team_id:
        raise forbidden("이 팀의 멤버가 아닙니다")

    if payload.title is not None:
        task.title = payload.title
    if "assignee_id" in payload.model_fields_set:
        _validate_assignee(db, task.team_id, payload.assignee_id)
        task.assignee_id = payload.assignee_id

    db.commit()
    db.refresh(task)
    return TaskOut.model_validate(task)


@router.patch("/tasks/{task_id}/status", response_model=TaskOut)
def update_task_status(
    task_id: int,
    payload: TaskStatusUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    task = _get_task_or_404(db, task_id)
    if current_user.team_id != task.team_id:
        raise forbidden("이 팀의 멤버가 아닙니다")

    task.status = payload.status
    db.commit()
    db.refresh(task)
    return TaskOut.model_validate(task)


@router.delete("/tasks/{task_id}")
def delete_task(
    task_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    task = _get_task_or_404(db, task_id)
    if current_user.team_id != task.team_id:
        raise forbidden("이 팀의 멤버가 아닙니다")

    team_row = db.query(Team).filter(Team.id == task.team_id).first()
    is_owner = team_row is not None and team_row.owner_id == current_user.id
    is_creator = task.creator_id == current_user.id
    if not (is_owner or is_creator):
        raise forbidden("권한이 없습니다")

    db.delete(task)
    db.commit()
    return {}
