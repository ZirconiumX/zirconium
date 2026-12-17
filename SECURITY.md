# Security policy

## Supported versions

Security fixes are provided for the current release line and the previous one.

| Version  | Supported                                  |
| -------- | ------------------------------------------ |
| 0.9.x    | Yes (current line)                         |
| 0.8.x    | Yes (security fixes)                       |
| <= 0.7.x | No - please upgrade to a supported version |

Install the latest release with:

```bash
npm install @zirconiumx/zirconium baileys
```

## Reporting a vulnerability

Please report vulnerabilities privately through GitHub's **Report a vulnerability** button:

- https://github.com/ZirconiumX/zirconium/security/advisories/new (Security -> Advisories)

Do **not** open a public issue, pull request or discussion for a security problem, and do not include
exploit details in public channels before a fix is available.

A useful report includes:

- the Zirconium, Baileys and Node.js versions,
- a minimal reproduction (code, plugin or session configuration) and the affected helper or module,
- the impact you expect (credential theft, message forgery, denial of service, ...),
- logs or a stack trace with phone numbers, tokens and session data removed.

## What to expect

Maintainers are volunteers. We aim to:

1. acknowledge a report within 3 business days,
2. provide an initial assessment within 10 business days,
3. fix confirmed issues as quickly as severity and complexity allow, and coordinate disclosure with
   you through the private advisory.

We will credit you in the advisory unless you ask us not to.

## Scope

In scope:

- **Session handling** - the `SessionStore` adapters (local, SQLite, MongoDB, Redis, PostgreSQL,
  MySQL), the JSON codec, atomic writes, key namespacing and auth-state handling.
- **Media parsing** - MIME detection with `file-type`, FFmpeg invocation and temporary file handling
  for untrusted media.
- **Message parsing and serialization** - handling of malformed or hostile message content, quoted
  messages and interactive responses.
- **Plugin loading and execution** - path handling under `plugsdir`, hot reload, and bypasses of the
  guards (`group`, `private`, `owner`, `bot`, `limit`, `cooldown`).
- **Connection handling** - pairing, the reconnect state machine and session clearing.

Out of scope:

- Vulnerabilities in Baileys, WhatsApp itself or the database drivers. Report those upstream; we will
  bump the dependency once a fix exists.
- Bugs in third-party plugins or bot code built on Zirconium. Plugins run with the bot's full
  privileges by design.
- A session that you leaked or shared yourself, or a bot deployed with its session directory
  exposed.

## Plugin sandboxing

Zirconium does not sandbox plugins. A plugin is ordinary ESM imported into the bot process and has
the same filesystem, network and credential access as the bot itself. The plugin guards are
access-control conveniences, not a security boundary. Only load plugins you trust, and review code
before installing it.

## Sessions are private keys

A session directory or database entry holds your WhatsApp credentials and Signal keys. Anyone with a
copy can act as that linked device until it is revoked, exactly like a stolen private key or a
logged-in browser profile.

- Never commit, paste in an issue, or share a session. `session/` and `example/session/` are
  gitignored for this reason.
- If a session leaks: revoke the linked device in WhatsApp (or call `client.logout()`), delete the
  stored session and pair again.
