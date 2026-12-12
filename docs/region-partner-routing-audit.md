# Unified region-aware partner routing — draft foundation
Base: 8806bac692132cb915943061185db1d3e85e991b. No production changes or new API calls.

The server resolver ranks only adapter-provided candidates with validated destination, verified coverage and verified attribution; max two. Existing adapters own URL creation and product/date/guest/currency fidelity. Missing configuration or coverage means omission, not a fabricated affiliate link. The resolver is deliberately not wired into the existing customer UI in this draft, to avoid conflicting with active flight/mobile PRs. The old links remain unchanged except the explicitly retired insurance program. No fare, inventory or commercial activation is asserted.

## Inventory evidence (repository presence, not account activation)
| Partner | Channel | Repo evidence / status |
|---|---|---|
| Nuitee | Direct WL | hotel-whitelabel.ts, hotel / hotels hosts; existing |
| 12Go | Direct WL | deepLinkFactory, flagshipGroundAdapter; existing |
| Bookaway | Direct | go/transport/bookaway; GTH_BOOKAWAY_AFFILIATE_ID conditional |
| GetYourGuide | Direct | cruise-provider-search, stadium-affiliates; existing publisher tracking |
| Trip.com | Direct | trip-direct-affiliate, trip-affiliate-widgets; existing |
| P1 Travel | Owner-listed direct | no exact tracked source located; configuration needed |
| SeatGeek | Owner-listed direct | SEATGEEK_CLIENT_ID config reference only; no tracked link located |
| Impact | Network | RootLayout script and spotlight; no merchant-specific contract inferred |
| TicketNetwork | Conditional network | NEXT_PUBLIC_TICKETNETWORK_AFFILIATE_URL deployment reference |
| HopeGoo | Conditional network | providerRegistry, GTH_HOPEGOO_AFFILIATE_URL |
| Omio, Rail Europe | Conditional | flagshipGroundAdapter optional approved env URLs |
| Booking.com | Conditional | reviewed per-hotel mapping; not proof of active affiliate |
| Viator | Conditional | approved per-attraction mapping / open-attractions.ts; no account activation inferred |
| Expedia | Unconfirmed | approved tour listing domain only; no exact account tracking found |
| Rentumi | Conditional direct property | direct-property-marketplace, demo handoff; approval separate |
| Aviasales, Kiwi.com | Travelpayouts | flight registry and white-label/results widgets |
| WeGoTrip, Klook, KKday, Go City | Travelpayouts | flightPartnerPrograms, experience link builders |
| Kiwitaxi, Welcome Pickups, intui.travel, GetTransfer | Travelpayouts | flight registry, transfer widgets |
| QEEQ, Localrent | Travelpayouts | car widgets; Localrent fixed preset requires coverage check |
| AutoEurope | Travelpayouts | owner-supplied tracked link added 12 December; coverage/hosted acceptance pending |
| Economybookings, BikesBooking | Owner-listed Travelpayouts | no tracked source located |
| Airalo | Travelpayouts | owner-supplied tracked link added 12 December; coverage/hosted acceptance pending |
| GigSky, Saily, Drimsim | Owner-listed Travelpayouts | no tracked source located |
| Yesim | Travelpayouts | flight registry |
| Radical Storage, AirHelp, Compensair | Travelpayouts | flight registry |
| Tiqets | Unconfirmed attribution | public landing/widget, attraction-ticket-partners |
| Hotellook | Travelpayouts metadata | travelpayouts.ts; no live booking claim |
| DiscoverCars, Rentalcars, Priority Pass, ParkVia | Unconfirmed attribution | public discovery allowlist; no active contract asserted |

P1 Travel affiliate link is still required from the owner\u2019s approved Partnerize or TradeTracker program. Airalo and AutoEurope supplied links are program-level discovery, not proof of a destination-specific deep link.

## Attribution protection
The resolver does not rewrite direct links or add a Travelpayouts wrapper. Existing direct handoff endpoints and RootLayout remain intact. Travelpayouts Drive is an external script: its documented brand-exclusion settings are the necessary account-side control for site-wide link switching. Exclude direct Nuitee, 12Go, Bookaway, GetYourGuide, Trip.com, P1 Travel, SeatGeek and other approved direct/network merchants from link switching; review Impact merchant settings too. Do not disable either global script. No dashboard setting has been changed or verified. See https://support.travelpayouts.com/hc/en-us/articles/32083238510482-Drive-functionalities-and-settings and https://support.travelpayouts.com/hc/en-us/articles/19313846427538-How-does-Drive-interact-with-other-affiliate-scripts-on-the-website.

Existing deprecated insurance route bookmarks redirect to the first-party guide; no retired external host remains in the reviewed source. Full tracked repository text scan is enforced by the new source test, subject to CI. The existing local insurance illustration is retained to avoid a new unreviewed hardcoded media path; it is not an affiliate URL. PR #347 overlaps the one retirement-only edit in FlightArrivalMarketplace.tsx; reconcile the guide link when integrating that branch, do not overwrite its work. No change to PR #347 or #350 branches.
