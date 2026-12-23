# Code style & structure

Goal: code that is easy to read for anyone, without clever tricks, while still being the right solution.

## Project structure

```
hamptermail/
├── apps/
│   ├── api/                    Fastify
│   │   └── src/
│   │       ├── modules/        one folder per domain
│   │       │   └── messages/
│   │       │       ├── messages.routes.ts      HTTP only: parse input, call service, return output
│   │       │       ├── messages.service.ts     business rules
│   │       │       ├── messages.repository.ts  database queries (Drizzle)
│   │       │       └── messages.test.ts
│   │       ├── plugins/        web app, error handling
│   │       ├── lib/            small generic helpers
│   │       └── server.ts
│   └── web/                    Vite + React
│       └── src/
│           ├── components/ui/  generic building blocks (Button, Dialog…) — no business logic
│           ├── features/       one folder per domain
│           │   └── messages/
│           │       ├── components/   MessageRow, MessageList, MessageView…
│           │       ├── hooks/        useMessages, useMoveMessages…
│           │       └── api.ts        calls to the API
│           ├── routes/         pages, only compose features
│           ├── lib/            api client, date helpers
│           └── styles/
└── packages/
    ├── db/                     Drizzle schema + migrations
    └── shared/                 Zod schemas + types used by api and web
```

**Rules**

- A feature imports from `components/ui`, `lib` and `shared`, never from another feature's internals.
- `components/ui` knows nothing about mailboxes, folders or messages.
- Validation lives once, in `packages/shared` (Zod). API and web use the same schema.
- Routes are thin. Services hold the rules. Repositories only talk to the database.

## Syntax rules

### No ternaries — use `if`/`else` and early returns

Enforced with ESLint `no-ternary`.

```ts
// ❌
const label = message.subject ? message.subject : "(no subject)";

// ✅
function getSubjectLabel(message: Message) {
  if (!message.subject) {
    return "(no subject)";
  }
  return message.subject;
}
```

### In JSX: early return, or a small component

```tsx
// ❌
{
  isLoading ? <Spinner /> : <MessageList messages={messages} />;
}

// ✅
function MessageSection({ isLoading, messages }: Props) {
  if (isLoading) {
    return <Spinner />;
  }
  return <MessageList messages={messages} />;
}
```

`{hasError && <ErrorMessage />}` is fine for showing one optional thing.

### Other rules

- **Guard clauses first**, the happy path last. Maximum two levels of nesting.
- **`async`/`await`**, no `.then()` chains.
- **No `any`.** TypeScript `strict` is on. Use `unknown` + Zod to parse outside data.
- **Named exports**, no `export default` (except where a tool demands it).
- **Full names**: `mailboxId`, not `mid`. Booleans start with `is`, `has` or `can`.
- **Small functions** that do one thing. Files over ~200 lines get split.
- **One component per file**, file name = component name (`MessageRow.tsx`).
- **No magic values**: statuses, limits and colours are named constants.

## Comments

Write comments the way mature open-source projects do (React, Fastify, Vite, the Linux kernel): few, short, and only where the code cannot speak for itself.

**Write a comment when**

- the _why_ is not obvious: a business rule, a trade-off, a non-obvious constraint
- there is a workaround: link the cause (`// Outlook sends an empty Message-ID here, see #87`)
- a public API (an exported function in `packages/*`, a plugin option) needs a short JSDoc

**Don't**

- restate the code: `// increment the counter`, `// return the result`
- narrate steps: `// Step 1: …`, `// Now we fetch the messages`
- add section banners (`// ===== Helpers =====`), emojis or decorative lines
- JSDoc every function, or repeat the TypeScript types in prose
- leave commented-out code: git remembers it
- write `// TODO` without an issue: use `// TODO(#123): …`

Lowercase is fine, full sentences are not required, keep it to one or two lines.

```ts
// ❌
// This function gets the unread messages
// It filters the messages by checking the seen flag
export function getUnreadMessages(messages: Message[]) {
  // Filter and return
  return messages.filter((message) => !message.isSeen);
}

// ✅
export function getUnreadMessages(messages: Message[]) {
  // drafts have no seen flag on some servers, but they are never unread
  return messages.filter((message) => !message.isDraft && !message.isSeen);
}
```

Commit messages and PR descriptions follow the same spirit: say what changed and why, plainly.

## Naming

| What                 | Style                | Example                       |
| -------------------- | -------------------- | ----------------------------- |
| React components     | PascalCase           | `MessageRow.tsx`              |
| Hooks                | camelCase with `use` | `useMessages.ts`              |
| Other files          | dot-separated        | `messages.service.ts`         |
| Functions, variables | camelCase            | `getDueLabel`                 |
| Constants            | UPPER_SNAKE          | `MAX_TITLE_LENGTH`            |
| Types                | PascalCase           | `Message`, `SendMessageInput` |
| Database tables      | snake_case singular  | `mailbox_access`              |

## Tests

- **Vitest** for unit and API tests; API tests run against an in-memory Postgres (PGlite).
- Test behaviour, not implementation details.
- Every bug fix gets a test that would have caught it.
