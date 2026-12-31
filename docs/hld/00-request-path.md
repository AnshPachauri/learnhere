# 00: Request path 🟡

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

## Rules

- The user comes from the session only. Nothing in the path, query or body can change who is asking.
- Services check access again. A route that forgets its check still cannot leak data, because repositories require `ownerId`.
- Unexpected errors are logged with a request ID. The browser gets a generic message and that ID.
- Logs never contain note text, emails, session values or keys.
