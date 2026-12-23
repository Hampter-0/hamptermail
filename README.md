<p align="center">
  <img src="brand/logo.svg" width="96" alt="Hamptermail logo">
</p>

<h1 align="center">Hamptermail</h1>

<p align="center">Shared mailboxes for your own mail server. Self-hosted.</p>

---

Hamptermail is a webmail for [docker-mailserver](https://docker-mailserver.github.io/docker-mailserver/latest/). Instead of one login per mail account, people sign in as themselves and get access to the mailboxes they need, such as `billing@example.com` and `support@example.com`.

> **Status:** early development. Nothing to install yet.

## Development

Requirements: Node.js 24, pnpm (`corepack enable`), Docker.

```sh
pnpm install
cp .env.example .env
docker compose up -d                 # Postgres, and Mailpit to catch emails
pnpm --filter @hamptermail/api dev   # http://localhost:3100
pnpm --filter @hamptermail/web dev   # http://localhost:5180, proxies /api to the API
```

On the first start the API prints a setup code. Open http://localhost:5180 and enter it to create the admin account. Emails sent in development end up in Mailpit at http://localhost:8026.

The API runs pending database migrations when it starts. After changing a table in `packages/db/src/schema`, generate a migration and commit it:

```sh
pnpm db:generate --name add-mailboxes
```

Checks:

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

## Running with Docker

Hamptermail ships as one image: the API also serves the web app. Published images come with the first release; until then, build it from source:

```sh
echo "POSTGRES_PASSWORD=$(openssl rand -hex 16)" > .env
echo "AUTH_SECRET=$(openssl rand -base64 32)" >> .env
docker compose -f docker-compose.prod.yml up -d --build   # http://localhost:3000
```

Then find the setup code with `docker compose -f docker-compose.prod.yml logs hamptermail` and create the admin account in your browser.

Settings that go in `.env`:

| Setting                                                             | What it does                                                                                     |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `APP_URL`                                                           | The address people open, such as `https://mail.example.com`. Sign-in only works on this address. |
| `HAMPTERMAIL_PORT`                                                  | The port on your server, 3000 by default.                                                        |
| `TRUST_PROXY`                                                       | Set to `true` behind a reverse proxy, so sign-in limits apply per visitor.                       |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | Used for system emails, such as password resets.                                                 |

Use an email address outside this mail server for the admin account, so a reset link still reaches you when you can't sign in.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the git workflow and [docs/CODE_STYLE.md](docs/CODE_STYLE.md) for code structure and style.

## License

[MIT](LICENSE)
