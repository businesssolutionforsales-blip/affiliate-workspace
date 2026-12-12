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

## Version 2

Open /#directory to search, favorite and navigate the twenty tools. A selection of shortcuts includes /#analyze, /#find, /#studio, /#angles, /#lab, /#scale and /#returns.

Product analysis fetches public HTTPS metadata only on demand. Some vendors block automated requests or render their pages in the browser. Paste a verified description in that case. The opportunity finder imports catalogs. It does not crawl marketplaces or estimate unknown traffic volumes. Results and creative briefs depend on supplied data and are not endorsements or guarantees.

Use a unique Sub ID for every tracked creative when your network permits it. A compatible USD report with subid, date, commission, orders and status can be matched to saved links. Shared IDs must be disambiguated by project. No visitor tracking server is used.

File attachments are stored locally in IndexedDB, with a 30 MB batch limit. Settings backups include attachments. Keep exports private. A/B intervals use the Newcombe method for independent proportions and require a properly randomized test. Do not use them for repeated or overlapping exposures.
