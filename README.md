# MealMint
Intelligent Meal Planning and Grocery Assistant · UIT ITC project 19

## Run locally
Use Python 3.10+ with SQLite. No pip packages are required. Extract the project and run Start.cmd on Windows or run `python backend/server.py --open`. The local address is http://127.0.0.1:3819/. OpenCode.cmd opens the source in VS Code. Database.cmd reads business records on the trusted host. Keep the project folder private.

## Customer
Visit /signup to create an account using an email address and a unique password of at least six characters. Numbers, letters and combinations are accepted; a longer unique passphrase is recommended. Return via /login. Accounts created before email signup can still use their original username in the Email field. This local email identifier is not mailbox-verified; recovery still uses a code, not an email. Each new pantry starts empty. For a walkthrough, add 0.25 kg chicken and schedule chicken biryani. One batch needs 350 g, so the grocery list includes 100 g chicken. Add shortages to the cart and mark purchased. Check the updated pantry after signing back in.

## Administrator
Start the server first. Run Admin.cmd on Windows or run `python backend/server.py --setup` privately on the host. Choose a unique passphrase of at least 15 characters and enter the displayed setup key in an authenticator app as a time-based account. Confirm the code. Do not share the key, account database or setup screen. Visit /admin for prices and recipe editing and /server for status. A used code cannot be reused. Wait for a fresh code. Customer and staff sessions are independent. Sign out of each separately. Admin sessions expire after 15 minutes idle or one hour total.

## Structure
- frontend contains the customer, registration, admin and status pages, CSS and browser JavaScript.
- backend/server.py contains the WSGI application, access checks, matching algorithm and SQL operations.
- database/schema.sql defines the tables. The app creates database/accounts.sqlite on first run. The older single-user database is not imported.
- database/menu.json seeds the 20 recipes. Match scores compare the number of fully stocked ingredients, then prefer shorter recipes. Weekly totals subtract inventory once. Cart purchases are simulated. Prices are editable PKR estimates.
- database/photos.json lists third-party photo source pages and URLs in menu order. Photos are excluded from Git. SavePhotos.cmd caches images locally. Check redistribution rights before public release.
- Run `python test_accounts.py` for isolation, access control, session, MFA and shopping checks in a disposable database.

## PythonAnywhere deployment
Upload the extracted project under ~/MealMint with no local SQLite files, credentials or Git metadata. Create a manual Python 3.10+ web app. Enable forced HTTPS. In the hosted WSGI configuration replace the sample code with the following, using the exact assigned HTTPS address.

```python
import os, sys
from pathlib import Path
sys.path.insert(0, str(Path.home() / "MealMint"))
os.environ["MEAL_ORIGIN"] = "https://YOUR-USERNAME.pythonanywhere.com"
from wsgi import application
```

Run the admin setup privately on the hosting account from the MealMint directory. Reload the web app. Never expose the project root or database through static mappings. Verify two customer accounts, sign-out, /admin, /server, cookie settings and HTTPS redirects on the deployed site. Set up private backups, rate limits at the host and a recovery procedure before relying on this for real users. MFA seeds reside inside the private SQLite database. Keep backups encrypted. Public search indexing is disabled on these account pages.
## Checkout and account recovery
On Home, create a single-use recovery code with your current password and store it privately. Use Forgot password on the customer sign-in page to reset. A successful reset invalidates prior sessions and the used code. Sign in again to make a new code.

To enable checkout, set MEAL_ORDER_WHATSAPP privately in the server environment to the destination’s international number, with no spaces. Do not hard-code it or commit it. The number is visible to customers using checkout. If unset or invalid, WhatsApp checkout is unavailable; cart and simulated purchases still work. Cart saves a private snapshot when you choose Order on WhatsApp. The customer must open WhatsApp and press Send. MealMint cannot verify sending or payment. Mark as purchased updates pantry and marks the latest matching draft Received. The newest 20 entries appear in Cart.

Configure GROQ_API_KEY only on the server. AI Chef validates ingredient names and units against the catalogue and computes missing quantities using current stock. Water and basic spices are assumed available. Run `python test_accounts.py` for isolated regression tests. The suite uses fictional accounts and a disposable SQLite file.

## Optional Supabase customer sign-in
On the MealMint hosted origin, set MEAL_SUPABASE_CUSTOMER_AUTH=1, MEAL_SUPABASE_URL, MEAL_SUPABASE_PUBLISHABLE_KEY and MEAL_SUPABASE_INVITED_UUIDS privately in the web-process environment. Invite verified users only. No public Supabase sign-up, service-role key, app-data migration, or admin changes are needed. Supabase profiles are separate from existing accounts, and removing the opt-in shuts off that sign-in route without changing SQLite records.
