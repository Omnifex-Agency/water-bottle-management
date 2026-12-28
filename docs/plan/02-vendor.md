# Vendor app plan

This follows `00-shared-basics.md`. **(our call)** means we chose it while planning; it can change. Names in *italics* are vendor settings. "Godown" means the vendor's store room.

**All prices and numbers in examples are invented.**

## 1. First setup

We approve the account and it becomes **Active**. The vendor logs in with OTP. The app asks only five things **(our call)**:

1. Is your business name correct?
2. What is your price per jar?
3. What is your UPI ID? (Skip: customers pay cash for now)
4. Do you fill your own jars, buy filled jars, or both?
5. How many full and empty jars are in your godown now? (Skip: count later)

Every other setting uses its starting value. A "Finish later" list shows the rest: logo, deposit, lost jar charge, days.

**Add customers.** Pick a phone contact or type a number. Enter address, jars per delivery and days. Three more boxes matter for old customers:
- **Jars they have now.** This is their opening jar balance.
- **Money they owe now.** This is their old due.
- **Deposit held now**, if any.

The customer sees these numbers in the customer app and can say they are wrong **(our call)**.

**Customers without the app:** the vendor enters skips and changes for them. Bills and delivery messages are shared from the vendor's own WhatsApp.

**Add riders.** Type the rider's number. The rider installs the rider app and taps Join.

**One person does everything:** turn on "I deliver too". Your number is added as a rider. You use both apps on one phone. Closing the day is one short self-check.

**First delivery:** open Tomorrow, choose a rider, send the list.

## 2. The vendor board and KPIs

```
+-----------------------------------------------+
| ABC Water          [ TODAY ]   [ THIS MONTH ] |
+-----------------------------------------------+
| Jars delivered   41 of 58   | Failed stops  2 |
| Money collected  Rs 1,240   | Empties back 39 |
| (water only)                | of 41           |
+-----------------------------------------------+
| RIGHT NOW                                     |
| Overdue Rs 2,800      Jars with customers 252 |
| Cash with riders Rs 640      Free jars 27     |
+-----------------------------------------------+
| NEEDS YOU                                     |
| 2 plans | 1 big order | 3 UPI to check        |
| 1 dispute | 4 customers hold too many jars    |
+-----------------------------------------------+
| RIDERS   Raju 14/20 done    Amit 9/12 done    |
+-----------------------------------------------+
| Tomorrow | Customers | Jars | Money | More    |
+-----------------------------------------------+
```

Tap any number to see the customers or stops behind it. Red means bad. The vendor can change the red limits **(our call)**.

### Every day

| KPI | How it is counted | Bad sign, and what to do |
|---|---|---|
| **Jars delivered** | Full jars given today, of jars planned today | Far below plan by evening: call the rider |
| **Money collected** | Confirmed payments today for water. Payments "being checked" are not counted | Low on a pay-at-delivery day: check who did not pay |
| **Empties back** | Empty jars taken ÷ full jars given | Below 90%: jars are staying outside. Call those customers |
| **Failed stops** | Deliveries that became Failed today | Any: read the reason, then reschedule or cancel |

### Every month

The month is a calendar month. "Now" means at this moment. Bad limits are **(our call)**.

| KPI | How it is counted | Bad sign, and what to do |
|---|---|---|
| **Jars delivered** | All full jars given in the month | Lower than last month: check lost customers and paused plans |
| **Sales** | Full jars given × the price agreed for each, plus floor charges, plus or minus adjustments. It counts when jars are delivered, not when paid | Jars up but sales down: too many low customer prices |
| **Collected against due** | Of bills with a due date in this month: amount paid ÷ total of those bills | Below 90%: remind, visit, or change that customer to pay at each delivery |
| **Overdue money** (now) | Unpaid part of all Overdue bills. Also shown by age: up to 30 days, 31–60, over 60 | Above 10% of the month's sales: call the oldest first |
| **Jars with customers** (now) | Add every customer's jar balance. Also ÷ active customers | Rising, but active customers are not: book empty pickups |
| **Jars lost** | Jars charged as lost + written off + broken + missing at handover, ÷ all jars owned on the 1st | Above 2%: find where. Check that rider or customer. Set a deposit |
| **Delivery success** | Delivered ÷ (Delivered + Partly delivered + Failed). Skipped and Cancelled are left out | Below 95%: read the top reason. Change time slot or load |
| **Customers gained and lost** | Active = has an Active plan. Gained = first plan started, or came back. Lost = last plan Ended | Lost is more than gained: call them and ask why |
| **Rider performance** | For each rider: stops done, success, empties back, cash short, counts corrected after a dispute | One rider is much worse: check the route first, then talk |
| **Profit per jar** | (Sales − costs entered) ÷ jars delivered. Costs: filling or buying water, rider pay, fuel, rent, new jars | Below zero or falling: raise the price or cut a cost |

**Profit per jar stays hidden until the vendor enters costs.** It is a guide before tax.

**Four kinds of money never mix:** sales, money collected, deposits held, and lost jar charges. A deposit is the customer's money. It is never sales or profit.

## 3. Settings

Settings are in **More → Settings**, in five groups: Price and payment, Deliveries, Jars and deposits, Big orders, Messages. Each line shows today's value and a short explanation.

**To change one:**
1. Tap it and choose the new value.
2. See who is affected before saving:

```
Price per jar:  Rs 20  ->  Rs 22
118 customers   new price from 13 Jan (15 days' notice)
 10 customers   have their own price. No change
  1 confirmed big order. No change
Old bills: no change
        [ Cancel ]    [ Save and tell customers ]
```
3. Save. The history keeps who, when, old value and new value.

| Setting changed | Active plans | Bills | Big orders |
|---|---|---|---|
| Price per jar | New price after the notice. Each delivery uses the price of its day. A month already paid keeps its old price | Sent bills stay | Confirmed ones stay. New quotes use the new price |
| When customers pay, bill date | Starts with the next bill period **(our call)** | No delivery is billed twice | No change |
| Deposit per jar | After the notice, only for new jars. Deposits already held stay **(our call)** | No change | Only new quotes |
| Lost jar charge | After the notice, only for jars lost from then on | No change | Only new quotes |
| Last time to skip | From the next list not yet closed **(our call)** | No change | No change |
| Advance, balance, refund steps | No change | No change | Only new quotes |

One customer can have a different price and pay time. Set it on the customer's page.

## 4. The day

1. **Evening:** *Last time to skip or change* passes. Open Tomorrow. Check full jars against the need.
2. Give stops to riders. Keep each load inside the vehicle's limit.
3. **Morning:** vendor and rider count the full jars. If both counts match, the trip starts.
4. **During the day:** answer "Needs you". Check UPI payments in the bank, then confirm.
5. **Close the day:** every stop is Delivered, Partly delivered or Failed. Count cash and all jars for each rider.
6. Jars that should come back = full loaded + jars taken from customers − full given. Save any gap with a reason.
7. Cash that is short stays owed by the rider.
8. Decide on broken jars and other-brand jars. Enter jars filled or bought today.

**No rider app that day?** The vendor can enter the whole day in one screen: tap "All as planned", then change only the stops that were different **(our call)**. If a rider did not hand over, that day stays in a "Not closed" list until the vendor closes it.

## 5. Jars

**All jars I own = full + empty + with riders + with customers + at the filling plant.** Broken and lost jars leave this total, but stay in the history.

| Event | Full | Empty | With riders | With customers |
|---|---|---|---|---|
| Fill own jars | + | − | | |
| Buy filled: send empties, get full ones back | + | − | | |
| Load a trip | − | | + | |
| Deliver a full jar | | | − | + |
| Take an empty | | | + | − |
| Handover | + | + | − | |
| Broken or lost | Leaves the place where it was | | | |

New jars bought are added. Other-brand jars are counted apart.

**Too many jars at one customer:** the board warns at the vendor's limit. Call, or book a pickup.

**Lost jar:** the vendor marks it lost. The jar balance goes down. The customer sees the charge and can dispute it. If the charge is "none", the jar is **written off** at ₹0, and still counts in the Jars lost KPI **(our call)**. If the jar is found later, an adjustment fixes it.

### Big orders must not starve monthly customers

A big order needs two things: **water** and **jars**. The app checks both before a quote **(our call)**:

- **Free jars** = full + empty in godown − 2 days of monthly need − jars promised to other big orders.
- **Spare filling** = jars you can fill or buy in a day − one day of monthly need.

Example: 170 jars in godown. Monthly need is 58 a day, so keep 116. **Free jars: 54.** You can fill 100 a day, so spare filling is 42 a day. An order for 50 jars is safe, if filling starts 2 days before. An order for 80 is short by 26 jars.

If short, the app says how many jars to buy or borrow. The vendor may still quote, but must write a reason to confirm. Jars stay busy until the empties come back.

## 6. Flows

### Approve a monthly plan
Check address, floor, days and jars. Approve, and the plan is **Active**. Refuse with a reason, and it is **Ended**. Any deposit is collected with the first jars **(our call)**.

### Billing
| Choice | How it works |
|---|---|
| After the month | On the bill date, the app bills jars delivered since the last bill. If the plan ends, the last bill comes that day |
| Before the month | The app bills planned jars. Jars not delivered become credit. Extra jars go on the next bill |
| At each delivery | A small bill is made from the jars given. It is due that day **(our call)** |

1. The app prepares the bills. The vendor looks at the marked ones: disputes, credits, big changes.
2. Press Send all. Bills are **Unpaid**.
3. Payments make them **Part paid** or **Paid**. After the due date, any unpaid part makes the bill **Overdue**.
4. Reminders go 2 days before the due date and 1 day after **(our call)**.
5. Then *Unpaid bill* decides: only remind, ask the vendor, or pause.

### Dispute
Look at the rider's two counts, the proof and the handover. Accept or refuse, with a reason. An adjustment fixes the jars, the bill, or both.

### Deposits
1. A deposit is saved when paid, for a number of jars.
2. When a plan ends, an Empty pickup is booked.
3. Refund = deposit − lost jar charges. An unpaid water bill is taken from it only if the customer agrees **(our call)**.
4. The vendor pays the refund and records it.

### Big order
1. **Requested.** The app shows free jars and spare filling.
2. Send a quote: price, deposit, delivery times, pickup date, lost jar charge, cancel rule. **Quoted**.
3. The customer accepts and pays the advance. **Confirmed**. Jars are kept aside.
4. Split it into trips. Take the balance as set in *Big order balance*.
5. The contact counts and gives the 4-digit code.
6. Book the **Empty pickup** in the same step, so nobody forgets it.
7. Count empties. Charge or write off missing jars. Settle money. **Completed**.

## 7. Money example: one month

**Customer A**, after the month, ₹20 per jar, 2 jars, 13 planned deliveries.

| | Jars |
|---|---|
| Planned | 26 |
| 1 skipped, 1 failed | −4 |
| 1 partly delivered (1 short) | −1 |
| **Billed: 21 × ₹20 = ₹420** | **21** |

Jars: had 2, got 21, gave back 20. Now holds **3**. Deposit held is ₹200, shown apart.

**Big order**, 50 jars at ₹25 = ₹1,250. Lost jar charge is ₹150.

| Step | Money |
|---|---|
| Advance 50% + balance before unloading | ₹625 + ₹625 = ₹1,250 paid |
| 48 delivered: 48 × ₹25 | ₹1,200 water. Credit ₹50 |
| 46 empties back, 2 lost: 2 × ₹150 | ₹300 charge |
| Customer still pays | ₹300 − ₹50 = **₹250** |

**The whole business in January.** Monthly customers got 1,500 jars at ₹20, including Customer A.

| KPI | Working | Value |
|---|---|---|
| Jars delivered | 1,500 + 48 | **1,548** |
| Sales | ₹30,000 + ₹1,200 | **₹31,200** |
| Collected against due | December bills: ₹25,200 of ₹28,000. Big order: ₹1,200 of ₹1,200. So ₹26,400 ÷ ₹29,200 | **90%** |
| Overdue money | ₹28,000 − ₹25,200 | **₹2,800** (9% of sales) |
| Jars with customers | 230 + 1,548 − 1,524 empties − 2 lost | **252** |
| Jars lost | 2 at the event + 3 broken = 5 of 400 owned | **1.25%** |
| Delivery success | 739 of 770 stops (8 partly, 23 failed) | **96%** |
| Customers | 125 + 5 gained − 2 lost | **128** |
| Profit per jar | Costs entered ₹23,460. (₹31,200 − ₹23,460) ÷ 1,548 | **₹5** |

Money collected for water: **₹26,400**. Kept apart: ₹300 lost jar charges, ₹1,000 deposits taken, ₹200 deposits returned. Sales are higher than money collected because January's monthly bills go out on 1 February.

**What the vendor learns:** collection and overdue money are close to the red line. Call the December customers first.

## 8. Screens

| First version | Later |
|---|---|
| Setup, board, KPIs for today and month | KPI trends over a year |
| Customers: add, import from Excel, own price, jars, dues | Read a photo of the old notebook |
| Tomorrow, assign riders, close the day | Saved routes |
| Jars: fill, buy, count, broken, lost | Separate login for a helper |
| Bills, payments, deposits, disputes | Automatic payment matching |
| Big order, quote, empty pickup | Repeat an event order |
| Riders, costs, settings with history | GST report |
| Join code and QR to print; download my data | iPhone |

## 9. Rules and edge cases

All **(our call)**, unless the basics already say it.

| Case | What happens |
|---|---|
| Full jars are short today | The app lists affected stops. Lower, move or cancel before the trip |
| Customer asks for a few jars once | Accept, and it becomes a Delivery. Or decline with a reason |
| Event is tomorrow | The vendor picks how many hours the quote is valid |
| Rider is absent | Mark absent. All stops move to another rider in one step |
| Customer changes after the cut-off | Only the vendor can change it, until the trip starts |
| UPI money not found | Mark "not found". The bill stays unpaid. The customer is told |
| Sealed branded jar has a printed MRP | The app asks for the MRP and warns if the price is higher |

## 10. What we need from the others

- **Customer app:** changes before the cut-off, UPI reference, floor and lift, refund "Received".
- **Rider app:** full given, empties taken, broken and other-brand jars, cash split into water, deposit and floor charge.
- **Website and admin:** approved account with business name and phone; starting settings; vendor page for the QR.

## 11. Acceptance checks

1. A new vendor who gives only name, price and "fill own jars" can add a customer and send a list.
2. A one-person vendor can deliver and close the day on one phone.
3. The section 7 data gives every KPI value in the section 7 table.
4. Taking a ₹200 deposit does not change Sales, Money collected or Profit.
5. A UPI payment "being checked" is not in Money collected until confirmed.
6. With no costs entered, Profit per jar is not shown.
7. Changing ₹20 to ₹22 shows who is affected before saving. Old bills and confirmed big orders do not change.
8. With 54 free jars, an 80-jar order shows "26 short" and needs a reason to confirm.
9. Marking 1 jar lost lowers that customer's jar balance by 1 and adds 1 to Jars lost, even at ₹0 charge.
10. A big order with uncounted empties cannot be Completed.
11. An old customer added with 3 jars and ₹100 due starts with a jar balance of 3 and ₹100 to pay.
12. A vendor can enter 50 planned stops from one screen, changing only 2 of them.
13. A vendor can never open another vendor's customer, even with a direct link.

## 12. Facts checked on 28 December 2026

**Every vendor should check tax and licence points with an accountant or food licence expert.** Rules can differ by state.

| Question | What we found | Source and date |
|---|---|---|
| GST, sealed 20 litre jar | **5%** since 22 Sep 2025. It was 12% before | [Government rate change list](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/sep/doc202594627601.pdf), Sep 2025; [West Bengal tax chart](https://comtax.wb.gov.in/GST/GST_PPU/CONSOLIDATED%20GST%20RATE%20CHART%20OF%20GOODS_20260416.pdf), updated to 31 Mar 2026. An [accountant article](https://cassgc.com/2026/11/01/gst-on-packaged-drinking-water/) of 1 Nov 2026 still says 5% |
| GST, unsealed or loose jar | **Not clear.** The tax list says nil for plain water not sold in a sealed container. But [Karnataka, reported Mar 2020](https://taxguru.in/goods-and-service-tax/gst-payable-supply-purified-water-public-empty-unsealed-cans.html) and [Andhra Pradesh, Mar 2021](https://www.gstcouncil.gov.in/sites/default/files/AAR/ap_aar_14_2021_20.03.2021_vcf.pdf) rulings taxed purified water sold open. They used the word "purified", which was [removed in July 2022](https://gstcouncil.gov.in/sites/default/files/2024-06/cir-179-08-2022-cgst.pdf). We found no newer ruling | Tax list: West Bengal chart above. Others: dates in the text |
| Licence: vendor who fills and seals jars | FSSAI needed. The FSSAI list shows Registration up to ₹1.5 crore yearly sales, State Licence up to ₹50 crore, Central above that. The manufacturer must also follow the water testing scheme from 1 Jan 2026 | [FSSAI business list](https://foscos.fssai.gov.in/assets/docs/Revised_2ndApril2026KindofBusinessEligibility.pdf), 1 Apr 2026; [FSSAI testing order](https://www.fssai.gov.in/upload/advisories/2025/12/6944f19f64122Scheme%20of%20Testing%20PDW%20MW.pdf), 17 Dec 2025 |
| Licence: vendor who only resells sealed jars | FSSAI needed, as retailer or distributor. Same sales limits | Same FSSAI list |
| BIS (ISI) mark | Not compulsory nationally since Oct 2024. **Uttar Pradesh is different:** Oct 2026 news says makers there need it again, old units by 31 Mar 2027. We did not see the order itself | FSSAI testing order above; [Bharat Speaks](https://bharatspeaks.com/up-fsda-mandates-bis-certification-packaged-drinking-water-safety-inspections/), 15 Oct 2026 |
| Are loose or chilled jars different? | An FSSAI letter says water sold **loose** is outside the food safety law. We found no rule that says a chilled 20 litre jar with a simple cap is "loose". States are getting stricter: Maharashtra's order covers 20 litre jar businesses | [FSSAI letter](https://foodsafetyworks.com/wp-content/uploads/2023/09/Sale-of-lose-water.pdf), 6 Sep 2023; [news on Maharashtra](https://khanlist.com/story/no-fssai-licence-no-sale-maharashtra-fda-tightens-bottled-1452fc47), 3 Dec 2026 |
| Refilling another brand's jar | Selling it as that brand is not allowed in Maharashtra | [NewsDrum](https://www.newsdrum.in/national/20-litre-drinking-water-jar-safety-fssai-rules-maharashtra-fda-12864846), 4 Dec 2026 |
| Printed MRP | A packed item cannot be sold above its printed MRP, rule 18(2). The rules leave out packs above 25 litres, so a sealed 20 litre jar looks covered. Loose water has no packed label, so the limit may not apply. This is our reading, not a ruling | [Packaged Commodities Rules](https://www.khaitanco.com/sites/default/files/2026-03/Legal%20Metrology%20%28Packaged%20Commodities%29%20Rules%202011.pdf), text as of 13 Feb 2026 |
| Jar price | Tamil Nadu shops: ₹30 to ₹35 in Mar 2026. Bisleri: ₹100. **We found no reliable source for ₹20** | [DT Next](https://www.dtnext.in/news/tamilnadu/20-litre-water-cans-to-get-costlier-in-tamil-nadu-check-how-much), 21 Mar 2026; [Bisleri page](https://www.bisleri.com/BIS-20LTR01-95.html), seen 28 Dec 2026 |
| Deposit | Bisleri: ₹150 per jar, refundable. We found no reliable figure for small local vendors | [Bisleri deposit page](https://www.bisleri.com/Bis-20LTRDeposit-Amount-Product.html), seen 28 Dec 2026 |

**Also ask the expert:** is GST due on a deposit that is kept, or on a lost jar charge? Can a floor charge be added on top of a printed MRP? We could not confirm either.
