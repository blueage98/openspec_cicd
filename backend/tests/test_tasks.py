from tests.conftest import signup, auth_headers


def _team_with_owner(client, email):
    token = signup(client, email).json()["token"]
    team = client.post("/teams", json={"name": "T"}, headers=auth_headers(token)).json()
    return token, team


def test_create_task(client):
    token, team = _team_with_owner(client, "creator@example.com")
    res = client.post(
        f"/teams/{team['id']}/tasks", json={"title": "Do a thing"}, headers=auth_headers(token)
    )
    assert res.status_code == 201
    assert res.json()["status"] == "TODO"


def test_list_tasks_filters(client):
    token, team = _team_with_owner(client, "creator2@example.com")
    client.post(f"/teams/{team['id']}/tasks", json={"title": "A", "assignee_id": None}, headers=auth_headers(token))
    client.post(
        f"/teams/{team['id']}/tasks",
        json={"title": "B", "assignee_id": None},
        headers=auth_headers(token),
    )

    res = client.get(f"/teams/{team['id']}/tasks?filter=unassigned", headers=auth_headers(token))
    assert res.status_code == 200
    assert len(res.json()) == 2


def test_assignee_must_be_team_member(client):
    token, team = _team_with_owner(client, "creator3@example.com")
    outsider_token = signup(client, "outsider3@example.com").json()["token"]
    outsider_id = client.get("/auth/me", headers=auth_headers(outsider_token)).json()["id"]

    res = client.post(
        f"/teams/{team['id']}/tasks",
        json={"title": "X", "assignee_id": outsider_id},
        headers=auth_headers(token),
    )
    assert res.status_code == 400
    assert res.json()["error"]["code"] == "VALIDATION_ERROR"


def test_status_transition(client):
    token, team = _team_with_owner(client, "creator4@example.com")
    task = client.post(
        f"/teams/{team['id']}/tasks", json={"title": "Move me"}, headers=auth_headers(token)
    ).json()

    res = client.patch(f"/tasks/{task['id']}/status", json={"status": "DOING"}, headers=auth_headers(token))
    assert res.status_code == 200
    assert res.json()["status"] == "DOING"


def test_title_edit(client):
    token, team = _team_with_owner(client, "creator5@example.com")
    task = client.post(
        f"/teams/{team['id']}/tasks", json={"title": "Old"}, headers=auth_headers(token)
    ).json()

    res = client.put(f"/tasks/{task['id']}", json={"title": "New"}, headers=auth_headers(token))
    assert res.status_code == 200
    assert res.json()["title"] == "New"


def test_creator_can_delete_own_task(client):
    token, team = _team_with_owner(client, "creator6@example.com")
    task = client.post(
        f"/teams/{team['id']}/tasks", json={"title": "Delete me"}, headers=auth_headers(token)
    ).json()

    res = client.delete(f"/tasks/{task['id']}", headers=auth_headers(token))
    assert res.status_code == 200


def test_owner_can_delete_others_task(client):
    owner_token, team = _team_with_owner(client, "owner7@example.com")
    member_token = signup(client, "member7@example.com").json()["token"]
    client.post("/teams/join", json={"invite_code": team["invite_code"]}, headers=auth_headers(member_token))

    task = client.post(
        f"/teams/{team['id']}/tasks", json={"title": "Member task"}, headers=auth_headers(member_token)
    ).json()

    res = client.delete(f"/tasks/{task['id']}", headers=auth_headers(owner_token))
    assert res.status_code == 200


def test_non_creator_non_owner_cannot_delete(client):
    owner_token, team = _team_with_owner(client, "owner8@example.com")
    creator_token = signup(client, "creator8@example.com").json()["token"]
    client.post("/teams/join", json={"invite_code": team["invite_code"]}, headers=auth_headers(creator_token))
    other_token = signup(client, "other8@example.com").json()["token"]
    client.post("/teams/join", json={"invite_code": team["invite_code"]}, headers=auth_headers(other_token))

    task = client.post(
        f"/teams/{team['id']}/tasks", json={"title": "Task"}, headers=auth_headers(creator_token)
    ).json()

    res = client.delete(f"/tasks/{task['id']}", headers=auth_headers(other_token))
    assert res.status_code == 403
    assert res.json()["error"]["code"] == "FORBIDDEN"
