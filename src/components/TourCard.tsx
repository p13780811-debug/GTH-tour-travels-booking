import { contextualTourHref } from "@/lib/router/deepLinkFactory";
export default function TourCard({ tour }: any) {

  const symbolMap: any = {
    INR: "₹",
    USD: "$",
    EUR: "€"
  };

  const href=contextualTourHref({city:tour.city||tour.city_slug,title:tour.title,productId:tour.id,date:tour.date,people:tour.people,currency:tour.currency,locale:tour.locale});

  return (
    <div className="flex border rounded-xl overflow-hidden hover:shadow-md transition gth-glass">

      {/* IMAGE */}
      <img
        src={tour.image_url}
        className="w-64 h-48 object-cover"
      />

      {/* CONTENT */}
      <div className="flex-1 p-4 flex flex-col justify-between">

        <div>
          <h3 className="text-lg font-bold">{tour.title}</h3>

          <p className="text-sm text-gray-500">
            {tour.city || tour.city_slug}
          </p>

          <p className="text-sm mt-1">⭐ 4.5</p>
        </div>

        {/* CTA */}
        <div className="flex justify-between items-center mt-4">

          {/* ✅ NEW PRICE SYSTEM */}
          <span className="text-xl font-bold text-green-600">
            {(symbolMap[tour.currency] || "$")}
            {tour.price_numeric ?? 0}
          </span>

          {href && <a
            href={href}
            className="gth-btn-gold text-black px-4 py-2 rounded"
          >
            View tour
          </a>}

        </div>
      </div>
    </div>
  );
}