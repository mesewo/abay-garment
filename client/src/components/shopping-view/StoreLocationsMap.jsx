import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Button } from "@/components/ui/button";

const FACTORY_LOCATION = {
  id: "factory",
  name: "Abay Garment Factory",
  location: "kebele 20, Industrial Zone, Gondar, Ethiopia",
};

function getLocationQuery(location) {
  const { lat, lng } = location.coordinates || {};
  if (Number.isFinite(lat) && Number.isFinite(lng)) return `${lat},${lng}`;
  return location.location?.trim()
    ? `${location.name}, ${location.location.trim()}`
    : `${location.name}, Ethiopia`;
}

export default function StoreLocationsMap({
  title = "Our Locations",
  locations: locationOverride,
  includeFactory = true,
  mapHeightClassName = "h-48",
}) {
  const [stores, setStores] = useState([]);
  const [selectedId, setSelectedId] = useState(FACTORY_LOCATION.id);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    if (locationOverride) {
      setLoading(false);
      return () => {
        active = false;
      };
    }

    axios
      .get("/api/shop/stores")
      .then(({ data }) => {
        if (active) setStores(Array.isArray(data.stores) ? data.stores : []);
      })
      .catch(() => {
        if (active) setError("Store locations could not be loaded.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [locationOverride]);

  const locations = useMemo(
    () => [
      ...(includeFactory ? [FACTORY_LOCATION] : []),
      ...(locationOverride ||
        stores.map((store) => ({
          id: store._id,
          name: store.name,
          location: store.location,
          coordinates: store.coordinates,
        }))),
    ],
    [includeFactory, locationOverride, stores],
  );
  const selectedLocation =
    locations.find(
      (location) => String(location.id || location._id) === selectedId,
    ) || locations[0];
  useEffect(() => {
    if (
      locations.length &&
      !locations.some(
        (location) => String(location.id || location._id) === selectedId,
      )
    ) {
      setSelectedId(String(locations[0].id || locations[0]._id));
    }
  }, [locations, selectedId]);
  const query = selectedLocation ? getLocationQuery(selectedLocation) : "";
  const mapUrl = `https://maps.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;

  return (
    <section aria-label={title} className="space-y-3">
      <h2 className="text-xl font-semibold">{title}</h2>
      <div className="flex flex-wrap gap-2">
        {locations.map((location) => {
          const id = String(location.id || location._id);
          return (
            <Button
              key={id}
              type="button"
              variant={id === selectedId ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedId(id)}
            >
              {location.name}
            </Button>
          );
        })}
      </div>
      {loading && (
        <p className="text-sm text-muted-foreground">
          Loading store locations...
        </p>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
      {selectedLocation ? (
        <>
          <div
            className={`${mapHeightClassName} w-full overflow-hidden rounded-lg`}
          >
            <iframe
              title={`${selectedLocation.name} map`}
              src={mapUrl}
              width="100%"
              height="100%"
              style={{ border: 0 }}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-blue-400 hover:underline"
          >
            Open {selectedLocation.name} in Google Maps
          </a>
        </>
      ) : (
        !loading && (
          <p className="text-sm text-muted-foreground">
            No store locations are available yet.
          </p>
        )
      )}
    </section>
  );
}
