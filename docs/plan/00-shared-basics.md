# Shared basics

All parts (customer app, vendor app, rider app, website) follow this page. If a part disagrees with this page, this page wins.

Items marked **(our call)** were chosen while planning, not stated by the owner. They can be changed.

## What we are building

A platform for 20 litre water jar suppliers in India. We make the software and give it to many vendors. Each vendor uses it for their own customers and riders.

What the owner has told us:

- The product is the 20 litre jar, at about ₹20. **The size is fixed. The price is not: each vendor decides it.** (Prices we found online were higher, such as ₹30 to ₹35 in Tamil Nadu. ₹20 is used only in examples.)
- The vendor decides how customers pay.
- As much as possible must be flexible, so the vendor can decide.
- We are only the platform. We do not sell water.
- There are **three apps**: customer, vendor and rider. **One website** is where people download them.
- The vendor must see the main business numbers (KPIs) in the vendor app.

A vendor has two kinds of customer orders:

1. **Monthly plan**: regular jars. The customer gets a management board.
2. **One-time big order**: many jars once, for a wedding, event or function.

## The parts

| Part | Used by | What it is |
|---|---|---|
| **Customer app** | People who buy water from a vendor | Phone app |
| **Vendor app** | The water business. Sets the price and rules | Phone app |
| **Rider app** | Works for a vendor. Delivers jars, brings empties back | Phone app |
| **Website** | Everyone | Explains the service, has the download buttons, takes vendor sign-ups |
| **Admin panel** (our call) | Us, the platform | Private web page to add, support and stop vendors |

A small vendor may have no rider. They can add their own phone number as a rider and use the rider app too.

## Scope of the first version (our call)

- **Android apps first**, on the Google Play Store. The website buttons open the Play Store page. iPhone comes later, customer app first.
- Many vendors from day one. Each vendor sees only their own customers, riders, stock and money.
- **Not a marketplace.** Customers do not search or compare vendors. They join with the vendor's code, link or QR, or the vendor adds their phone number.
- One phone number can be a customer of two vendors. They switch between them in the app.
- Customers see the vendor's name and logo inside the customer app. It is one shared app, not a separate app for each vendor.
- English and Hindi first. The apps are built so more languages can be added, starting with the first vendors' state. Login by mobile number and OTP.
- **The customer app is optional.** A customer without it is still fully served: the vendor enters their skips and changes, and sends bills and delivery messages from the vendor's own WhatsApp.
- **The rider app must work without network** and send its entries later.
- Every message to a customer shows the vendor's name, not ours.
- **Money goes straight from customer to vendor** (vendor's own UPI, or cash). The platform never holds it.
- Not included: other bottle sizes, live GPS tracking, automatic routes, loyalty points.

## The jar

- Count in whole jars. No cases, no part jars.
- Jars are **returnable**. The rider gives full jars and takes empty jars back.
- **Jar balance** = opening jars + full jars given − empties returned − jars marked lost. It is kept for each customer. It shows how many of the vendor's jars that customer has.
- **Opening jars, dues and deposit** are entered when a vendor adds an old customer.
- **Broken jar that comes back:** it counts as returned. Any charge is money only, so it is never counted twice.
- **Lost jar:** the vendor marks it lost. If there is no charge, it is written off at ₹0. A charge comes out of the deposit first, and the rest goes on the bill.
- **Another company's jar:** it does not lower the jar balance until the vendor accepts it.
- **Deposit** is money held against jars. It is separate from the water bill, and is returned when jars come back.

## Vendor settings

This is the main idea of the platform. Every setting has a starting value, so a new vendor can begin quickly and change things later. The starting values are all **(our call)**.

| Setting | Choices | Starting value |
|---|---|---|
| Price per jar | Any amount. Can be different for one customer | None. The vendor must enter it |
| When monthly customers pay | After the month / before the month / at each delivery. Can be different for one customer | After the month |
| Bill cycle | Monthly / half-month / every 10 days | Monthly |
| Bill date and days to pay | Any date 1–28; any number of days | 1st; 7 days (due on the 8th, Overdue from the 9th) |
| Paying before the month: deliver while unpaid? | Yes, until the due date / no | Yes, until the due date |
| Payment ways | UPI, cash, bank transfer | UPI and cash |
| Unpaid bill | Only remind / ask vendor to pause / pause by itself, after X days | Ask vendor, 7 days after the due date |
| Deposit per jar | Any amount, or none | None |
| When the deposit is taken | With the first jars / before the first delivery | With the first jars |
| Rider may take deposits | Yes / no | Yes, on a separate line |
| Lost or broken jar charge | Any amount, or none | None. The app reminds the vendor to decide |
| Warn when a customer holds too many jars | Any number | 2 times the jars in one delivery |
| Delivery days and time slots | Any | All days; morning and evening |
| Last time to skip or change | Any time, same day or evening before | 8 pm the evening before |
| Change that needs vendor's OK | Never / above a limit / always | Above 2 times the plan quantity |
| New plan request | Accept by itself / vendor approves | Vendor approves |
| Proof of delivery (monthly) | Count only / photo / 4-digit code | Count only, customer is told at once |
| Leave jars if nobody is home | Allow / do not allow. The customer also chooses, if allowed | Allow |
| Days to dispute a count | Any number | 2 days |
| Extra jars once, below the big order size | Allow / do not allow | Allow, vendor approves |
| Big order smallest size | Any number | 20 jars |
| Big order advance | 0% to 100% | 50% |
| Big order balance | Before unloading / after delivery / by a date | Before unloading |
| Big order quote valid for | Any number of days | 3 days, but not later than 2 days before the event. For a sooner event, the vendor picks the end time |
| Big order cancel refund | Vendor writes up to 3 steps (days before, % returned) | 7+ days: 100%. 2–6 days: 50%. Under 2 days: 0% |
| Notice before a price change (also covers deposit, lost jar and floor charges) | Any number of days | 15 days |
| Extra charge for upper floors without a lift | Any amount per jar, from a floor the vendor picks, or none | None |
| How the vendor gets water | Fills own jars / buys filled / both, and how many a day | Asked at first setup |

## What a vendor cannot change

These stay the same for everyone, to keep it fair and correct **(our call)**, except the jar size, which the owner fixed:

1. The jar is 20 litres.
2. Only delivered jars are billed. If the customer paid before, the difference becomes credit.
3. History is never erased. A wrong count or payment is fixed with an adjustment showing who, when and why.
4. One vendor can never see another vendor's data.
5. The customer sees the price, deposit and cancel rules before agreeing.
6. **A changed setting works only from now on.** Old bills do not change. A confirmed big order keeps the rules it was agreed with. An active plan keeps its price until the notice time is over.
7. Big orders always need the 4-digit code, because the money is large.

## Statuses (use these exact names)

- **Vendor account**: Applied or Invited → Active → Suspended → Active, or Closed. A refused application is Closed with a reason.
- **Plan**: Pending approval → Active → Paused → Active, or Ended. A refused plan is Ended with a reason.
- **Big order**: Requested → Quoted → Confirmed → Completed, or Declined / Expired / Cancelled. If the advance is 0%, it is Confirmed when the customer accepts.
- **Delivery**: Scheduled → Out for delivery → Delivered / Partly delivered / Failed. Before it goes out it can also be Skipped or Cancelled. If it is stopped after going out, it is Failed with the reason "Vendor stopped it".
- **Empty pickup** (a visit only to collect empties, for example after an event or when a plan ends): Scheduled → Out for pickup → Collected / Partly collected / Failed, or Cancelled
- **Payment**: Being checked → Confirmed / Not found. Cash is Confirmed when the rider or vendor enters it.
- **Refund**: Recorded → Received / Not received (the customer answers)
- **Extra order** (a few jars once): Requested → Accepted, and it becomes a Delivery / Declined
- **Bill**: Unpaid → Part paid → Paid, or Overdue. Pay-at-each-delivery makes a small bill for that delivery.

## Rules everyone follows

- **Every delivery saves two numbers:** full jars given and empty jars taken.
- **Lists do not go out before the last time to change has passed.**
- **Failed delivery:** the rider picks a reason; the vendor reschedules or cancels. It is not billed. Rescheduling makes a new delivery linked to the old one; the old one stays Failed.
- **Big order:** it is not Completed until all jars are delivered, the money is settled, and the empties are back or charged.
- **Cash:** cash a rider collects is owed by that rider until the vendor confirms the end-of-day handover.
- **UPI paid to the vendor** is "Being checked" until the vendor confirms it. The app cannot know by itself that it arrived.
- **Code:** each delivery that needs a code has its own. If a code is needed and nobody is home, the customer reads it out by phone. No code, no leaving.
- **Big order deposit** is separate from the advance, and is paid before unloading.
- **Empty pickup** is counted with the customer or contact person, who is told the number.
- **End of a plan:** the last bill comes that day. Unused prepaid money and the deposit are returned.
- **Vendor suspended or closed:** customers keep their history and see what the vendor owes them. We cannot refund it, because we never hold the money.
- **Refunds** are paid by the vendor to the customer outside the app. The app records them.
- Money is stored in whole paise. Dates and times are India time (IST).

## Shared records

Vendor, Vendor settings (with change history), User (customer / vendor / rider / platform admin), Vendor membership (which user belongs to which vendor), Address, Customer terms (own price and pay time), Vehicle, Plan, Extra order, Big order, Quote, Delivery, Empty pickup, Jar movement, Trip load, Bill, Payment, Refund, Deposit entry, Cost entry, Adjustment, Cash handover, Dispute, Notification.

## Who hands what to whom

| From | To | What |
|---|---|---|
| Website | Platform | Vendor sign-up request |
| Platform | Vendor | Account, starting settings, support |
| Customer | Vendor | Plan request, big order request, skip/pause, dispute, payment |
| Vendor | Customer | Approval, quote, bill, dispute decision, price notice |
| Vendor | Rider | The day's list in order, load count, money to collect, empties to collect |
| Rider | Vendor | Full jars given, empties taken, failures, cash, leftover and broken jars |
| Rider | Customer | On-the-way alert, delivery confirmation |
