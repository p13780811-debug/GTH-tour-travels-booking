import DestinationScroll from "../sections/DestinationScroll"
import GlassMenu from "../sections/GlassMenu"
import HeroSearch from "../sections/HeroSearch"

import HotelScroll from "../sections/HotelScroll"
import ActivitiesGrid from "../sections/ActivitiesGrid"
import TransfersSection from "../sections/TransfersSection"
import GuidesScroll from "../sections/GuidesScroll"
import AffiliateDeals from "../sections/AffiliateDeals"

export default function TravelMasterTemplate() {
    return (

        <main className="w-full overflow">

            {/* HERO */}


            {/* HERO SEARCH */}
            <section>
                <HeroSearch />
            </section>

            {/* GLASS MENU */}
            <section>
                <GlassMenu />
            </section>

            {/* DESTINATIONS */}
            <section>
                <DestinationScroll />
            </section>

            {/* HOTEL DEALS */}
            <section>
                <HotelScroll />
            </section>

            {/* ACTIVITIES */}
            <section>
                <ActivitiesGrid />
            </section>

            {/* TRANSFERS */}
            <section>
                <TransfersSection />
            </section>

            {/* GUIDES */}
            <section>
                <GuidesScroll />
            </section>

            {/* AFFILIATE DEALS */}
            <section>
                <AffiliateDeals />
            </section>

        </main>

    )
}