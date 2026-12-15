// Homepage-only editorial assets. Each is an existing, distinct repository image.
export const heroSlides = [
  [
    "stays",
    "Stays",
    "Make every stay memorable",
    "Find your next place to stay.",
    "/images/luxury/hotels.webp",
    "/hotels"
  ],
  [
    "flights",
    "Flights",
    "The world is within reach",
    "Find the flight for your next journey.",
    "/images/luxury/flights.webp",
    "/flights"
  ],
  [
    "transport",
    "Transport",
    "Every journey, connected",
    "Explore ground and water connections.",
    "/images/luxury/transport.webp",
    "/transport"
  ],
  [
    "estate",
    "Real Estate",
    "Discover your next investment",
    "Explore property markets and research tools.",
    "/images/luxury/property.webp",
    "/real-estate"
  ],
  [
    "tenders",
    "Tenders",
    "Turn opportunities into action",
    "Discover public procurement and prepare your next bid.",
    "/images/luxury/tenders.webp",
    "/tender"
  ],
  [
    "tickets",
    "Tickets",
    "Be there for the moments that matter",
    "Explore events and venue guides.",
    "/images/luxury/tickets.webp",
    "/tickets"
  ]
] as const;
export const campaigns = [
  [
    "travel",
    "Stay your way",
    "Explore city breaks and resort stays",
    "/images/app/resort.webp",
    "/hotels"
  ],
  [
    "travel",
    "Plan a complete getaway",
    "Discover holiday packages and destinations",
    "/images/luxury/packages.webp",
    "/travel/packages"
  ],
  [
    "business",
    "Explore property opportunities",
    "Research markets and project records",
    "/brand/property-story.jpg",
    "/real-estate/registry"
  ]
] as const;
export const spotlights = [
  [
    "Journey beyond the ordinary",
    "Find your next destination and build your itinerary.",
    "/brand/travel-story.jpg",
    "/destinations"
  ],
  [
    "Discover more on every trip",
    "Explore tours, attractions and local experiences.",
    "/images/app/tours.webp",
    "/tours"
  ],
  [
    "Find your next business opportunity",
    "Review public tender notices and bid resources.",
    "/images/app/tenders.webp",
    "/tender"
  ]
] as const;
export const destinations = [
  [
    "Mumbai",
    "India",
    "/images/locations/mumbai--1.webp",
    "/hotels?city=Mumbai&country=IN"
  ],
  [
    "Dubai",
    "United Arab Emirates",
    "/images/locations/dubai--1.webp",
    "/hotels?city=Dubai&country=AE"
  ],
  [
    "Tokyo",
    "Japan",
    "/images/locations/tokyo--1.webp",
    "/hotels?city=Tokyo&country=JP"
  ],
  [
    "London",
    "United Kingdom",
    "/images/locations/london--1.webp",
    "/hotels?city=London&country=GB"
  ],
  [
    "Kolkata",
    "India",
    "/images/locations/kolkata--1.webp",
    "/hotels?city=Kolkata&country=IN"
  ]
] as const;
export const promos = [
  [
    "Make it a match day",
    "Explore stadium guides and plan your visit.",
    "/images/locations/wankhede-stadium--1.webp",
    "/stadiums/wankhede-stadium#match-day-plan"
  ],
  [
    "Property decisions, made clearer",
    "Explore buyer planning and market research tools.",
    "/images/app/property.webp",
    "/real-estate/tools"
  ]
] as const;
export const homepageVisualAssets = [
  ...heroSlides.map(item => item[4]),
  ...campaigns.map(item => item[3]),
  ...spotlights.map(item => item[2]),
  ...destinations.map(item => item[2]),
  ...promos.map(item => item[2]),
];
export type HomepageMode = typeof heroSlides[number][0];
