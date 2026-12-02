# NGMS contact integrations

## WhatsApp click-to-chat

The business number confirmed for NGMS is **063 138 7945**, stored in international digits-only format as **27631387945**. The public integration uses `lib/whatsapp.ts` and generates `https://wa.me/27631387945` links.

- `NEXT_PUBLIC_WHATSAPP_NUMBER` may override the default at deployment.
- Accepted formats include `27631387945`, `+27631387945` and `063 138 7945`.
- The helper normalises South African leading-zero numbers to country code 27.
- WhatsApp is click-to-chat only. The visitor reviews and sends the message; the website does not send messages automatically.

## Resend enquiry notifications

The public enquiry API first validates and saves the enquiry in PostgreSQL. It then attempts an internal notification through the Resend REST API. Email delivery failure does not undo the saved enquiry or return a false submission failure to the customer.

Required deployment variables:

- `RESEND_API_KEY`: secret API key stored only in the server environment.
- `RESEND_FROM_EMAIL`: sender identity on a domain verified in Resend. Intended value: `NGMS Website <leads@nextgensolarmaintenance.co.za>`.
- `NGMS_ENQUIRY_TO_EMAIL`: internal notification recipient. Current configured intention: `info.nextgensolution1@gmail.com`.

The API reports notification state as `sent`, `failed` or `not_configured` in its server response. The customer-facing form does not claim that an email was delivered. Resend acceptance is not proof of inbox delivery; test actual receipt and spam placement after the sender domain is verified.

## Verification checklist

1. Set the three server-side Resend variables in the staging environment. Never expose `RESEND_API_KEY` with a `NEXT_PUBLIC_` prefix.
2. Verify the sending domain and sender address in Resend, including the required DNS records.
3. Submit a test enquiry with a monitored email address and inspect the JSON response, application logs and Resend event log.
4. Confirm the enquiry exists in PostgreSQL even when Resend is unavailable.
5. Confirm the notification arrives at the intended recipient and that replying to it addresses the customer when a valid customer email was supplied.
6. Test WhatsApp on desktop and mobile. Confirm the link opens the intended business chat and the prefilled message is readable.
7. Remove test enquiries and test customer data before production acceptance.
