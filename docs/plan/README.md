# The full plan

Status: the first version is built. Some parts differ from this plan. See [what changed](../../app/README.md#what-changed-from-the-plan).

## The idea

We make a platform for people who supply 20 litre water jars in India, and give it to many vendors. The jar size is fixed. Almost everything else is the vendor's choice: price, payment time, deposit, delivery times and rules.

**Added later:** there are two kinds of jar, normal and cold (a thick insulated jar). They are counted apart, and each has its own price, deposit and lost jar charge. One customer can take both. Where this plan says "jar", the same rule holds for both kinds.

- **Monthly customers** get regular jars and a board to skip, pause, change and see the bill.
- **One-time big orders** (weddings, events) get a quote, an advance, planned trips and empty jar collection.

## The parts

| Part | Main job | Plan |
|---|---|---|
| Customer app | Control deliveries, see jars and bill, order for an event | [01-customer.md](01-customer.md) |
| Vendor app | Customers, jars, riders, money, settings and KPIs | [02-vendor.md](02-vendor.md) |
| Rider app | Deliver full jars, take empties, collect money, work offline | [03-rider.md](03-rider.md) |
| Website and admin panel | Download buttons, vendor sign-up, our own control page | [04-website-and-admin.md](04-website-and-admin.md) |

All parts follow [00-shared-basics.md](00-shared-basics.md). It has the vendor settings, statuses and rules.

## How they work together

**Monthly customer**

1. The vendor adds the customer, or the customer joins with the vendor's code, link or QR.
2. The plan starts. Deliveries are created for the chosen days.
3. The customer can change the next delivery until the vendor's last time.
4. The vendor gives the stops to riders. The rider counts and loads full jars.
5. At each stop the rider saves two numbers: full jars given and empties taken.
6. In the evening the vendor checks jars and cash with each rider.
7. The bill follows the vendor's choice: after the month, before the month, or at each delivery.

**One-time big order**

1. The customer sends date, place and number of jars.
2. The vendor app shows if there are enough jars and water. The vendor sends a quote.
3. The customer sees the price, deposit and cancel rules, then pays the advance.
4. Jars go in one or more trips. A 4-digit code proves each one.
5. After the event the rider collects the empties. The deposit is returned, less any lost jars.

## Vendor KPIs

| Every day | Every month |
|---|---|
| Jars delivered, money collected, empties back, failed stops | Jars delivered, sales, collected against due, overdue money, jars with customers, jars lost, delivery success, customers gained and lost, rider performance, profit per jar |

Each monthly KPI also says what a bad value means and what to do. See section 2 of the [vendor plan](02-vendor.md).

## What similar platforms taught us

We studied public pages of water, milk and tiffin delivery software on 28 December 2026. Most feature details are the companies' own claims. The full reports are in [docs/research](../research/).

| What we saw | What we changed in the plan |
|---|---|
| Many similar apps already exist in India. Asking prices are low, for example [₹99 a month](https://panihisab.in/pricing) or [₹999 a year](https://milkwala.store/index.html) | We must be clearly better, not only present |
| Vendor apps often have more installs than their customer apps. Some vendors send bills [on WhatsApp](https://edoodh.com/) instead | The customer app is optional |
| Offline rider entry is [commonly advertised](https://jalyantra.com/features) | It is in the first version |
| A product with [about 30 on/off options](https://irsaalsystems.com/help/water-settings-and-modules) still keeps its first setup short | Our first setup asks five questions. The other settings start with a normal value |
| Some home delivery customers complain of deliveries marked done but not received | The customer is told at once, and can tap "Not delivered" |
| [Event bookings](https://pyaau.com/) already exist in some products | We offer the full flow: quote with an end time, refund rules shown before paying, code, empties, deposit back |

## How we will build it (our call)

- **Three Android apps from one shared code base, using Flutter.** Common parts are written once, and iPhone can come later.
- **One server and one PostgreSQL database.** Each vendor's data is kept apart by the server, not only hidden in the app.
- **The rider app keeps its own small database on the phone**, so it works offline.

Other ways we considered: one app with three modes (less to publish, but confusing for customers and riders), and a web app (no install, but weaker offline). The owner chose three apps and a download website.

## Build order

The vendor and rider apps come first. A vendor can then use the system before any customer installs anything.

1. **Base.** Server, logins, vendors kept apart, vendor settings, simple admin panel.
2. **Vendor and rider apps.** Customers, opening jars and dues, plans, daily list, offline delivery, handover.
3. **Money and KPIs.** Bills in all three payment times, payments, deposits, WhatsApp sharing, KPI board.
4. **Trial with 2 or 3 real vendors.** Test offline use on their own cheap phones. Fix what they find.
5. **Customer app.** Join, board, skip and pause, bills, disputes.
6. **Big orders.** Quote, advance, trips, code, empty pickup, refund.
7. **Website and Play Store.** A simple site with the privacy and account deletion pages is needed before the first public release.

Later: iPhone, web screens for vendors, more languages, UPI Autopay, reports for the accountant.

## Biggest risks

| Risk | What the plan does |
|---|---|
| Vendors try it but do not pay or do not stay | Trial with real vendors before building everything |
| Too many settings confuse a small vendor | Five questions first, everything else has a starting value |
| Customers do not install the app | They are fully served without it |
| We cannot see UPI payments arrive | The vendor confirms each one. The app keeps a list to check |
| Jars go missing | Jar balance for every customer, deposits, a "Jars lost" KPI |
| A full jar weighs about 21 kg (our estimate) | Each vehicle has its own limit. About 3 jars on a two-wheeler |

## Decisions for the owner

| # | Question | What the plan uses now |
|---|---|---|
| 1 | Will the first vendors sell sealed jars or loose water, and in which state? This decides tax, licence and MRP rules | Not known. The rules we found are in section 12 of the vendor plan |
| 2 | How will the platform earn money? | Not decided. No fee is built into the apps |
| 3 | If a vendor closes and owes customers money, what will we do? | We show what is owed, but we cannot refund it |
| 4 | Which vehicles do the first vendors use? | Each vendor enters their own limits |
| 5 | Do vendors really take a deposit for every jar at big events? | The vendor decides |

Tax, licence and data protection points must be checked with an expert before launch.
