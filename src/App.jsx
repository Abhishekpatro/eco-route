// ------------------------------------------------------------
// EcoRoute - Step 9: Add Distance + Fuel Metrics (Stable Base)
// ------------------------------------------------------------
// This version still draws the route, but now also:
//  - Reads distance from OSRM
//  - Calculates fuel usage
//  - Calculates fuel cost
// ------------------------------------------------------------

import { useState, useEffect } from "react";
import { MapContainer, TileLayer, Polyline, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";

// map click listener
function LocationSelector({ onSelect }) {
  useMapEvents({
    click(e) {
      const { lat, lng } = e.latlng;
      onSelect(lat, lng);
    },
  });
  return null;
}

function App() {
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(null);

  const [routeCoords, setRouteCoords] = useState([]);

  // NEW: metrics
  const [distanceMiles, setDistanceMiles] = useState(null);
  const [fuelGallons, setFuelGallons] = useState(null);
  const [fuelCost, setFuelCost] = useState(null);

  // constants
  const MPG = 25; // average fuel efficiency
  const FUEL_PRICE = 10; // dollars per gallon

  // click logic
  const handleSelect = (lat, lng) => {
    if (!start) {
      setStart({ lat, lng });
      resetMetrics();
      setRouteCoords([]);
    } else if (!end) {
      setEnd({ lat, lng });
    } else {
      setStart({ lat, lng });
      setEnd(null);
      resetMetrics();
      setRouteCoords([]);
    }
  };

  const resetMetrics = () => {
    setDistanceMiles(null);
    setFuelGallons(null);
    setFuelCost(null);
  };

  // fetch route and compute metrics
  useEffect(() => {
    const fetchRoute = async () => {
      if (!start || !end) return;

      const url = `https://router.project-osrm.org/route/v1/driving/${start.lng},${start.lat};${end.lng},${end.lat}?overview=full&geometries=geojson`;

      try {
        const res = await fetch(url);
        const data = await res.json();

        if (data.routes && data.routes.length > 0) {
          const route = data.routes[0];

          // --- ROUTE COORDS (line) ---
          const coords = route.geometry.coordinates.map((c) => ({
            lat: c[1],
            lng: c[0],
          }));
          setRouteCoords(coords);

          // --- DISTANCE METRICS ---
          const miles = route.distance / 1609.34;
          setDistanceMiles(miles.toFixed(2));

          // --- FUEL CALC ---
          const gallonsUsed = miles / MPG;
          const cost = gallonsUsed * FUEL_PRICE;

          setFuelGallons(gallonsUsed.toFixed(2));
          setFuelCost(cost.toFixed(2));
        }
      } catch (err) {
        console.error("Routing failed:", err);
      }
    };

    fetchRoute();
  }, [start, end]);

  return (
    <div style={{ height: "100vh", width: "100vw" }}>
      <MapContainer
        center={[40.7128, -74.006]}
        zoom={13}
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution="© OpenStreetMap contributors"
        />

        <LocationSelector onSelect={handleSelect} />

        {/* route line */}
        {routeCoords.length > 0 && (
          <Polyline positions={routeCoords} color="blue" weight={5} />
        )}
      </MapContainer>

      {/* info box */}
      <div
        style={{
          position: "absolute",
          top: 10,
          left: 10,
          background: "white",
          padding: 10,
          borderRadius: 6,
          zIndex: 1000,
          width: 260,
          fontSize: 14,
        }}
      >
        <p>
          <strong>Start:</strong>{" "}
          {start ? `${start.lat.toFixed(4)}, ${start.lng.toFixed(4)}` : "None"}
        </p>
        <p>
          <strong>End:</strong>{" "}
          {end ? `${end.lat.toFixed(4)}, ${end.lng.toFixed(4)}` : "None"}
        </p>

        {distanceMiles && (
          <>
            <hr />
            <p>
              <strong>Distance:</strong> {distanceMiles} mi
            </p>
            <p>
              <strong>Fuel Used:</strong> {fuelGallons} gal
            </p>
            <p>
              <strong>Fuel Cost:</strong> ${fuelCost}
            </p>
          </>
        )}

        <p style={{ fontSize: 12, color: "#777" }}>
          (Click two locations to measure)
        </p>
      </div>
    </div>
  );
}

export default App;
