# Britain Asks
Independent, non-partisan civic information project. Static site for GitHub Pages, with no backend, no account system, and no build step.

## Local preview
Serve the repository root using a static HTTP server (for example `python3 -m http.server 8000`). Deploy via GitHub Pages from the main branch root.

## Add a template
Add an object to the `KCA_TEMPLATES` array in `data.js`:
- Unique `id` (URL-friendly), `category`, `title`, `summary`, optional `topics` and `keywords`.
- `subject`, `credit`, `scope`, and complete `body`.
- Use `[Council Name Here]` or `[Authority Name Here]` plus `[Your Name Here]` in the body. For a non-council request set `lookupCouncil: false` and optionally `authorityLabel`.
Search and category options are generated automatically. Share a direct builder link using `?template=your-template-id#builder`. Review each resource for scope, wording, attribution, and any necessary legal or privacy notes before publication. The council tax warning is only shown for the council-tax template.

## Privacy and contacts
No analytics, storage, authentication, or backend. Search and drafts run locally in the browser; the optional postcode lookup submits the postcode only to Postcodes.io. Hosting and lookup providers may keep server logs. The existing council directory is limited; every pre-filled address should be checked against its official source.

## Branding
Navy #19263E and amber #F4B74A. The header uses a resized, approved integrated B wordmark. Hero imagery is separately generated, unbranded, and embedded in the stylesheet for static hosting. Do not regenerate approved logos within artwork. Social links: Facebook, Instagram, X and Bluesky. TikTok deliberately omitted until the account is secured.

## Discovery and publishing
The homepage, council tax template page and FOI guide are crawlable HTML with canonical HTTPS URLs, Open Graph / X sharing metadata and JSON-LD. New resources should have a dedicated readable page, a crawlable internal link, unique title/description, source links, scope and attribution, and a sitemap entry. Keep the original council tax letter on its resource page in sync with data.js without editing original wording. The builder query URLs canonicalise to the homepage; the dedicated resource pages are the public search/share URLs. No tracking code is included. Submit sitemap.xml to Google Search Console and Bing Webmaster Tools after verifying the site. Keep structured data limited to facts on the pages.
