# Rider app plan

This follows `00-shared-basics.md`. **(our call)** means we chose it; the owner can change it. Names in *italics* are vendor settings from that page. The vendor can change them, so the app must work with every choice.

## 1. First use and the rider's day

**First use**
1. The vendor adds the rider's phone number in the vendor app.
2. The rider opens the website and taps the rider app button. The Play Store page opens. Install.
3. Choose Hindi or English. Log in with mobile number and OTP.
4. The app shows "[Vendor name] added you as a rider". Tap **Join**. The board opens.
5. If no vendor added this number, the app says "Ask your vendor to add your number". It shows nothing else.

**One-person vendor:** they add their own number as a rider and use both apps on one phone. Handover becomes one short self-check, marked "self" (our call).

**When a rider leaves:** the vendor closes the last handover, then removes the rider. The app sends any waiting entries, deletes customer data from the phone, and locks. If the phone is offline, this happens when it next connects. To limit the risk, saved customer details are deleted from the phone the next day anyway, once all entries are sent (our call). Old deliveries keep the rider's name.

**The day:** open the list → count and load full jars → at each stop give full, take empty → reload if there is another trip → hand over cash and jars → vendor confirms.

| Condition | What we do (our call) |
|---|---|
| Cheap Android phone | Small app, small photos |
| Weak network | Every stop works without network |
| One hand free | Big buttons at the bottom, almost no typing |
| Sun glare | Dark text on white, large numbers |
| Low reading comfort | Icon on every button, full and empty jars in different colours and shapes |

The rider uses the app only when the vehicle is stopped.

## 2. The rider's board

```
+--------------------------------+
| Trip 1    3 of 9 done          |
| ! No network - 2 waiting       |
| FULL 11   EMPTY 4   BROKEN 0   |
| Cash with me: Rs 280           |
+--------------------------------+
| NEXT STOP (4)                  |
| Sharma ji, Flat 302, 3rd floor |
| Shanti Apts, near temple       |
| GIVE 2 full    TAKE 2 empty    |
| COLLECT Rs 40                  |
| [ CALL ]           [ MAP ]     |
+--------------------------------+
| 5  Gupta Store     3 full      |
| 6  EMPTY PICKUP    6 empty     |
+--------------------------------+
| [ PROBLEM ]     [ DELIVER ]    |
+--------------------------------+
```

- **Top:** progress, entries not yet sent, jars on the vehicle, cash held.
- **Next stop:** who, where, full to give, empties to take, money to collect. MAP opens the phone's map app.
- **List:** in the vendor's order. The rider can open any stop.
- **DELIVER / PROBLEM:** the two main actions. On a pickup, DELIVER changes to COLLECT.

## 3. Flows

**Start and load check**
1. Open the app at the depot, on a good network. The list, and the settings for it, save to the phone.
2. Count the full jars and type the number.
3. If it matches the vendor's load count, tap **Start trip**. Deliveries become Out for delivery. Customers get the on-the-way alert.
4. If it does not match, the vendor corrects the load first.

**Normal delivery**
1. Tap DELIVER. **Full given** and **Empties taken** show the expected numbers. Change with + and –.
2. Give proof and collect money, if the screen asks.
3. Tap **Done**. Status: Delivered, or Partly delivered if fewer full jars were given. The customer is told both numbers.

**When empties do not match (our call)**

| What happens | What the rider does |
|---|---|
| Fewer empties | Enter the real number. The rest stay in the customer's jar balance. |
| More empties | Take them, up to the customer's jar balance. Above that, the app warns; take them only if the vendor agrees. |
| Too many jars held (*Warn when a customer holds too many jars*) | A warning shows. The rider still delivers, unless the vendor said stop. |
| Broken empty | Count it as "broken", with a photo. The vendor decides on a *Lost or broken jar charge*. |
| Wrong-brand jar | Count it as "other brand". It does not lower the jar balance until the vendor accepts it. |

The rider never decides a charge and never argues about one.

**How the vendor's settings change the stop screen**

| Setting | What the rider sees |
|---|---|
| *Proof of delivery (monthly)*: Count only | No extra step |
| Photo | Camera opens after the count |
| 4-digit code | Code box after the count |
| *Leave jars if nobody is home*: Allow, and customer agrees | "Leave at door" button |
| Do not allow, or customer said no | No such button |
| *When monthly customers pay*: at each delivery | Amount to collect, from jars actually given |
| After or before the month | No amount, unless the vendor asks the rider to collect a bill |
| *Payment ways* | Only cash or UPI buttons the vendor allows |
| *Deposit per jar*, *Rider may take deposits* | If the rider may take it, a separate line: "Deposit Rs __". Never mixed with water money. If not, no line |
| *Extra charge for upper floors without a lift* | Separate line, for example "3rd floor, no lift: Rs __" |

The rider cannot change a price, deposit or charge. "Floor is wrong" sends a note to the vendor.

**Nobody home**
1. Tap CALL. Wait 5 minutes (our call).
2. If "Leave at door" shows: leave the full jars, take empties kept outside, and take a photo (our call). Status: Delivered.
3. If the vendor wants a code, the customer must read it out by phone. No code means no leaving (our call).
4. Money not collected stays Unpaid.
5. If jars cannot be left: Failed, reason "Nobody home".

**Failed delivery**
Tap PROBLEM and pick a reason: nobody home, refused, wrong address, place closed, jars short, vehicle problem, vendor stopped it (our call). Empties taken are still counted. The vendor reschedules or cancels.

**Big order**
1. The vendor splits it into trips. Each trip is one Delivery with its own code (our call).
2. The rider sees "Trip 1 of 3", the contact person, the unloading place and any balance.
3. Call the contact before leaving.
4. *Big order balance* decides the money step:
   - **Before unloading:** collect on the first trip (our call). If unpaid, call the vendor. Unload only if the vendor says yes.
   - **After delivery:** collect after the last count.
   - **By a date:** nothing to collect.
5. Unload and count together. Enter the code. **Big orders always need the code.** A photo is not enough.
6. Contact absent? They can read the code by phone. Still no code: call the vendor, take the jars back.

**Empty pickup** (after an event, or when a plan ends)
1. It is a stop in the list. When the trip starts it becomes Out for pickup.
2. Count good, broken and other-brand jars with the contact.
3. All back: Collected. Some missing: Partly collected. Nothing: Failed. The customer is told the count.
4. The vendor plans another visit or charges the missing jars. Any deposit is returned by the vendor, never by the rider.

**Cash or UPI**
- **Cash** adds to "Cash with me".
- **UPI:** the customer scans the **vendor's** QR, never the rider's own. It shows "being checked" until the vendor confirms.

**Handover at the end of the day**

*Jars that should be on the vehicle = full loaded + jars taken from customers – full given.*

Example, two trips:

| | Jars |
|---|---|
| Full loaded | 32 |
| Full given | 29 |
| Taken from customers | 27 (25 good, 1 broken, 1 other brand) |
| **Should come back** | 32 + 27 – 29 = **30** |

Counted: 2 full + 25 empty + 2 broken (1 from a customer, 1 full jar broken on the way) + 1 other brand = **30**. It matches.

Cash: water Rs 440 + deposits Rs 200 = Rs 640 to hand over.

Vendor and rider count together. The vendor enters the real numbers and confirms. Any gap is saved with a reason. Until then, the rider still owes the cash. If entries are waiting to send, handover waits too.

## 4. Working with no network

- **Saved on the phone:** the day's list, amounts, settings, and every entry and photo not yet sent. It is in the app's private storage, so it stays after a restart. It is lost if someone [uninstalls the app](https://developer.android.com/training/data-storage/app-specific) or clears its data. The app warns before logout if entries are waiting.
- **Sending:** entries go by themselves, in order, when network returns. Photos go last. Some phones may stop background work to save battery, so there is also a **Send now** button. Test this on real cheap phones.
- **No double entries:** each entry gets its own ID on the phone. If it arrives twice, the second copy is ignored.
- **Late alerts:** an on-the-way alert more than 30 minutes late is not sent (our call).

| Vendor's change while the rider is offline | Result (our call) |
|---|---|
| Changed or stopped a delivery that was already made | What really happened is kept. The vendor sees a warning. |
| Gave the stop to another rider | It leaves the first phone at next sync. If both delivered, both entries stay and the vendor decides. |
| Changed a setting | The trip keeps the settings it started with. |
| Anything urgent | The vendor also calls. |

**Checking the code offline**
- The code is saved in scrambled form. The app says right or wrong. The rider never sees the code.
- 5 wrong tries lock it. The rider calls the vendor (our call).
- The server checks again at sync.
- **Limit:** a 4-digit code has only 10,000 choices, so a technical person could break it. The customer's message and right to dispute are the backup.

## 5. How many jars in one trip?

**Empty jar:** Indian seller listings mostly say [600–720 g](https://m.indiamart.com/impcat/water-jars.html). Stronger jars may weigh more.
**Full jar:** 20 litres of water is about 20 kg. With the jar, about 20.7 kg. We plan with **21 kg (estimate)**. Weigh a real one.

**Weight limit.** We take 75 kg per person (our call) out of the payload. Two of the sources do not say if payload includes the driver, so this is the safe reading.

| Vehicle (example) | Payload | People | Left for jars | Full jars by weight |
|---|---|---|---|---|
| Two-wheeler: TVS XL100 Heavy Duty | [150 kg](https://www.tvsmotor.com/tvs-xl100/tvs-xl100-heavy-duty) | 1 | 75 kg | **3** |
| Three-wheeler: Bajaj Maxima C diesel | [430 kg](https://www.trucksbuses.com/3-wheeler/load/bajaj-maxima-c-diesel/specifications) | 1 | 355 kg | **16** |
| Small tempo: Tata Ace Gold+ | [900 kg](https://www.tatamotors.com/press-releases/tata-motors-launches-ace-gold-diesel-mini-truck-at-rs-5-52-lakh/) | 2 | 750 kg | **35** |

**Space limit (estimate).** One seller lists a 20 litre jar as [30 cm wide](https://dir.indiamart.com/mumbai/mineral-water-jar.html). Standing jars, one layer:

| Vehicle | Deck | Jars in one layer | Plan with (our call) |
|---|---|---|---|
| Two-wheeler | No source found | Depends on the carrier | **3**, only with a proper carrier |
| Three-wheeler | [184 × 142 cm](https://www.bajajauto.com/three-wheelers/maxima-c/specifications) | 24 | **16** (weight is the limit) |
| Small tempo | [About 219 × 149 cm](https://www.trucksbuses.com/scv/pickups-and-mini-trucks/tata-ace-gold-petrol-cx-flatbed/specifications), another Ace Gold model | 28 | **28**, or up to 35 with safe racks, less the racks' weight |

- The three-wheeler payload is from a truck listing site. Some sites say 619 kg. We used the lower number.
- Some tempo models carry only 710 kg. That means 26 jars.
- These are examples. The vendor should enter each vehicle's own limit from its papers, after a real loading test.

**What this means:** a 20-jar event needs 7 two-wheeler trips, 2 three-wheeler trips or 1 tempo trip. A 100-jar wedding needs 4 tempo trips. For empties, space is the limit, not weight: 100 empties weigh only about 70 kg, but fill 4 tempo loads in one layer.

## 6. Screens

| Screen | Version |
|---|---|
| Language, login, join vendor | First |
| Today's board | First |
| Load check | First |
| Stop: full, empties, broken, other brand | First |
| Proof: photo or code | First |
| Collect money: water, deposit, floor charge | First |
| Problem reasons | First |
| Empty pickup | First |
| Waiting to send | First |
| Handover | First |
| My past days | Later |
| Voice help in Hindi | Later |

## 7. Rules and edge cases

All are our call, unless the shared basics already say it.

| Case | Rule |
|---|---|
| Cash or jars short at handover | Save the gap with a reason. The vendor decides. The app never cuts wages. |
| Wrong count entered | The rider can correct it until handover. After that, only the vendor. Both make an Adjustment; the old number stays. |
| Full jar breaks on the way | Count it as broken, with a photo. Never give a leaking or open jar. |
| Customer wants extra jars | Call the vendor. Yes only if there are spare jars. |
| Customer refuses | Failed, reason "Refused". Jars go back. |
| Customer lost the code | They open their app, or the vendor sends it again. |
| Customer pays less | Enter the real amount. The rest stays due. |
| Phone dead | Write stops on paper. The rider or the vendor enters them later, marked "late entry". |
| Phone lost | Vendor blocks the login. Entries not sent are rebuilt from paper and customers. |
| Rider leaves mid-day | Handover at once. The vendor gives the remaining stops and jars to another rider. |
| Rider works for two vendors | Allowed. They switch vendor in the app. Jars, cash and handover stay separate. |

The rider sees a customer's name, address, phone, jars and amount to collect for that day. Never the full bill or history.

## 8. What the rider app needs

**From customer app:** address with landmark, floor and lift; a working phone number; "leave at door" choice; code easy to find; contact person and unloading place for big orders.

**From vendor app:** list in order; load within the vehicle's limit; empties expected; money split into water, deposit and floor charge; UPI QR; a code for each delivery that needs one; big orders split into trips; pickup visits; decisions on broken and other-brand jars; same-day handover.

**From website:** a clear rider button that opens the right Play Store page.

## 9. Acceptance checks

1. A number no vendor added can log in, but sees no customers.
2. With network off, a rider completes 10 deliveries. Later all 10 arrive once each, with both jar numbers.
3. Restarting the phone keeps entries that are waiting.
4. A trip cannot start when the typed load differs from the vendor's load count.
5. Given 2, taken 1: the customer's jar balance goes up by 1.
6. An other-brand jar does not lower the jar balance until the vendor accepts it.
7. When the vendor changes *Proof of delivery (monthly)* from count to photo, the next trip asks for a photo. The current trip does not.
8. If *Leave jars if nobody is home* is "do not allow", no "Leave at door" button shows.
9. With pay at each delivery, giving 1 jar out of 2 asks for money for 1 jar.
10. A big order cannot be marked Delivered without the code, whatever the settings.
11. A wrong code is refused with network off. After 5 tries it locks.
12. Loaded 32, given 29, taken 27: handover expects 30 jars.
13. Cash stays owed by the rider until the vendor confirms handover.
14. A removed rider's phone shows no customer data after it next connects.
