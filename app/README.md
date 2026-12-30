# Water Jars: apps, server and website

One Cloudflare Worker serves everything:

| Address | What it is |
|---|---|
| `/` | Website: get the apps, vendor join form |
| `/customer/`, `/vendor/`, `/rider/` | The three apps. Each one installs on the phone with its own icon |
| `/j/CODE` | A vendor's own page, for new customers |
| `/admin/` | Our page: approve and stop vendors, PIN reset codes, admin users, history. Each admin has a user name (or mobile number) and password |
| `/api/` | The server |

## Run it on a computer

You need Node 22 or newer. Make a file `app/.dev.vars` with secrets of your own: `PEPPER=` and `ADMIN_KEY=` (24 letters or more), and `VAPID=` for phone alerts. `VAPID` is a P-256 key as JSON with `x`, `y` and `d`. Without it the apps work, but send no phone alerts. This file is never put on GitHub.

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

## Admin users

- The first admin opens `/admin/`, taps **First time here, or forgot password**, and uses the `ADMIN_KEY`. The same step sets a new password later.
- An admin adds others under **Admins**. Each new person gets an 8 number code that works for 24 hours, and chooses their own password.
- Five wrong passwords lock that login for 15 minutes. Removing an admin signs them out at once.

## Licences

A vendor sends the number and a photo of two licences, FSSAI and municipal, in the vendor app. The server refuses to approve a vendor until both are there. Only admins can open the photos. Refusing a vendor deletes them. The app does not check that a licence is real: an admin must do that.

## One phone, many apps

Each app keeps its own sign-in (`wj_v`, `wj_c`, `wj_r`), so one phone can be a vendor, a rider and a customer with different numbers. Open screens look for changes every 30 seconds, when the app comes to the front, and when an alert arrives.

## Sandbox payments

While `DEMO` is `"1"`, the customer app has a pretend payment page: pick UPI, card or net banking, then choose if the bank says yes or no. A yes is written at once as a paid payment with a reference that starts with `TEST`. No payment company is called and no money moves. With `DEMO` set to `"0"` the server refuses it. Delete the test payments (`ref LIKE 'TEST%' OR ref LIKE 'DEMO%'`) before real vendors start.

## Two kinds of jar

- A vendor starts selling cold jars by setting **Price per cold jar** in Settings. Until then the apps show nothing about cold jars.
- One stop, one bill and one event order can hold both kinds. The counts never mix.
- In the database, columns that start with `c_` are the cold jars. The old columns are the normal jars. `amount` is the money for both.
- When a customer adds a kind of jar they did not have in their plan, its deposit is added once. A single extra jar or a one-day change does not add a deposit.

## Demo mode

`DEMO` in `wrangler.jsonc` is `1` now. The apps then show "Demo. No real money.", hide every real UPI ID and QR, and the Pay button only makes a demo entry. The apps never move money in any mode. Set `DEMO` to `0` only when real vendors start.

## Money

- **Dues:** who owes, how many days late, reminders, the day they said they will pay, discounts, and money that will not come.
- **Costs:** by type, with costs that repeat every month, rider pay and advances, and suppliers paid later.
- **Cash book:** cash and bank kept apart. The vendor counts the money, and the book writes down the difference.
- **Profit:** sales less discounts and costs. Deposits and lost jar charges are shown apart and are never profit.
- Nothing is erased. A wrong entry is cancelled and stays in the list.

## Alerts and the clock

- The server runs `src/clock.js` every minute. It sends waiting alerts. After 5 am it does the morning work in small parts: repeat costs, bills on the 1st, reminders and the vendor's daily summary. The vendor can turn these off in Settings.
- An alert carries no text. The phone wakes up and asks our server what to show, so push companies never see names or money.
- No alerts between 10 pm and 7 am. They wait for the morning.
- On iPhone, alerts work only after the app is added to the Home Screen.

## Android apps

The project in [`android/`](../android) makes three small apps. Each one opens its part of the live website full screen, so most changes reach phones without a new install.

- Tools: JDK 17, Android SDK 36 and Gradle 9.9. Put the SDK path in `android/local.properties`.
- First run `gradle testCustomerDebugUnitTest testVendorDebugUnitTest testRiderDebugUnitTest` in `android/`. It starts each app the way a tap on the icon does, with and without Chrome.
- Build: run `gradle assembleRelease` in `android/`. Then copy the three files to `public/download/` as `water-customer.apk`, `water-vendor.apk` and `water-rider.apk`, and deploy.
- For a new version, first raise `versionCode` and `versionName` in `android/gradle.properties`.
- The signing key is in `android/.signing/`. It is never put on GitHub. Without the same key, nobody can update an installed app, so keep a private copy.
- `public/.well-known/assetlinks.json` tells Android that these apps belong to the website. If the key changes, change it there too.
- If the web address changes, change `host` in `android/gradle.properties`, then build again. Everyone must install the new file.
- iPhone: there is no app file. People add the web app from Safari.

## What changed from the plan

- **Web apps, not Flutter.** Android has app files to download from the website. iPhone users add the web app from Safari.
- **Cloudflare database (D1), not PostgreSQL.**
- **Mobile number and a 6-number PIN, not SMS OTP.** SMS needs a paid sender. Until then the vendor sends a one-time code on WhatsApp, and we do not check numbers by SMS.

## Not in this version

- SMS OTP
- Photo as proof of delivery
- Bills every 10 or 15 days
- Loading customers from an Excel file
- Play Store pages
