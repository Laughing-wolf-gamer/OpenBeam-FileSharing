# Visitor attribution and upload conversions

OpenBeam uses its existing browser identifier, cookie preferences, upload attempts, and Google tag.

- After analytics consent, the browser sends allowlisted UTM fields and the external referrer hostname to `POST /api/analytics/attribution`. The API checks the current cookie policy version and saved consent. Google Ads click IDs (`gclid`, `gbraid`, `wbraid`) also require marketing consent.
- MongoDB stores the first touch and most recent attributed touch per browser in `visitorattributions`. Direct visits preserve the last attributed touch. Visitor records expire after 90 days of inactivity once MongoDB has built the TTL index. New upload attempts snapshot the available touches; those snapshots follow upload-attempt retention. Sign-in in the same browser preserves attribution, and upload attempts continue to use the authenticated account where available.
- Successful file and folder merges provide server-side evidence for an upload attempt. MongoDB records one `conversionRecordedAt` per verified attempt. A regular batch needs a saved merge for every file, a folder needs all its files saved, and an inbox batch uploaded as a single archive needs one saved archive. Failed and partial batches do not qualify. Existing attempt status alone is insufficient.
- The browser emits GA4 `upload_completed` when the API acknowledges a new conversion and analytics consent is active. A lost acknowledgement, blocked tag, or closed tab can leave a MongoDB conversion without a matching GA4 event. Google receives no upload IDs, filenames, email addresses, or share URLs in the event.
- `upload_started`, `share_link_created`, and `signup_completed` remain separate analytics events. An upload batch can produce multiple share links.
- Explicit GA4 page views use fixed page titles, allowlisted paths or `/private`, and only approved campaign parameters. Use non-personal campaign labels.

## Google Ads setup

Deploy the frontend and backend together. Analytics uses React's standard `NODE_ENV` production flag (set automatically by `npm run build`), not `REACT_APP_NODE_ENV`. Events are sent only after analytics consent.

1. Verify `upload_completed` in GA4 Realtime or DebugView, then mark it as a key event.
2. Link the GA4 property to Google Ads and enable Google Ads auto-tagging.
3. Create an Ads conversion from the GA4 key event. Set the count to **Every** if Ads should count each completed batch per ad interaction. Use this import as the upload conversion action to avoid counting the same event through a second Ads tag.

See [Google Ads conversion import](https://support.google.com/google-ads/answer/2375435). Review Enhanced Measurement and other tags in the Google property for independent URL and form collection.

## Staging verification

Open a public landing page with UTMs and a test click parameter, accept analytics and marketing cookies, sign in in the same browser, and upload a file batch and a folder. Check the attribution snapshots and `conversionRecordedAt` in MongoDB and the events in GA4. Repeat an acknowledgement and confirm it returns `conversionRecorded: false`. Repeat with analytics consent denied, then with analytics granted and marketing denied. The first case should omit attribution and the browser conversion event. The second should omit click IDs. Interrupt a batch after its first file and confirm the attempt has no conversion timestamp.
