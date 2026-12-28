# Website and admin panel plan

This follows `00-shared-basics.md`. **(our call)** means we chose it while planning. The owner can change it.

## 1. What the website is for

1. Explain the service in one minute.
2. Send each person to the right app: customer, vendor or rider.
3. Let a water vendor ask to join.
4. Hold the pages that Google asks for: privacy policy and "delete my account".

## 2. The home page

```
+----------------------------------------------------+
| LOGO                               English | Hindi |
+----------------------------------------------------+
|        Your 20 litre water jars, managed.          |
|   Deliveries, empty jars and bills in one place.   |
+----------------+-----------------+-----------------+
| CUSTOMER       | VENDOR          | RIDER           |
| Skip, pause,   | Customers, jars,| Today's stops,  |
| see your bill  | riders, money   | works offline   |
| [ Get app ]    | [ Get app ]     | [ Get app ]     |
|                | [ Join us ]     |                 |
+----------------+-----------------+-----------------+
| How it works | Questions | Contact | Privacy       |
+----------------------------------------------------+
```

- Each **Get app** button opens that app's page on the Google Play Store.
- On a computer, the button also shows a QR code to scan with the phone (our call).
- iPhone users see "Coming soon" until we have an iPhone app.

## 3. The vendor's own link

Every vendor gets a short code, a link and a QR code to print on jars, bills or the shop wall.

1. A customer scans the QR. The website opens a page with that vendor's name and logo.
2. If the customer app is installed, it opens directly at "Join this vendor".
3. If not, the page shows **Get app** and the vendor's code in large letters.
4. After installing, the customer enters the code. Filling the code in by itself can come later (our call).

5. No app wanted? The page also says "You can still order from this vendor by phone or WhatsApp", if the vendor allows it.

The page never shows the vendor's customers, sales or other private data.

## 4. How a vendor joins

1. The vendor taps **Join us** and fills a short form: name, business name, mobile, city, number of customers. The account is **Applied**.
2. We call them and check that the business is real.
3. We approve. The account is **Active**, and the vendor gets an SMS with the vendor app link.
4. The vendor logs in and completes the first setup in the vendor app.
5. If we refuse, the account is **Closed** with a reason.

The vendor confirms that they hold the licences their business needs (our call). We do not certify the water.

## 5. Admin panel (only for us)

| Screen | What we do there |
|---|---|
| Vendor requests | Approve or refuse |
| Vendors | See status, city, last active day, number of customers, riders and jars delivered |
| One vendor | Change the vendor's status, see settings and their change history |
| Support | See problems sent from the apps, and answer them |
| Starting settings | Change the starting values for **new** vendors only |
| Notices | Send a message to all vendors |

**Our own main numbers (our call):**

| Number | How it is counted |
|---|---|
| Active vendors | Vendors with at least one delivery in the last 7 days |
| New vendors this month | Accounts that became Active this month |
| Vendors who stopped | Active accounts with no delivery for 14 days |
| Jars delivered | Full jars given, all vendors, this month |

**Limits on us (our call):**
- We do not see a customer's address or phone unless the vendor asks for help. Each time we open it, it is recorded.
- We cannot change a vendor's price, bills or counts.
- If we suspend a vendor, their riders can finish stops already on the road. Customers can still see old bills. New plans and big orders stop.

## 6. Publishing the apps (checked 28 December 2026)

| What we found | What it means for us |
|---|---|
| A **personal** Google developer account made after 13 Nov 2023 must run a closed test with at least 12 testers for 14 days in a row before going public. [Google help](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en) | Plan this time, for each app. The page speaks only of personal accounts. A company account may avoid it, but confirm this with Google |
| An app where people make accounts must let them ask for deletion **inside the app and on a web page**. [Google help](https://support.google.com/googleplay/android-developer/answer/13327111) | The website needs a "Delete my account" page from day one |
| Paid app features and subscriptions sold inside an app normally must use Google's own billing. An app may not link to another way to pay for them. [Google help](https://support.google.com/googleplay/android-developer/answer/10281818?hl=en) | If we charge vendors, take the fee outside the app and show no payment link inside it. Ask Google about our exact case first. This is separate from customers paying for water |
| From 30 Sep 2026, Google started asking for developer identity checks in four countries, even for apps outside the Play Store. It plans to extend this worldwide in 2027. [Android help](https://support.google.com/android-developer-console/answer/16561738?hl=en) | One more reason to use the Play Store and not give app files directly from the website |

## 7. Privacy

- The apps hold names, phones, addresses and photos of doors. Say clearly what is saved and why.
- India's new data protection rules start for most duties around **13 May 2027**, about [18 months after they were announced](https://yourstory.com/2025/11/digital-personal-data-protection-dpdp-rules-2025-rollout-over-18-months). Build the notice and consent screens now (our call).
- We found no clear answer on who is responsible for customer data, us or the vendor. Ask a lawyer before launch.
- Deleting an account removes personal details. Bills that must be kept for tax stay, and the user is told this. Ask an accountant how long.

## 8. First version and later

| Part | First version | Later |
|---|---|---|
| Home page, three download buttons | Yes | iPhone buttons |
| Vendor link and QR page | Yes | Code filled in by itself |
| Vendor sign-up form | Yes | Sign-up with no call from us |
| Privacy and account deletion pages | Yes | |
| Admin panel: requests, vendors, support | Yes | Reports, team logins |
| Taking a fee from vendors | By hand, if any | Automatic |

## 9. Problems and rules

| Case | What happens |
|---|---|
| Someone downloads the wrong app | After login, the app says "You are a rider" and opens the right download page |
| Wrong vendor code | "Code not found. Ask your vendor." |
| Same person applies twice | The form shows the first request's status |
| Vendor leaves the platform | They can download their customers, bills and jar balances first. Customers and riders are told. Customers see any deposit or prepaid money the vendor still owes them. We cannot refund it |
| A fake vendor applies | We refuse. No one can join a vendor that is not Active |

## 10. Acceptance checks

1. Each of the three buttons opens the correct app page.
2. A vendor's QR shows that vendor's name. A wrong code shows an error.
3. A new application cannot use the vendor app until we approve it.
4. Changing a starting setting in the admin panel changes no existing vendor.
5. Every time an admin opens a customer's phone or address, a record shows who and when.
6. A user who removed the app can still ask for account deletion on the website.
7. The website works on a small phone, in English and in Hindi.
8. A suspended vendor's customer can see old bills but cannot start a new plan.
