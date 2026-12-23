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
docker compose up -d                 # Postgres
pnpm --filter @hamptermail/api dev   # http://localhost:3100
pnpm --filter @hamptermail/web dev   # http://localhost:5180, proxies /api to the API
```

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
docker compose -f docker-compose.prod.yml up -d --build   # http://localhost:3000
```

Set `HAMPTERMAIL_PORT` in `.env` to use another port.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the git workflow and [docs/CODE_STYLE.md](docs/CODE_STYLE.md) for code structure and style.

## License

[MIT](LICENSE)
