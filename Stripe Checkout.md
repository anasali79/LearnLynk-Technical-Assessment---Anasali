## Stripe Answer

To implement Stripe Checkout for collecting an application fee, I would first insert a row into the `payment_requests` table when the user initiates the payment (e.g., after clicking “Pay Application Fee”). This row stores the user/application ID, amount, status = `"pending"`, and a temporary reference ID. After that, I call Stripe’s API to create a Checkout Session, passing the amount, currency, success/cancel URLs, and the `payment_requests.id` as `metadata` so I can identify it later.

From the Stripe Checkout Session response, I store the `session_id` and `payment_intent` in the same `payment_requests` row. The user is then redirected to the Checkout URL. I enable Stripe webhooks to listen for events like `checkout.session.completed` and `payment_intent.succeeded`. When Stripe sends a webhook, my server verifies the signature, reads the metadata, and finds the corresponding `payment_requests` entry.

If the payment succeeds, I update the `payment_requests` status to `"paid"` and store useful fields like `stripe_payment_intent`, `paid_at`, and `customer_email`. Finally, I update the related application record (e.g., `applications.status = "fee_paid"`) and unlock the next step in the process. If a payment fails or is expired, I update the row accordingly to keep the system consistent.
