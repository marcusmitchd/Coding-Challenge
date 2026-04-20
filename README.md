# Every.org Donation Processor

Full-stack TypeScript assessment built with Next.js App Router.

## Features

- `POST /donations` with payload validation and idempotent duplicate detection
- `GET /donations` and `GET /donations/:uuid`
- `PATCH /donations/:uuid/status` with strict transition rules
- Seeded in-memory donation store using the challenge data
- Internal dashboard for viewing, filtering, summarizing, and updating donations

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Notes

- Amounts are displayed in dollars in the dashboard, while the API stores cents.
- The UI only offers valid next-status actions for each donation.
- Filters and summary cards are included as optional enhancements.
