from tests.conftest import signup, auth_headers


def _team_with_owner(client, email):
    token = signup(client, email).json()["token"]
    team = client.post("/teams", json={"name": "T"}, headers=auth_headers(token)).json()
    return token, team


def test_post_message(client):
    token, team = _team_with_owner(client, "chat1@example.com")
    res = client.post(
        f"/teams/{team['id']}/messages", json={"content": "hello"}, headers=auth_headers(token)
    )
    assert res.status_code == 201


def test_message_too_long(client):
    token, team = _team_with_owner(client, "chat2@example.com")
    long_content = "a" * 1001
    res = client.post(
        f"/teams/{team['id']}/messages",
        json={"content": long_content},
        headers=auth_headers(token),
    )
    assert res.status_code in (400, 422)


def test_list_messages_initial_fetch(client):
    token, team = _team_with_owner(client, "chat3@example.com")
    client.post(f"/teams/{team['id']}/messages", json={"content": "hi"}, headers=auth_headers(token))

    res = client.get(f"/teams/{team['id']}/messages", headers=auth_headers(token))
    assert res.status_code == 200
    assert len(res.json()) == 1


def test_list_messages_since_cursor(client):
    token, team = _team_with_owner(client, "chat4@example.com")
    client.post(f"/teams/{team['id']}/messages", json={"content": "first"}, headers=auth_headers(token))

    first_batch = client.get(f"/teams/{team['id']}/messages", headers=auth_headers(token)).json()
    since = first_batch[-1]["created_at"]

    res = client.get(f"/teams/{team['id']}/messages?since={since}", headers=auth_headers(token))
    assert res.status_code == 200
    assert res.json() == []


def test_author_can_delete_own_message(client):
    token, team = _team_with_owner(client, "chat5@example.com")
    msg = client.post(
        f"/teams/{team['id']}/messages", json={"content": "delete me"}, headers=auth_headers(token)
    ).json()

    res = client.delete(f"/messages/{msg['id']}", headers=auth_headers(token))
    assert res.status_code == 200


def test_owner_cannot_delete_others_message(client):
    owner_token, team = _team_with_owner(client, "owner9@example.com")
    member_token = signup(client, "member10@example.com").json()["token"]
    client.post("/teams/join", json={"invite_code": team["invite_code"]}, headers=auth_headers(member_token))

    msg = client.post(
        f"/teams/{team['id']}/messages", json={"content": "member msg"}, headers=auth_headers(member_token)
    ).json()

    res = client.delete(f"/messages/{msg['id']}", headers=auth_headers(owner_token))
    assert res.status_code == 403
    assert res.json()["error"]["code"] == "NOT_OWNER"
