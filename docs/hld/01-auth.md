# 01: Login and roles ✅

Google confirms who someone is. Our `users` table decides whether they may come in, and what they may do.

## Login

```mermaid
flowchart TB
    start[/"GET /api/auth/login"/] --> keep["Make state, nonce and PKCE verifier; keep them in the login cookie"]
    keep --> google["Google asks the person to sign in"]
    google --> back[/"GET /api/auth/callback"/]
    back --> state{"login cookie present and state matches?"}
    state -->|"no"| expired[\"/login?error=expired"\]
    state -->|"yes"| exchange{"code exchange, ID token and nonce are valid?"}
    exchange -->|"no, or Google is down"| failed[\"/login?error=failed"\]
    exchange -->|"yes"| verified{"email verified by Google?"}
    verified -->|"no"| refused[\"/login?error=refused"\]
    verified -->|"yes"| byId{"googleId in users?"}
    byId -->|"yes"| make["Create a session with a new token"]
    byId -->|"no"| byEmail{"email in users, without a googleId?"}
    byEmail -->|"no"| refused
    byEmail -->|"yes"| authority{"Google is the authority for this email?"}
    authority -->|"no"| refused
    authority -->|"yes"| save["Save the googleId"]
    save --> make
    make --> home[\"Back to the page they wanted"\]
```

## Every signed-in request

```mermaid
flowchart TB
    req[/"Request with the session cookie"/] --> hash["Hash the token"]
    hash --> found{"session exists and has not expired?"}
    found -->|"no"| out[\"Signed out: 401 LOGIN_REQUIRED, or the login page"\]
    found -->|"yes"| user["Read the user and role from users"]
```

## Rules

- Login uses Google through `openid-client`, with PKCE, state and nonce. We ask Google only for `openid`, `email` and `profile`.
- One login page for everyone. The role decides what they can do.
- Public signup is off: an unknown email never creates a row.
- An email that Google has not verified is always refused.
- Once a user has a `googleId`, only that Google account gets in. Another account with the same email is refused.
- Every refusal looks the same to the visitor, so the page does not reveal which emails exist. The log has the reason, never the email.
- The admin is added by a command that Ansh runs. No API can set a role.
- Hiding a button is only for a cleaner screen. The server decides.
- After login, only paths inside our own site are allowed as the return page.

## The first login ✅

After the first login we trust the `googleId`. The first login itself trusts the email, so it needs more than `email_verified`. Someone can make a Google account with an address from another provider. Google checked that address once, but [says it may have changed hands since](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token).

A new `googleId` is saved only when Google is the authority for the email:

| Email in the ID token | `email_verified` | `hd` | First login |
|---|---|---|---|
| ends in `@gmail.com` | true | any | allowed |
| any other address | true | present: a Google Workspace account | allowed |
| any other address | true | missing | refused |
| any | false or missing | any | refused |

- `hd` is read only from the checked ID token. The `hd` parameter in the login address only changes Google's account list, and a visitor can edit it.
- The ending is compared after making the email lowercase, with the `@`, so `someone@notgmail.com` does not match.
- So everyone we add to `users` needs a Gmail or Google Workspace address. The add-admin command says so when the address is not `@gmail.com`; it cannot check for Workspace.
- Later logins match the `googleId`, so this table is not asked again. `email_verified` still is.

## Sessions

- Every login makes a new random token of 32 bytes. The browser gets the token; the database gets only its SHA-256 hash.
- A session ends 30 days after login. Using it does not extend it.
- Logout deletes the session on the server, then the cookie.
- A login in a browser that already has a session deletes the old session.
- The role is read from `users` on every request. It is never stored in the session or the cookie.

## Cookies ✅

| Cookie | Holds | Lasts | Settings |
|---|---|---|---|
| `__Host-session` | the session token | 30 days | `HttpOnly; Secure; SameSite=Lax; Path=/`, no `Domain` |
| `__Host-login` | state, nonce, PKCE verifier, return page | 10 minutes, deleted by the callback | the same |

- `__Host-` makes the browser refuse the cookie unless it is `Secure`, has `Path=/` and has no `Domain`, so no other subdomain can set it.
- `Strict` would be stricter, but the return from Google starts on another site. The browser would not send `__Host-login`, so login could never finish, and the first page after login could look signed out.
- `Lax` still sends the cookie when someone follows a link to us. So a `GET` never changes saved data, except the callback, which `state` protects. The origin check covers every other change.
- Step 1.2b proves these settings in a real browser, on `localhost` too.

## Origin check

`apiRoute` refuses `POST`, `PUT`, `PATCH` and `DELETE` with 403 `BAD_ORIGIN` when the `Origin` header is missing or is not our own site.

## Repeats and failures

- Logging out twice is fine.
- Changing someone's role takes effect on their next request.
- Two first logins at once: the `googleId` is saved only where it is still empty, so one account wins.
- Opening the callback twice: the login cookie is gone, so the answer is `expired` and no second session is made.
- Google is down: a clear message, and no half-made session.

## Known limit

Google does not allow wildcards in return addresses, so login does not work on Vercel preview URLs. It is tested locally and on the live site.

## Open questions ❓

1. Which variables hold the Google keys and our own address, and how do previews start without them? Decide in the plan for step 1.2b.
2. Styling and the look of the login page. Decide in step 1.2a.
