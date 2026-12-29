# Water Jars: apps, server and website

One Cloudflare Worker serves everything:

| Address | What it is |
|---|---|
| `/` | Website: get the apps, vendor join form |
| `/customer/`, `/vendor/`, `/rider/` | The three apps. Each one installs on the phone with its own icon |
| `/j/CODE` | A vendor's own page, for new customers |
| `/admin/` | Our page: approve vendors, make PIN reset codes. Needs the admin key |
| `/api/` | The server |

## Run it on a computer

You need Node 22 or newer. Make a file `app/.dev.vars` with two secrets of your own: `PEPPER=` and `ADMIN_KEY=` (24 letters or more). This file is never put on GitHub.

```
cd app
npm install
npx wrangler d1 migrations apply water-bottle-management --local
npm run dev
```

Run the tests with `npm test`.

## Folders

- `src/`: the server. `core.js` has the rules for jars, bills and numbers.
- `public/`: the website and apps. There is no build step.
- `migrations/`: the database.
- `test/`: tests that play full days and months through the server.

When you change a file in `public/`, also change `NAME` in `public/sw.js`, so phones drop the old copy.

## Two kinds of jar

- A vendor starts selling cold jars by setting **Price per cold jar** in Settings. Until then the apps show nothing about cold jars.
- One stop, one bill and one event order can hold both kinds. The counts never mix.
- In the database, columns that start with `c_` are the cold jars. The old columns are the normal jars. `amount` is the money for both.
- When a customer adds a kind of jar they did not have in their plan, its deposit is added once. A single extra jar or a one-day change does not add a deposit.

## What changed from the plan

- **Web apps, not Flutter.** People install them from the website, on Android and iPhone. Play Store versions can be made later from the same apps.
- **Cloudflare database (D1), not PostgreSQL.**
- **Mobile number and a 6-number PIN, not SMS OTP.** SMS needs a paid sender. Until then the vendor sends a one-time code on WhatsApp, and we do not check numbers by SMS.

## Not in this version

- SMS OTP
- Phone notifications
- Photo as proof of delivery
- Bills every 10 or 15 days
- Loading customers from an Excel file
- Play Store pages
