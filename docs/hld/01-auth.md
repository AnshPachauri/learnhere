# 01: Login and roles 🟡

```mermaid
flowchart TB
    start[/"Sign in"/] --> prove["Login provider confirms the email"]
    prove --> known{"email in users?"}
    known -->|"no"| refuse[\"Refused: signup is closed"\]
    known -->|"yes"| make["Create session"]
    make --> home[\"Back to the page they wanted"\]
    make -.-> role(["role is read from users, on the server"])
```

## Rules

- One login page for everyone. The role decides what they can do.
- Public signup is off: an unknown email never creates a row.
- The admin is added by a command run on Ansh's machine. No API can set a role.
- Hiding a button is only for a cleaner screen. The server decides.
- After login, only paths inside our own site are allowed as the return page.

## Repeats and failures

- Logging out twice is fine.
- Changing someone's role takes effect on their next request.
- Login provider down: a clear message, and no half-made session.

## Open questions ❓

1. Google or GitHub login? GitHub also helps later with project sync, but signing in must not ask for repo access.
2. Which login library? Compare the options and ask before adding one.
