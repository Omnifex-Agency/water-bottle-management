# Customer app plan

This follows `00-shared-basics.md`. **(our call)** means we chose it while planning; it can change. Names in *italics* are vendor settings. The vendor sets them, so no value is fixed.

**Examples use ₹20 per jar and ₹150 deposit per jar.** They are only examples.

## 1. Who the customers are

| | Monthly customer | Big order customer |
|---|---|---|
| Who | Homes, shops, offices | People with an event |
| Main worry | "Is my jar count and bill right?" | "Will water come on time? Will I get my deposit back?" |
| Needs | Skip, pause, change, see jars and bill | Clear quote, on-time jars, empties collected |

**The app is optional.** A customer without it can still have a plan. The vendor enters skips and changes for them, and sends bills and delivery messages by WhatsApp from the vendor's own phone.

## 2. The monthly management board

```
+--------------------------------------+
| [logo] ABC Water  v      Tue 12 Jan  |
| Plan: ACTIVE     2 jars, Mon Wed Fri |
+--------------------------------------+
| JARS I AM HOLDING                  2 |
| Deposit held                  Rs 300 |
+--------------------------------------+
| NEXT DELIVERY       Wed 13 Jan, 7-9  |
| 2 jars       Keep 2 empties ready    |
| You can change this until 8 pm today |
| [ Skip ]   [ Change ]   [ Pause ]    |
+--------------------------------------+
| THIS MONTH           Given   Empties |
| Fri 1                    2         2 |
| Mon 4  Skipped           -         - |
| Wed 6                    2         2 |
| Fri 8                    2         2 |
| Mon 11                   2         2 |
| [ Count wrong? ]                     |
+--------------------------------------+
| MONEY   (see the table below)        |
+--------------------------------------+
| [ Extra jars ] [ Event ]   [ Help ]  |
+--------------------------------------+
```

- **Vendor name:** tap to switch vendor. Each vendor has a separate board. Jars and money never mix.
- **Jars I am holding:** tap to see every jar given and returned.
- **Extra jars:** ask for a few jars once, if the vendor allows it. The vendor says yes or no.
- **Next delivery:** the change time comes from *Last time to skip or change*. After it, the buttons lock and show "Call vendor".

**The money area follows *When monthly customers pay***

| Choice | What the customer sees |
|---|---|
| After the month | "January so far: 8 jars, ₹160. December bill: 26 jars, ₹520, **Paid**." |
| Before the month | "January paid: 26 jars, ₹520. Used: 8 jars, ₹160. Skipped: 2 jars, ₹40 credit for the next bill." |
| At each delivery | "Pay on Wed 13 Jan: 2 jars, ₹40. Old unpaid bills: ₹0." |

**When a setting is off or different, the screen changes**

| Setting | What changes |
|---|---|
| *Deposit per jar*: none | All deposit lines disappear. The jar count stays. |
| *Proof of delivery*: count only | No code or photo. The customer sees the count at once. If a code is needed, the board shows it. |
| *Leave jars if nobody is home*: not allowed | The app says "Someone must be home". |
| *Payment ways* | Only the chosen ways are shown. |
| *Change that needs vendor's OK* | The button says "Ask vendor", and the change waits. |
| *New plan request*: accept by itself | The plan becomes **Active** at once. |
| *Lost or broken jar charge*, *Extra charge for upper floors* | If on, each is a separate line. If none, no line. |

## 3. Flows

**A. First use**
1. Open the website, or the vendor's link or QR. Tap "Get app" to go to the Play Store. The vendor's page also shows the vendor's code.
2. Choose English or Hindi. Log in with mobile number and OTP.
3. If a vendor already added this number, that vendor appears. Tap "Yes, this is my vendor" (our call).
4. If not, type the code, scan the QR or open the link again. There is no vendor search.
5. See the vendor's price, deposit and main rules. Then agree.

For a second vendor, tap the vendor name, then "Add vendor".

**B. Start a plan**
1. Add address, landmark, floor, and lift yes/no. Choose if jars may be left when nobody is home.
2. Pick jars, days, time slot and start date. See the estimate and deposit.
3. Send. The plan is **Pending approval**, then **Active**. If refused, it is **Ended** with a reason.

**C. Skip, change or pause**
- **Skip** one delivery, or **change** the jars for one delivery or all future ones.
- **Pause** between two dates. The plan becomes **Active** again by itself (our call).

**D. Pay**
1. A bill arrives on the vendor's *Bill date*, or after each delivery.
2. Pay in one of the vendor's *Payment ways*. Part payment is allowed (our call).
3. Cash given to the rider shows at once. UPI and bank transfer show **"being checked"** until the vendor confirms.

**E. Dispute a count**
1. Tap "Count wrong?" or "Not delivered" within *Days to dispute a count*. Full jars and empties can both be disputed.
2. The vendor accepts or refuses, with a reason. An adjustment fixes the count. The old number stays visible.

**F. Big order**

Example: 100 jars, 50% advance.
1. Send date, place, jars and a contact person. **Requested**.
2. The vendor sends a quote: water ₹2,000, deposit ₹15,000, any extra charges, delivery times, empties pickup date and cancel rules. **Quoted**.
3. Accept and pay the ₹1,000 advance. **Confirmed**.
4. Pay the ₹1,000 balance as set in *Big order balance*. Pay the deposit before unloading (our call).
5. The contact person counts the jars and gives the 4-digit code.
6. After the event, the rider and contact person count the empties. Example: 98 come back, 2 are lost. The lost jar charge is ₹150 each, so ₹300. The customer gets ₹14,700 back.
7. When jars and money are both settled, the order is **Completed**.

**G. End a plan**
1. Tap "End plan" and pick the last day. Later deliveries become **Cancelled**.
2. The last bill comes on that day (our call). Example: 8 jars, ₹160. Unused prepaid money is returned.
3. An empty pickup is booked. Example: 2 jars go back, so the ₹300 deposit is returned.
4. The vendor records each refund. The customer taps "Received" or "Not received" (our call).
5. The board stays open until jars and deposit are both zero.

**H. The vendor changes the price or a rule**
1. The customer gets a message with the old price, new price and start date. Example: ₹20 to ₹22.
2. The old price stays until *Notice before a price change* is over.
3. The customer can end the plan before that date, with no penalty (our call).
4. A month already paid keeps its old price. Old bills and confirmed big orders do not change.
5. Deposit, lost jar and floor charges get the same notice. Other rule changes send a message. A "Vendor rules" page shows all changes (our call).

### UPI: what the app can and cannot do (checked 28 December 2026)

Money goes straight to the vendor's own UPI. We never hold it.

**What cannot happen by itself**
- **The app cannot know that a UPI payment arrived.** The customer taps "I have paid" and adds the UPI reference number. The vendor checks their bank and confirms.
- **The app cannot promise a one-tap "Pay" button.** NPCI does not allow an app to open a UPI app for payment to a personal UPI ID, or to an "offline non-verified" shop (rule 7.9). Most small vendors are likely one of these. [NPCI circular, September 2026](https://www.npci.org.in/uploads/UPI_Consolidated_Circular_f9c023a0ef.pdf)
- **No automatic monthly payment (Autopay).** The vendor must first join a bank or payment company as a merchant.

**What we do instead (our call):** show the vendor's name, UPI ID with a Copy button, amount and QR. At the door, the customer can scan the vendor's printed QR.

**Good to know**
- Paying from a saved QR picture was limited to ₹2,000 for non-verified shops in [2025 news](https://www.outlookmoney.com/banking/npci-bars-qr-share-pay-for-international-upi-transactions-for-p2m-payments). We could not confirm today's limit. Copying the UPI ID is safer.
- UPI is [free for customers](https://www.npci.org.in/uploads/FA_Qs_Merchant_Discount_Rate_MDR_on_Select_UPI_P2_M_Transactions_58dba1d39e.pdf). A vendor must not add a UPI fee.

## 4. Screens

**First version**
- Login, join vendor, switch vendor
- Monthly board, calendar, start/change/pause/end plan
- Jars and deposit history
- Bills, payments, receipts, refunds, disputes
- Big order, from request to empties
- Vendor rules, messages, help
- Delete my account ([Google Play requires it](https://support.google.com/googleplay/android-developer/answer/13327111))

**Later:** several addresses, repeat an old order, Autopay, iPhone.

## 5. Rules and edge cases

| Case | What happens |
|---|---|
| Nobody home | Jars are left if vendor and customer both allow it. If a code is needed, the customer reads it out by phone (our call). If jars are not left: **Failed**, not billed. |
| Nobody home, pay at each delivery | If jars are left, the small bill stays **Unpaid** and shows on the board. |
| Fewer jars arrive | **Partly delivered**. Only the real count is billed. Prepaid money becomes credit. |
| No empties ready | Full jars still come. The balance goes up. The app warns at the vendor's limit. |
| Jar lost or broken | The vendor records it. The customer sees any charge and can dispute it (our call). |
| Plan quantity goes up | The app shows any extra deposit before the customer agrees (our call). |
| Paying before the month, but not paid yet | Jars come until the due date, or not at all. The vendor's setting decides. |
| Bill unpaid | **Overdue** after the due date. Then *Unpaid bill* decides. |
| Big order cancelled | *Big order cancel refund* applies, as shown in the accepted quote. If the vendor cancels, all money is returned (our call). |
| Vendor suspended or closed | The app says so. History, jars and deposit stay visible (our call). We cannot refund; we never hold the money. |

## 6. Notifications

Sent as phone notifications. SMS is only for the OTP (our call).

- Plan approved, refused, paused or ended
- Rider on the way; delivered with both counts; failed with reason
- Bill ready, due soon or overdue; payment confirmed or not found
- Price or rule change; dispute decided
- Quote ready or ending soon; empties pickup date; refund recorded

## 7. What we need from the others

- **Vendor app:** price and rules set before customers join; code, link and QR; fast UPI checks; a reason for every refusal; refunds recorded.
- **Rider app:** jars and empties entered at the door; cash entered at once; the "nobody home" choice followed.
- **Website:** Play Store button, joining steps, account deletion page.

## 8. Acceptance checks

1. A customer added by a vendor sees that vendor after OTP, with no code.
2. A phone with two vendors shows two boards. Jars and bills do not mix.
3. The board changes correctly for all three choices of *When monthly customers pay*.
4. With *Deposit per jar* set to none, no screen shows a deposit.
5. If the vendor sets the change time to 6 pm, Skip works at 5:59 pm and not at 6:00 pm.
6. Holding 2 jars, getting 2 and returning 1 shows 3.
7. A failed delivery adds ₹0. In a prepaid month, skipping 2 jars gives ₹40 credit.
8. A UPI payment stays "being checked" until the vendor confirms it.
9. A price change today does not change an old bill, or an active plan before the notice ends.
10. A big order with 2 jars still missing and not charged cannot be **Completed**.
11. After a plan ends, the board stays until jars and deposit are zero.
12. Every screen works in English and Hindi.
13. A customer without the app can have a plan, a skip, a bill and a paid receipt.
