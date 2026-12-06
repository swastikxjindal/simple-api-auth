# Simple API Auth

A small JavaScript API built with Node.js and SQLite. Requires Node.js 24 or newer. All dependencies are built into Node.

## Run locally

From the project directory, run `npm start`. The default URL is `http://127.0.0.1:3000`. Run `npm test` for the HTTP integration tests.

The server creates `data/auth.sqlite` on first start. Use the environment variables `HOST`, `PORT`, and `DB_PATH` to change the bind address, port, or database path.

## Requests

| Method and path | Input | Success |
| --- | --- | --- |
| POST /api/auth/signup | JSON email and password | 201 with user ID and normalized email |
| POST /api/auth/login | JSON email and password | 200 with accessToken, tokenType, and expiresIn (seconds) |
| GET /api/auth/me | Authorization header with Bearer followed by the access token | 200 with the current user |

Send POST requests with `Content-Type: application/json` and a body like this.

```json
{"email":"demo@example.com","password":"local-example-password"}
```

Signup requires a password of at least 12 characters and accepts up to 1024 UTF-8 bytes. Accounts use salted scrypt password hashes. Login issues a random, one-hour bearer token. SQLite stores a digest of the token.

## Postman

Import the JSON file in `postman/` and run **Signup**, **Login**, then **Current user**. Signup generates a fresh email and password, and Login saves the access token for the last request. Change the collection variable `baseUrl` if you use a different host or port.

## Project layout

| Path | Responsibility |
| --- | --- |
| src/server.js | Load settings, start the server, and close the database on shutdown |
| src/app.js, src/http.js | HTTP server, JSON handling, and error responses |
| src/routes/auth.js | Match authentication endpoints |
| src/services/auth.js | Credential validation, password hashing, and sessions |
| src/storage/database.js | SQLite schema and parameterized queries |
| test/auth.test.js | Endpoint integration tests |
| postman/ | Importable collection |
