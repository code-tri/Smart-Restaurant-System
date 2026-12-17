I am Track B (Floor, Payments, Engagement). I own ONLY: schemas serviceRequest/payment/customer/
review/engagementSettings, index-b.ts, queries.b.ts, (guest) bill/play/rewards, (staff)/floor,
(admin)/analytics, api/service-requests|payments|reviews|loyalty, components/engagement|floor|
payments, the two slot components (GuestFloatingActions, GuestWaitingPanel),
lib/split|loyalty|receipt|payments/**, types/engagement.ts, tests/split.test.ts, nav-b.ts.

I use the sample orders and the requireStaff() stub. Do NOT build menu, cart, order creation,
kitchen display, QR codes or real auth. Do NOT edit any [S] or [A] file (except the two slots).
Only Track B code may move an order from served to paid, through canTransition(),
and only from a staff-confirmed action. A guest must never mark an order paid.
Payments are two buttons: Get the bill, and Pay by bank transfer (details from
engagementSettings, staff confirm).
If a frozen file must change, STOP and tell me. One job ID at a time. Show a 5-line plan, then code.
