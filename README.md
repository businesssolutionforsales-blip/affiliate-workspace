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

## Campaign automation

Open /#market to search the public OpenAffiliate registry. Only the search parameters leave your browser through the programs endpoint. Results may be cached for 15 minutes. Check terms with the merchant and use your own approved tracking link. A program rate does not establish a dollar payout.

In /#launch, select a product and verify the audience and feature. Choose a schedule, optionally add a network-approved Sub ID and review the whole run before saving. The local generator creates editable copy. You can import your own JSON captions or generate them with a Vercel AI Gateway key. Saved campaigns include a strategy, drafts, tracking links and tasks. Existing tracking parameters are protected. The dashboard flags losses of at least $10 in spend with negative net after pending commissions, 100 clicks without a confirmed or pending sale in seven days, and links expiring within three days.

In /#queue, use the general export or the upcoming drafts export for Buffer. The latter uses local times and needs a matching channel timezone. Instagram and Pinterest exports need public media links. Pinterest requires an existing board. Media URLs entered here are temporary. Actual scheduling is optional, for personal workspaces with a Buffer token and connected Facebook page. Confirm each text post. A local receipt prevents blind retries after a network error. Check Buffer before retrying and manage external cancellations there. Local undo, edits and backups cannot reverse remote operations. Check external schedules after restoring backups or changing devices.

In /#sync, enter a publisher ID and Awin token and fetch up to 31 UTC transaction days. Preview before applying. Awin matches unique clickref values across this workspace. Only USD transactions with supported statuses and nonnegative amounts are imported. Sale events count toward sales. Rerun the original time window to refresh statuses. Do not import the same transactions by CSV. The app does not run a background worker.

API requests go through the app server to the chosen provider. Keys are held in form memory only, never in a project, log written by the app or backup. Run npm test for offline fixtures. End-to-end provider testing requires authorized test accounts.

## Publishing and measurement

The directory includes the original 20 tools, four campaign workflows, and three new editors and reports. These workflows require no network account.

- /#pages creates a product page, a comparison of two or three offers or a three-question recommendation quiz (two votes decide the result). Review every field, link and disclosure before sharing. Saving stores the draft in Assets with backups. The public /p.html viewer decodes only the selected public fields from a compressed link fragment in a sandboxed frame. Links are readable, immutable copies. They cannot be revoked by deleting a draft. Never put private information in them. Platforms may shorten URLs or strip fragments. Test the final link or host the exported index.html. No visitor responses or page events are collected.
- /#queue can apply a saved single-product design to every valid matching post, preserving each destination and optional tracking ID. Identical inputs produce identical links. The page variants are a separate export and do not replace the original campaign.
- /#slides edits two to ten text slides. Choose a size, palette, handle and direction. Save a design or export one PNG or a ZIP containing individual PNGs and preview.png. Change the placeholder handle to your own.
- /#report compares equal-length periods for posts in scope. Log incremental daily results once per post. The sheet updates its own entries. Other finance records are separate. Do not repeat sales or commissions already recorded by other methods. Only costs and commissions attributed to a post appear here. Export CSV or use the print dialog to save a PDF.


## Cloud Autopilot (selected offers only)

The optional cloud worker is separate from the browser-based local Autopilot. After email sign-in, it syncs only offers explicitly selected in the Autopilot schedule (offer name, public page URL, project label, network, registry slug, commission/cookie metadata and check interval). It does not sync sales, recorded commissions, campaign records, personal tracking links, content, assets, AI keys or the rest of the local workspace.

The Supabase Edge Function checks due public offer pages on a five-minute scheduler tick, extracts available page metadata and matching OpenAffiliate commission/cookie terms, stores snapshots and creates change alerts. The first check establishes a baseline. User records are isolated by Supabase Auth user ID and RLS. The worker rejects non-HTTPS and private-network destinations, limits redirects and response size, and backs off after repeated failures. Cloud monitoring can be paused or an offer and its history deleted from the Autopilot screen.
