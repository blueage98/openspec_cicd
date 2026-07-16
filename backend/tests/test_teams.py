from tests.conftest import signup, auth_headers


def _signup_and_token(client, email):
    res = signup(client, email)
    return res.json()["token"]


def test_create_team(client):
    token = _signup_and_token(client, "leader@example.com")
    res = client.post("/teams", json={"name": "Frontiers"}, headers=auth_headers(token))
    assert res.status_code == 201
    body = res.json()
    assert body["name"] == "Frontiers"
    assert len(body["invite_code"]) == 9  # AAAA-9999


def test_join_team_success(client):
    leader_token = _signup_and_token(client, "leader2@example.com")
    team = client.post("/teams", json={"name": "T2"}, headers=auth_headers(leader_token)).json()

    member_token = _signup_and_token(client, "member2@example.com")
    res = client.post(
        "/teams/join", json={"invite_code": team["invite_code"]}, headers=auth_headers(member_token)
    )
    assert res.status_code == 200
    assert res.json()["team"]["id"] == team["id"]


def test_join_malformed_code(client):
    token = _signup_and_token(client, "u3@example.com")
    res = client.post("/teams/join", json={"invite_code": "abcd1234"}, headers=auth_headers(token))
    assert res.status_code == 400
    assert res.json()["error"]["code"] == "VALIDATION_ERROR"


def test_join_nonexistent_code(client):
    token = _signup_and_token(client, "u4@example.com")
    res = client.post("/teams/join", json={"invite_code": "XXXX-9999"}, headers=auth_headers(token))
    assert res.status_code == 404
    assert res.json()["error"]["code"] == "NOT_FOUND"


def test_join_already_in_team(client):
    leader_token = _signup_and_token(client, "leader5@example.com")
    team = client.post("/teams", json={"name": "T5"}, headers=auth_headers(leader_token)).json()

    res = client.post(
        "/teams/join", json={"invite_code": team["invite_code"]}, headers=auth_headers(leader_token)
    )
    assert res.status_code == 409


def test_non_member_access_forbidden(client):
    leader_token = _signup_and_token(client, "leader6@example.com")
    team = client.post("/teams", json={"name": "T6"}, headers=auth_headers(leader_token)).json()

    outsider_token = _signup_and_token(client, "outsider@example.com")
    res = client.get(f"/teams/{team['id']}", headers=auth_headers(outsider_token))
    assert res.status_code == 403
    assert res.json()["error"]["code"] == "FORBIDDEN"


def test_member_listing_roles(client):
    leader_token = _signup_and_token(client, "leader7@example.com")
    team = client.post("/teams", json={"name": "T7"}, headers=auth_headers(leader_token)).json()

    res = client.get(f"/teams/{team['id']}/members", headers=auth_headers(leader_token))
    assert res.status_code == 200
    roles = {m["email"]: m["role"] for m in res.json()}
    assert roles["leader7@example.com"] == "owner"


def test_owner_cannot_leave(client):
    leader_token = _signup_and_token(client, "leader8@example.com")
    team = client.post("/teams", json={"name": "T8"}, headers=auth_headers(leader_token)).json()

    res = client.delete(f"/teams/{team['id']}/leave", headers=auth_headers(leader_token))
    assert res.status_code == 403


def test_member_can_leave(client):
    leader_token = _signup_and_token(client, "leader9@example.com")
    team = client.post("/teams", json={"name": "T9"}, headers=auth_headers(leader_token)).json()

    member_token = _signup_and_token(client, "member9@example.com")
    client.post("/teams/join", json={"invite_code": team["invite_code"]}, headers=auth_headers(member_token))

    res = client.delete(f"/teams/{team['id']}/leave", headers=auth_headers(member_token))
    assert res.status_code == 200


def test_sixth_member_join_not_blocked(client):
    leader_token = _signup_and_token(client, "leaderA@example.com")
    team = client.post("/teams", json={"name": "TA"}, headers=auth_headers(leader_token)).json()

    for i in range(5):
        tok = _signup_and_token(client, f"memberA{i}@example.com")
        res = client.post(
            "/teams/join", json={"invite_code": team["invite_code"]}, headers=auth_headers(tok)
        )
        assert res.status_code == 200
