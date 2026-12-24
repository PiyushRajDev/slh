# SkillLighthouse

[![CI](https://github.com/PiyushRajDev/slh/actions/workflows/ci.yml/badge.svg)](https://github.com/PiyushRajDev/slh/actions)

SkillLighthouse (SLH) scores how ready a student developer is for engineering jobs, using evidence from their code instead of claims on a résumé. Students connect GitHub and their coding profiles, and colleges see where a whole batch is weak.

The score comes from fixed rules, not an AI model. The same input and date always give the same result, and every score can be explained.

![Batch report for a college, on invented sample data](docs/images/batch-report.png)

## How it works

```mermaid
flowchart LR
  S[Student or college] --> W[Next.js app]
  W --> A[Express API]
  A --> Q[(Redis + BullMQ)]
  Q --> K[Worker]
  K --> P[Project analyzer]
  P --> G[GitHub repository]
  K --> D[(PostgreSQL)]
  A --> J[Job Readiness Index]
  J --> D
```

1. **Analyse.** A background worker clones the repository and measures its structure, complexity, tests, git history and deployment setup. Failed jobs are retried with a growing delay.
2. **Score.** The project is scored against 8 profiles, such as backend API, web app, ML pipeline or library. The strongest profile that fits the evidence wins, and the alternatives are kept.
3. **Check.** Signs of gaming, such as a barely changed fork or tests that check nothing, lower the confidence and can cost up to 10 points for consistency.
4. **Combine.** The Job Readiness Index is 55% problem solving on LeetCode and Codeforces and 45% projects by default. The weights can be changed.

A separate pipeline collects job listings, uses Claude to pull out the required skills in a fixed format, and shows a student which ones they are missing. It does not affect the score.

## Code map

| Path | What it does |
| --- | --- |
| `apps/frontend` | Next.js app for students, colleges and admins |
| `apps/api` | Express API, sign-in, GitHub OAuth, job queue |
| `apps/worker` | Runs project and job analysis in the background |
| `packages/project-analyzer` | Measures and scores repositories |
| `packages/jri-engine` | Next version of the index, which adds academics and hackathons. Tested, not yet used by the API |
| `packages/job-intelligence` | Job listings and skill gaps |
| `packages/leetcode-core`, `packages/codeforces` | Coding profile data |
| `packages/database` | Prisma schema and client |

The scoring rules are written down in [`docs/project_analyser`](docs/project_analyser).

## Run it

You need Node 22, PostgreSQL and Redis.

```bash
git clone https://github.com/PiyushRajDev/slh.git
cd slh && npm install
```

Copy the example settings and fill them in:

```bash
cp apps/api/.env.example apps/api/.env
cp apps/frontend/.env.example apps/frontend/.env.local
```

Create the tables, then start each part in its own terminal:

```bash
(cd packages/database && npx prisma db push --url postgresql://postgres:postgres@localhost:5432/slh_dev)

npm run dev --workspace apps/api        # http://localhost:3000
npm run dev --workspace apps/worker
npm run dev --workspace apps/frontend   # http://localhost:3001
```

The sample report above is at `/preview-report` and needs only the frontend. To create the first admin, set `SUPERADMIN_EMAIL` and `SUPERADMIN_PASSWORD` and run `npx tsx --env-file=.env scripts/setup-superadmin.ts` in `apps/api`.

## Tests

```bash
npm test            # four-part index
npm run typecheck   # every app and package
npm run build       # frontend
```

CI runs all three on every pull request.

## Known limits

- The API scores with `apps/api/src/utils/jri-logic.ts`. The four-part index in `packages/jri-engine` is tested but not connected yet.
- The project analyzer is checked by scripts that need a GitHub token and network access, not by automated tests.
- The Prisma schema and the migrations have drifted apart, so set up a new database with `prisma db push`.

Built by [Piyush Raj](https://github.com/PiyushRajDev) and a teammate. The project is finished and no longer in active development.
