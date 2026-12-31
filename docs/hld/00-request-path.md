# 00: Request path

✅ built in HUB-00B: `apiRoute`, request IDs, the error shape and safe logs.
🟡 not built yet: the origin check, session and role checks (HUB-01), input validation and mappers (HUB-02).

```mermaid
flowchart TB
    req[/"Request"/] --> origin{"changes data and comes from another site?"}
    origin -->|"yes"| e403[\"403 BAD_ORIGIN"\]
    origin -->|"no"| session["Read session"]
    session --> need{"route needs login?"}
    need -->|"no"| valid
    need -->|"yes, signed out"| e401[\"401 LOGIN_REQUIRED"\]
    need -->|"yes, signed in"| admin{"admin only and role is USER?"}
    admin -->|"yes"| eAdmin[\"403 ADMIN_ONLY"\]
    admin -->|"no"| valid{"input valid?"}
    valid -->|"no"| e400[\"400 VALIDATION_ERROR"\]
    valid -->|"user, clean input"| svc["Service: rules"]
    svc -->|"ownerId, ids"| repo["Repository"]
    repo --> db[("Postgres")]
    svc -->|"mapper"| ok[\"Response"\]
```

## Rules 🟡

- The user comes from the session only. Nothing in the path, query or body can change who is asking.
- Services check access again. A route that forgets its check still cannot leak data, because repositories require `ownerId`.

## Rules ✅

- Every API route is built with `apiRoute` from `src/server/http/api-route.ts`. It makes the request ID and turns errors into responses.
- `ApiError` is for expected errors: it becomes its response and is not logged.
- Any other error is logged with the request ID, method, route pattern, error type, safe error code and places in the code. The browser gets a generic message and that ID.
- Logs never contain the error message, the real URL, the body, note text, emails, session values or keys. The same goes for every cause of the error.
- In `next dev` the full error is also printed. A production build cannot turn this on.
- `redirect()` and `notFound()` from Next.js pass through and are not logged. For a missing item in an API route, throw an `ApiError` instead: `notFound()` answers with an empty body.
- Next.js answers `TRACE`, unusual methods and broken paths itself, before our code runs. Those answers have no error shape or ID.
