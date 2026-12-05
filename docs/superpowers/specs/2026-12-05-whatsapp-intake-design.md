# WhatsApp enquiry intake

**Intent:** no lost or buried WhatsApp leads.

**Approaches:** (1) one open enquiry per sender; (2) as 1, plus questions for missing details; (3) capture only. The owner chose 1 and 2.

**Behaviour**
- Messages join the sender's WhatsApp enquiry (New, Contacted or Quoted) if the last one arrived within 7 days.
- Automated replies, each at most once per enquiry: greeting, menu rates, missing details (service, suburb, photo), confirmation.
- No automated replies once the status is no longer New.
- Owner email on a new enquiry and when details are complete.
- Unsigned requests are refused; `WHATSAPP_APP_SECRET` is required.

**Limits:** replies typed in the phone app are not detected; change the enquiry status to stop automation. Suburbs are matched by name only. Name and property type are not asked for.
