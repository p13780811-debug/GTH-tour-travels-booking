# Direct property marketplace pilot
First-party routes: /hotels/direct and /hotels/direct/{reviewed-id}. Existing supplier pages remain unchanged.
Two Rentumi demo entries only; no commission or conversion callbacks. Pilot pages noindex. No invented prices, inventory or photos.
Reuse /hotels/list-your-property and /admin/hotels for owner submission and review.
For Digha and other partners verify identity, owner authority, HTTPS checkout origin/path, parameter contract, date and guest semantics, test reference and agreement. Add a reviewed adapter and registry entry with tests. Never infer a checkout from a name or auto-publish submitted URLs.
Current registry is code-reviewed, not admin-managed. Future admin-managed config requires audited approval, verified role and RLS; commission needs explicit approval.
QA: desktop and mobile widths, apply dates/guests, inspect exact link and click through without reservation, verify direct CTA with no inventory and independent supplier action. Unknown IDs 404. Browser and deployment checks separate.
