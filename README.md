<p align="center">
  <img src="brand/logo.svg" width="96" alt="Hamptermail logo">
</p>

<h1 align="center">Hamptermail</h1>

<p align="center">Shared mailboxes for your own mail server. Self-hosted.</p>

---

Hamptermail is a webmail for [docker-mailserver](https://docker-mailserver.github.io/docker-mailserver/latest/). Instead of one login per mail account, people sign in as themselves and get access to the mailboxes they need, such as `billing@example.com` and `support@example.com`.

> **Status:** early. Reading, sending, signatures, templates, contacts, calendar invitations, filters, out-of-office replies and shared mailboxes work. Things can still change between versions.

## Installing

You need Docker, a running docker-mailserver, and a reverse proxy with https for anything other than trying it out.

```sh
mkdir hamptermail && cd hamptermail
curl -fsSLo docker-compose.yml https://raw.githubusercontent.com/Hampter-0/hamptermail/main/docker-compose.prod.yml
echo "POSTGRES_PASSWORD=$(openssl rand -hex 16)" > .env
echo "AUTH_SECRET=$(openssl rand -base64 32)" >> .env
docker compose up -d   # http://localhost:3000
```

1. Find the setup code with `docker compose logs hamptermail`, open Hamptermail in your browser and create the admin account. Use an email address outside this mail server, so a reset link still reaches you when you can't sign in.
2. Add your domain under **Settings › Domains**, with the address of your docker-mailserver. It connects over IMAP (port 993) and SMTP (port 587).
3. Link mailboxes under **Settings › Mailboxes** with their mail password, and choose who can use them. Passwords are stored encrypted.

Hamptermail talks to the mail server like any other mail app, so it can run next to another webmail such as Roundcube.

### Creating mailboxes

Out of the box, Hamptermail only links mailboxes that exist already. Give it the settings folder of docker-mailserver, and admins can also create and delete mailboxes and change their passwords. Put this in `docker-compose.override.yml`, with your own path before the colon:

```yaml
services:
  hamptermail:
    environment:
      MAILSERVER_CONFIG_DIR: /mailserver-config
    volumes:
      - /opt/mailserver/docker-data/dms/config:/mailserver-config
```

Hamptermail runs as user 1000 and only has to change one file in there:

```sh
sudo chown 1000 /opt/mailserver/docker-data/dms/config/postfix-accounts.cf
docker compose up -d
```

docker-mailserver notices changes by itself within a few seconds. Deleting a mailbox leaves its mail in the files of the mail server. This works for one mail server, and not when your accounts come from LDAP.

### Filters and out of office

These run on the mail server itself, so they work when nobody has Hamptermail open. In docker-mailserver, set `ENABLE_MANAGESIEVE=1` and make port 4190 reachable for Hamptermail. Without it, everything else still works.

Filters a mailbox already has, from Roundcube for example, keep running after the ones you make here. Change them in one app from then on: a mail server runs one set of filters per mailbox, so the last app that saves wins.

### Coming from Roundcube

Your mail, folders and mail accounts live on the mail server, not in Roundcube. They stay when Roundcube goes. What Roundcube keeps to itself are contacts, signatures and personal settings, so run both next to each other first.

1. Install Hamptermail and link every mailbox under **Settings › Mailboxes**.
2. In Roundcube, open **Contacts** and export each address book. In Hamptermail, import the files under **Contacts**. Only names and email addresses come along, so keep the files if you need phone numbers or groups.
3. Copy your signatures to **Settings › Signatures**.
4. Look at **Settings › Filters**. Filters from Roundcube keep running on the mail server.
5. Read and send a few messages from every mailbox. After that you can stop Roundcube. Keep a backup of its database for a while, and leave docker-mailserver and its volumes alone.

### Android app

The app opens your own Hamptermail, and adds what a browser on a phone can't do: notifications for new mail and downloads in your Downloads folder.

1. Download `hamptermail.apk` from the [latest release](https://github.com/Hampter-0/hamptermail/releases/latest) on your phone, and open it. It needs Android 10 or newer.
2. Enter the address of your server. It has to use https.
3. Sign in, and turn on notifications under **Settings › Notifications**.

Out of the box, notifications come straight from your own server. For that the app stays connected, also after you close it, and Android shows a quiet notification that says so. Allow it to keep running in the background when your phone asks. You can turn this off under **Settings › Notifications**, and then your phone looks about every 15 minutes. Passkeys don't work in the app, so sign in with your password there.

### Push messages for Android

Without this, the app keeps a connection to your server and Android shows a notification for that all the time. With push messages of Google that isn't needed, like in most other apps. It's free, and you use your own Firebase project.

Your server only sends Google a sign with the number of a mailbox. The app then gets the mail from your server itself, so Google never sees who wrote or what about.

1. Make a project on [console.firebase.google.com](https://console.firebase.google.com). You don't need Google Analytics.
2. Add an Android app with the package name `nl.hampternom.hamptermail`, and download `google-services.json`. Skip the other steps.
3. Open **Project settings › Service accounts**, choose **Generate new private key**, and name that file `service-account.json`. Keep it secret: with it, anyone can send messages in the name of your project.
4. Put both files in a folder on your server that only Hamptermail can read:

```sh
sudo mkdir -p /opt/hamptermail/firebase   # copy both files in here
sudo chown -R 1000 /opt/hamptermail/firebase
sudo chmod -R go= /opt/hamptermail/firebase
```

5. Add the folder in `docker-compose.override.yml` and run `docker compose up -d`:

```yaml
services:
  hamptermail:
    environment:
      FIREBASE_DIR: /firebase
    volumes:
      - /opt/hamptermail/firebase:/firebase:ro
```

The log says `Push messages are on` when it works, or what is wrong with the files. The app notices by itself the next time you open it. It needs version 0.13 or newer.

### Settings

These go in `.env`. Run `docker compose up -d` again after a change.

| Setting                                                             | What it does                                                                                     |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `APP_URL`                                                           | The address people open, such as `https://mail.example.com`. Sign-in only works on this address. |
| `HAMPTERMAIL_PORT`                                                  | The port on your server, 3000 by default.                                                        |
| `HAMPTERMAIL_VERSION`                                               | The version to run, such as `0.1`. The latest by default.                                        |
| `UPDATE_CHECK`                                                      | Set to `false` to stop looking on GitHub for new versions.                                       |
| `TRUST_PROXY`                                                       | Set to `true` behind a reverse proxy, so sign-in limits apply per visitor.                       |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | Used for system emails, such as password resets and sign-in codes.                               |

### Locked out

Forgot your password, or lost the phone with your codes? Get back in from the server, in the folder with your `docker-compose.yml`:

```sh
docker compose exec hamptermail hamptermail                              # shows every command
docker compose exec hamptermail hamptermail users                        # who there is
docker compose exec hamptermail hamptermail reset-password you@example.com
docker compose exec hamptermail hamptermail disable-2fa you@example.com
docker compose exec hamptermail hamptermail reset you@example.com        # all of it at once
docker compose exec hamptermail hamptermail make-admin you@example.com
```

`reset` turns off two-step verification, removes passkeys, signs out every browser and gives you a link to choose a new password. Mailboxes, mail and settings stay as they are.

### Updating and backups

```sh
docker compose exec -T postgres pg_dump -U hamptermail hamptermail > backup.sql
docker compose pull && docker compose up -d
```

Admins get an email when there is a new version, if you set up system emails. **Settings › Updates** shows it too, with a button that copies these commands. If you chose a version with `HAMPTERMAIL_VERSION`, change that first.

The database updates itself when the new version starts. Keep a copy of `.env` with your backup: without `AUTH_SECRET` the mailbox passwords can't be read anymore. Your mail itself stays on the mail server.

## Development

Requirements: Node.js 24, pnpm (`corepack enable`), Docker.

```sh
pnpm install
cp .env.example .env
docker compose up -d   # Postgres, and Mailpit to catch emails
pnpm dev               # web on http://localhost:5180, API on http://localhost:3100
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

The Android app is in `apps/mobile`, made with Capacitor. You need Android Studio, which also has the emulator:

```sh
pnpm --filter @hamptermail/mobile run sync   # after a change in apps/mobile/www
pnpm --filter @hamptermail/mobile run open   # opens Android Studio
adb reverse tcp:5180 tcp:5180                # then use http://localhost:5180 as the server
```

Releases are signed with a key in the repository secrets `ANDROID_KEYSTORE` (base64) and `ANDROID_KEYSTORE_PASSWORD`, with `hamptermail` as its alias. Without them a release has no app.

To build the image yourself:

```sh
docker build -t ghcr.io/hampter-0/hamptermail:latest .
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the git workflow and [docs/CODE_STYLE.md](docs/CODE_STYLE.md) for code structure and style.

## License

[MIT](LICENSE)
