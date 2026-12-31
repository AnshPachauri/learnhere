# Deploying

The app runs on Vercel, the database on Neon, both in Singapore. The live site is https://learnhere-akp.vercel.app. Ansh does every click and pastes every secret. Never put a database URL in this repo, a PR, an issue or a chat.

| Vercel environment | Built from | Neon project |
|---|---|---|
| Production | `main` | `learnhere` |
| Preview | every other branch | `learnhere-preview` |

They are separate projects because a Neon branch starts as a copy of its parent's data, and a preview runs code nobody has reviewed yet.

## First time

Do this after the HUB-00B pull request is merged, so that `main` has the app.

### 1. Neon

1. Create a project named `learnhere`: Postgres 18, AWS, Singapore. The region cannot be changed later.
2. Create a second project named `learnhere-preview` with the same choices.
3. In each project, open **Connect**, keep **Connection pooling** on, and copy the string. Its host contains `-pooler`.
4. Neon gives `sslmode=require`. Change it to `sslmode=verify-full` in **both** strings. The app then also checks that it is talking to the real server. The deployment fails without it.

Keep both strings in a password manager.

### 2. GitHub

1. Repo **Settings → Actions → General**: require approval for all outside contributors.
2. **Settings → Rules → Rulesets → New branch ruleset**. Name it `main`, set **Enforcement status** to **Active**, and leave the bypass list empty.
3. **Target branches**: include the default branch.
4. Turn on **Restrict deletions**, **Block force pushes** and **Require a pull request before merging**. Keep required approvals at 0, because you cannot approve your own pull request.
5. Turn on **Require status checks to pass** and add `check`, the job in `.github/workflows/ci.yml`.
6. Save. Do this before connecting Vercel: from then on, whatever reaches `main` goes live.

### 3. Vercel

1. **Add New → Project**. When GitHub asks, give Vercel access to this repo only.
2. Import the repo. Leave the build settings alone: `vercel.json` sets the region and the build command. Add no variables yet.
3. Press **Create Project**. The deployment must fail, and the build log must say `DATABASE_URL is missing`. This proves the check works.
4. **Settings → Environment Variables**: add `DATABASE_URL` with the `learnhere` string, marked sensitive, for **Production** only.
5. Add `DATABASE_URL` again with the `learnhere-preview` string, marked sensitive, for **Preview** only. Choose the Preview environment and no single branch, so that every preview gets it.
6. **Settings → Security**: check that **Git Fork Protection** is on.
7. **Deployments**: open the failed one and press **Redeploy**.
8. **Settings → Domains**: set the short domain, `learnhere-akp.vercel.app`.
9. Open `/api/health` on the live URL. It must show `{"status":"ok","db":"up"}`.

A changed variable only reaches new deployments, so redeploy after changing one.

## Never authorize a stranger's fork

Vercel asks before it builds a pull request from a fork. Say no unless you wrote the code. A build runs whatever the pull request contains, with the Preview variables available to it, so approving it hands over the preview database. Reading the change on GitHub is safe. The same goes for approving a GitHub Actions run.

## Proof for step 0.5b

The rows marked "Later" belong to step 2.0, before real notes are stored.

| Try | What must happen |
|---|---|
| Open a pull request whose checks fail or are still running | GitHub does not let you merge it |
| Later: open `/api/health` after 10 minutes without visits | 200, although the database was asleep |
| Later: set the Production `DATABASE_URL` to `mysql://wrong`, then redeploy | The deployment fails and names the variable; the live URL still answers 200 |
| Later: put the right string back, then redeploy | The deployment succeeds and the live URL answers 200 |
| Open a pull request and visit its preview URL | `/api/health` answers 200 from the preview database |
| Later: roll back, then return, with the steps below | The live URL answers 200 each time |

## Changing the live database ✅ (built in step 1.1c)

Only Ansh runs these commands. They ask for Neon's **direct** string with hidden input. It stays in the password manager: never in a file, a command or the shell history.

When: after the last review and a green CI run, just before the merge.

1. `npm run db:migrate:neon -- preview`
2. `npm run db:migrate:neon -- production`
3. Merge.

`npm run db:add-admin:neon -- production` adds the admin, with the same checks.

Before it connects, each command:

- refuses anything but `preview` or `production`
- refuses a pooled host (`-pooler`) and any string without `sslmode=verify-full`
- refuses the other environment's string, by the database name below
- shows the host and database name, never the user or password, and goes on only when the environment name is typed

### Telling the two databases apart ✅

The database name says which one it is: `learnhere_production` in one Neon project, `learnhere_preview` in the other. The commands compare the name in the string with the environment that was asked for. The Vercel build does the same, so a string saved under the wrong environment fails the deployment.

Editing the name in the string by hand does not get around it: neither project has a database with the other name, so the connection fails.

## Rolling back

1. Vercel project **→ Deployments**, or the production deployment on the overview: **Instant Rollback**. The free plan offers only the previous production deployment.
2. Open `/api/health`, then the page that was broken.
3. Fix the problem on `main`. New pushes to `main` are built but do **not** go live while a rollback is active.
4. When the fixed deployment is ready, open its menu and press **Promote**. After that, pushes to `main` go live again.

A rollback changes the code only:

- **The database stays as it is.** Every migration must therefore also work with the previous version of the app.
- **Variables stay as they were** when the old deployment was built. If a secret leaked, replace it in Neon and redeploy; a rollback does not help.

## Good to know

- The free database sleeps after 5 minutes without queries. The first request after that is slower.
- Do not point an uptime monitor at `/api/health`: it would keep the database awake and use up the free hours.
- Vercel's free plan keeps logs for 1 hour. Copy the request ID and its log line soon after an error.
