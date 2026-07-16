from tests.conftest import signup, auth_headers


def test_successful_signup(client):
    res = signup(client)
    assert res.status_code == 201
    body = res.json()
    assert body["user"]["team_id"] is None
    assert "token" in body


def test_duplicate_email(client):
    signup(client, "taken@example.com")
    res = signup(client, "taken@example.com")
    assert res.status_code == 409
    assert res.json()["error"]["code"] == "EMAIL_TAKEN"


def test_invalid_email_format(client):
    res = client.post("/auth/signup", json={"email": "not-an-email", "password": "password123"})
    assert res.status_code == 422 or res.status_code == 400


def test_weak_password(client):
    res = client.post("/auth/signup", json={"email": "u@example.com", "password": "short"})
    assert res.status_code in (400, 422)


def test_successful_login(client):
    signup(client, "login@example.com", "password123")
    res = client.post("/auth/login", json={"email": "login@example.com", "password": "password123"})
    assert res.status_code == 200
    assert "token" in res.json()


def test_invalid_credentials_wrong_password(client):
    signup(client, "login2@example.com", "password123")
    res = client.post("/auth/login", json={"email": "login2@example.com", "password": "wrongpass"})
    assert res.status_code == 401
    assert res.json()["error"]["code"] == "INVALID_CREDENTIALS"


def test_invalid_credentials_unknown_email(client):
    res = client.post("/auth/login", json={"email": "nobody@example.com", "password": "password123"})
    assert res.status_code == 401
    assert res.json()["error"]["code"] == "INVALID_CREDENTIALS"


def test_logout_stateless(client):
    res = signup(client, "logout@example.com")
    token = res.json()["token"]
    res2 = client.post("/auth/logout", headers=auth_headers(token))
    assert res2.status_code == 200
    assert res2.json() == {}


def test_me(client):
    res = signup(client, "me@example.com")
    token = res.json()["token"]
    res2 = client.get("/auth/me", headers=auth_headers(token))
    assert res2.status_code == 200
    assert res2.json()["email"] == "me@example.com"


def test_missing_token(client):
    res = client.get("/auth/me")
    assert res.status_code == 401
    assert res.json()["error"]["code"] == "TOKEN_EXPIRED"


def test_invalid_token(client):
    res = client.get("/auth/me", headers=auth_headers("not-a-real-token"))
    assert res.status_code == 401
    assert res.json()["error"]["code"] == "TOKEN_EXPIRED"
