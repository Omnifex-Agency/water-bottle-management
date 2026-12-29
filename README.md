<p align="center">
  <img src="docs/screens/hero.png" alt="Every water jar, counted. Customer, vendor and rider apps for 20 litre jar suppliers in India." width="100%">
</p>

# Water Bottle Management

A platform for people who supply 20 litre water jars in India. Each vendor gets three apps (customer, vendor and rider), and one website to download them.

The jar size is fixed. **The vendor decides almost everything else:** price, payment time, deposit, delivery days and rules.

A vendor can sell two kinds of jar: the **normal jar** and the **cold jar** (a thick insulated jar). Each has its own count, price, deposit and lost jar charge.

> **Status:** the first version is built and tested on a computer. It is not live yet. The code is in [app](app/README.md). The pictures below are the first sample screens, so the real apps look a little different. All names and numbers in them are made up.

Tap any picture to see it bigger.

**Go to:** [Customer app](#customer-app) · [Vendor app](#vendor-app) · [Rider app](#rider-app) · [How it works](#how-it-works) · [Vendor settings](#what-the-vendor-can-change) · [Build order](#build-order) · [All documents](#all-documents)

## Two kinds of orders

| Monthly customers | One-time big orders |
|---|---|
| Regular jars on chosen days | Many jars once, for a wedding, event or function |
| A board to skip, pause or change deliveries | A quote with price, deposit and cancel rules |
| One clear bill, with every jar counted | An advance, delivery with a code, then empty jars collected |

## Customer app

The customer sees the next delivery, the jars they hold, their deposit and their bill.

<table>
  <tr>
    <td align="center" valign="top" width="33%"><img src="docs/screens/customer-board.png" alt="Customer board: next delivery of 2 jars with skip, change and pause buttons" width="260"><br><b>My board</b><br>Skip, change or pause</td>
    <td align="center" valign="top" width="33%"><img src="docs/screens/customer-change.png" alt="Changing the next delivery to 6 jars, with a button to ask the vendor" width="260"><br><b>Change the jars</b><br>A big change needs the vendor's OK</td>
    <td align="center" valign="top" width="33%"><img src="docs/screens/customer-board-hindi.png" alt="The same customer board in Hindi" width="260"><br><b>In Hindi</b><br>One tap to switch</td>
  </tr>
  <tr>
    <td align="center" valign="top"><img src="docs/screens/customer-pay.png" alt="December bill of 520 rupees with the vendor's UPI details" width="260"><br><b>Pay the bill</b><br>Money goes straight to the vendor</td>
    <td align="center" valign="top"><img src="docs/screens/customer-paid.png" alt="Payment marked as being checked by the vendor" width="260"><br><b>Being checked</b><br>The vendor confirms each UPI payment</td>
    <td align="center" valign="top"><img src="docs/screens/customer-event.png" alt="Quote for 100 jars with deposit, advance and refund steps" width="260"><br><b>Event quote</b><br>Refund rules shown before paying</td>
  </tr>
</table>

The customer app is optional. A customer without it still gets full service: the vendor enters their changes and sends bills from the vendor's own WhatsApp.

## Vendor app

The vendor runs the whole business here, and sees the main numbers first.

<table>
  <tr>
    <td align="center" valign="top" width="50%"><img src="docs/screens/vendor-today.png" alt="Vendor board for today: 41 of 58 jars delivered, and a list of things that need the vendor" width="300"><br><b>Today</b><br>Deliveries, money, and what needs you</td>
    <td align="center" valign="top" width="50%"><img src="docs/screens/vendor-month.png" alt="Vendor board for the month with ten KPIs" width="300"><br><b>This month</b><br>The main KPIs on one screen</td>
  </tr>
  <tr>
    <td align="center" valign="top"><img src="docs/screens/vendor-price.png" alt="Changing the price from 20 to 22 rupees, showing which customers are affected" width="300"><br><b>Change the price</b><br>See who it affects before saving</td>
    <td align="center" valign="top"><img src="docs/screens/vendor-order.png" alt="Event order for 80 jars: 54 free and 26 short" width="300"><br><b>Big order</b><br>Know if you have enough jars before you quote</td>
  </tr>
</table>

### The KPIs

| KPI | What it tells the vendor | Look closer when |
|---|---|---|
| Jars delivered | How much water went out | It is lower than last month |
| Sales | Value of the jars delivered | Jars go up but sales go down |
| Collected against due | How much of the billed money came in | Below 90% |
| Overdue money | Money that is late | Above 10% of the month's sales |
| Jars with customers | How many jars are outside | It rises but customers do not |
| Jars lost | Lost, broken and missing jars | Above 2% |
| Delivery success | Stops that went as planned | Below 95% |
| Customers gained and lost | If the business is growing | More leave than join |
| Rider performance | How each rider is doing | One rider is much worse than the others |
| Profit per jar | What is left after costs | It is falling or below zero |

These limits are starting values, and the vendor can change them. [How each KPI is counted](docs/plan/02-vendor.md#2-the-vendor-board-and-kpis)

## Rider app

Big buttons, few words, and it works without network.

<table>
  <tr>
    <td align="center" valign="top" width="33%"><img src="docs/screens/rider-stops.png" alt="Rider's trip: full and empty jars on the vehicle, cash, and the next stop" width="260"><br><b>My stops</b><br>Jars, cash and the next address</td>
    <td align="center" valign="top" width="33%"><img src="docs/screens/rider-door.png" alt="At the door: full jars given, empty jars taken, and money to collect" width="260"><br><b>At the door</b><br>Two counts at every stop</td>
    <td align="center" valign="top" width="33%"><img src="docs/screens/rider-door-hindi.png" alt="The same stop screen in Hindi" width="260"><br><b>In Hindi</b><br>Same buttons, same places</td>
  </tr>
  <tr>
    <td align="center" valign="top"><img src="docs/screens/rider-problem.png" alt="Problem reasons such as nobody home, refused and wrong address" width="260"><br><b>Problem at a stop</b><br>Pick a reason. The customer is not charged</td>
    <td align="center" valign="top"><img src="docs/screens/rider-saved.png" alt="Delivery saved on the phone until the network is back" width="260"><br><b>Saved offline</b><br>It sends by itself later</td>
    <td align="center" valign="top"><img src="docs/screens/rider-count.png" alt="End of day count showing 2 jars missing and 640 rupees cash to give" width="260"><br><b>End of day</b><br>Missing jars show at once</td>
  </tr>
</table>

A **solid blue jar** means full. An **outlined jar** means empty. It is the same in all three apps.

## How it works

![The website gives the three apps. The customer app sends plans, skips, orders and disputes to the vendor app, which sends back approvals, quotes and bills. The vendor app sends stops, the jar load and cash due to the rider app, which sends back jars given, empties and cash.](docs/screens/flow-parts.png)

### A monthly customer

![Eight steps: customer joins, vendor approves, customer skips or changes, vendor gives stops to the rider, rider loads and delivers, rider saves full jars given and empties taken, vendor checks jars and cash, customer pays only for the jars delivered.](docs/screens/flow-monthly.png)

This is the "pay after the month" choice. The vendor can also choose payment before the month or at each delivery.

### A one-time big order

![Eight steps: customer sends the request, vendor checks jars, vendor sends a quote, customer pays the advance, customer pays the balance and deposit before unloading, rider delivers with a code, rider collects empties, vendor returns the deposit less any lost jars.](docs/screens/flow-event.png)

The vendor can change the advance, the deposit and the time of the balance payment.

### Every jar is counted

> **Jars with a customer** = opening jars + full jars given − empties returned − jars marked lost

## What the vendor can change

| Money | Delivery | Big orders |
|---|---|---|
| Price per jar, also for one customer | Delivery days and time slots | Smallest size |
| Pay after the month, before it, or at each delivery | Last time to skip or change | Advance, from 0% to 100% |
| UPI, cash or bank transfer | When a change needs the vendor's OK | When the balance is paid |
| Deposit per jar, or none | Proof: count, photo or code | How long a quote is valid |
| Lost or broken jar charge | Leave jars if nobody is home | Refund steps for a cancelled order |
| Extra charge for upper floors | Extra jars once | |

Every setting except the price starts with a normal value, so setup is short. [See all settings](docs/plan/00-shared-basics.md#vendor-settings)

**Some rules stay the same for every vendor**, to keep it fair:

- Only delivered jars are billed.
- Old bills never change when the price changes.
- History is never erased. A mistake is fixed with a new entry that shows who, when and why.
- One vendor can never see another vendor's data.
- The platform never holds the customer's money.

## Build order

1. **Base:** server, logins, vendor settings
2. **Vendor and rider apps:** customers, plans, daily list, offline delivery
3. **Money and KPIs:** bills, payments, deposits, KPI board
4. **Trial** with 2 or 3 real vendors
5. **Customer app**
6. **Big orders**
7. **Website and Play Store**

Tools used: three web apps that install on Android and iPhone from the website, one Cloudflare server and one database. See [what changed from the plan](app/README.md#what-changed-from-the-plan).

## All documents

| Document | What is inside |
|---|---|
| [The full plan](docs/plan/README.md) | Everything together, with risks and open questions |
| [Shared rules](docs/plan/00-shared-basics.md) | Vendor settings, statuses and rules for all apps |
| [Customer app](docs/plan/01-customer.md) | Board, joining, paying and events |
| [Vendor app](docs/plan/02-vendor.md) | KPIs, settings, jars, money and big orders |
| [Rider app](docs/plan/03-rider.md) | Stops, offline work, loads and handover |
| [Website and admin panel](docs/plan/04-website-and-admin.md) | Downloads, vendor sign-up and our control page |
| [Research: Indian water apps](docs/research/india-water-apps.md) | Similar products in India |
| [Research: water software in other countries](docs/research/global-water-software.md) | How bigger systems do it |
| [Research: milk and subscription apps](docs/research/india-subscription-apps.md) | What daily delivery apps teach us |
| [Screen files](docs/screens/) | The pictures and their design files |
