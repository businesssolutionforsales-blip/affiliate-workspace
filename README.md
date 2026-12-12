# Affiliate Workspace

A local-first Arabic and English affiliate dashboard. AffiOS is a temporary display name.

## Start

Use Node 22.12+ or 24. Install dependencies with `npm ci`. Start the web UI with `npm run dev`, run tests with `npm test`, and build with `npm run build`. The optional advisor uses a Vercel Node function. Use `vercel dev` for local testing of that endpoint.

## Daily workflow

Switch from the sample workspace to your own. Create a project and product, then add channel accounts, creatives and tracking URLs. Record incremental results against a creative or link. Enter costs only once. A paid commission replaces its existing approved or pending record. It does not require another row.

- Revenue counts approved and paid commissions. All recorded costs reduce net profit.
- Dashboard periods are rolling local calendar days including today. Trends use the immediately preceding equal period. Metrics use the date of the original entry, including after a change to payment status.
- Export financial entries as CSV. To import, start from the in-app template. Use unique existing names or IDs, ISO dates, USD values and status codes approved, pending, rejected or paid. Matching rows are skipped. Network-specific files may require column mapping before import.
- Clicks and sales come from your reports. URLs retain existing parameters unless you explicitly replace one. Only add tracking parameters that the affiliate program permits.
- Rankings, plans, creative briefs and funnel forecasts use your inputs and transparent heuristics. They do not fetch live marketplace data. The assistant is optional and accepts a user-provided Vercel AI Gateway key for one session. Requests go through /api/advisor only when submitted.

## Data and recovery

Personal and demo records have separate localStorage keys. Data is local to a browser profile and origin. Use Settings to download a JSON backup regularly, especially before changing domains. Restore into the same workspace type. Backups contain your business data and should stay private. Never store credentials in an offer, asset or backup.

Production follows the linked main branch on Vercel. To recover code, revert the affected commit with git revert and push the revert to main, or promote an earlier successful production deployment on Vercel. Restoring code does not restore local business data.
