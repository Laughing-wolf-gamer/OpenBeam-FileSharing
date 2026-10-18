# Privacy-safe conversion tracking

The existing Google Analytics tag receives these exact custom events after
analytics consent, in production (`REACT_APP_NODE_ENV=production`):

| Event | Trigger | Counting unit |
| --- | --- | --- |
| upload_started | Backend accepts an upload attempt | Upload attempt/batch |
| upload_completed | Backend acknowledges an upload attempt as successful | Upload attempt/batch |
| share_link_created | File merge returns a file URL, or folder merge succeeds | File/folder result |
| signup_completed | Successful email registration, new Google account, or new GitHub account callback | Registration |

Selecting files, clicking Upload, failing an upload, copying an existing link,
and returning social logins do not create a completed conversion. A batch may
produce several links but one completed upload. Attempt acknowledgements are
required for upload lifecycle events. Interrupted uploads which later resume
can represent another attempt. Dedupe is bounded and in-memory within the page,
not an exactly-once guarantee across reloads or different devices.

No event accepts custom properties. All four send only their fixed event name,
page_location set to the site root, an empty page_referrer and fixed page_title
OpenBeam. Filenames, file types/sizes, link URLs, tokens, emails, names, account
IDs and upload IDs are never added. IDs used for deduplication stay in memory.
These events do not go through the first-party endpoint which stores user/IP
information for its existing analytics. Google Analytics still manages its own
browser/session identifiers; these are not anonymous aggregate-only counters.

Existing first-party page/click metadata is now discarded rather than recording
raw paths, queries, hashes, titles or DOM text. Dynamic routes become /private.
GA's two existing config locations disable automatic page_view and set safe
page defaults. App route tracking emits consent-gated page_view with allowlisted
public paths or /private, no query/hash/referrer, and a fixed title. Historical
analytics already collected are not changed.

## Google Analytics property setup (required account-side step)

In the GA4 web stream, disable Enhanced Measurement to prevent independent
automatic collection of raw history URLs, outbound/download links, form names
and other uncontrolled parameters. Check any existing GTM/custom tags too: they
must not send private links, file names or user-provided values. App code cannot
change these property/tag settings without account access.

Event parameters override Google page defaults as documented at:
https://developers.google.com/analytics/devguides/collection/ga4/reference/config
Custom event collection:
https://developers.google.com/analytics/devguides/collection/ga4/events

Optionally mark signup_completed and upload_completed as GA key events after
confirming delivery. There is no need to create duplicate GA event rules or
register personal-data custom dimensions. The four names are intentionally
custom names, including signup_completed rather than GA's recommended sign_up.

## Deploy

Deploy backend and frontend together: the social authentication responses now
include a boolean indicating a newly created account (GitHub carries the flag
on its existing callback). No account model or auth checks are changed.

```sh
cd /var/www/OpenBeam-FileSharing/frontend
npm run build
# Restart the existing backend using its actual PM2 process name.
pm2 restart YOUR_BACKEND_PROCESS
pm2 restart openbeam-seo
```

No Nginx routing change is needed. Ensure the frontend build is configured with
REACT_APP_NODE_ENV=production and its existing Google Analytics destination.

## Verify

Local targeted tests: 7 passing tests covering payload privacy on a private URL,
consent denial, missing/throwing tags, duplicate attempt callbacks, registration
failures and new-versus-returning Google accounts. Production build passes with
existing warnings. Live Google delivery and real uploads have not been tested
from this workspace.

On staging, accept analytics consent, upload a file/folder, and create a test
account. Inspect gtag/dataLayer calls and the browser Network collect requests:
only the specified event data should appear; never private URL fragments, tokens,
filenames, email addresses or document titles. Test denied consent (none of the
four events), failed upload (no completion/link), repeated callbacks (one event),
and returning Google/GitHub logins (no signup event). Check GA Realtime; use
DebugView through your existing debugging setup. Browser blockers may prevent
delivery; analytics failure never blocks uploads or registration.
