import type { OpenClawPluginApi } from "openclaw/plugin-sdk";
import type { CollisionReportingCentre } from "./types.js";
import { ONTARIO_COLLISION_CENTRES, CITY_COORDINATES } from "./centres-data.js";

// ── Haversine Distance ─────────────────────────────────────────────────────

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ── City Lookup ────────────────────────────────────────────────────────────

function resolveCity(city: string): { lat: number; lng: number } | null {
  const normalized = city.trim().toLowerCase();
  const coords = CITY_COORDINATES[normalized];
  return coords ?? null;
}

// ── Format Output ──────────────────────────────────────────────────────────

function formatResults(
  centres: Array<CollisionReportingCentre & { distance: number }>,
  locationLabel: string,
  total: number,
): string {
  const lines: string[] = [
    "## Nearest Ontario Collision Reporting Centres",
    "",
    `**Your location:** ${locationLabel}`,
    `**Showing nearest ${centres.length} of ${total} centres**`,
    "",
  ];

  centres.forEach((c, i) => {
    lines.push(`### ${i + 1}. ${c.name} — ${c.distance.toFixed(1)} km away`);
    lines.push(`- **Address:** ${c.address}`);
    lines.push(`- **Phone:** ${c.phone}`);
    lines.push(`- **Hours:** ${c.hours}`);
    if (c.notes) {
      lines.push(`- **Notes:** ${c.notes}`);
    }
    lines.push("");
  });

  lines.push("---");
  lines.push(
    "*After a motor vehicle collision in Ontario, you must report to a Collision Reporting Centre within 24 hours if: " +
      "(1) total damage appears to exceed $2,000, (2) there are injuries, or (3) the accident involves a government vehicle. " +
      "Bring your driver's licence, vehicle registration, and proof of insurance. " +
      "If anyone is injured, call 911 first.*",
  );

  return lines.join("\n");
}

// ── Plugin Registration ────────────────────────────────────────────────────

const plugin = {
  id: "larry-location",
  name: "Larry Location Tools",
  description:
    "Ontario Collision Reporting Centre finder with distance-based lookup by coordinates or city name",
  configSchema: {
    type: "object" as const,
    additionalProperties: false,
    properties: {},
  },

  register(api: OpenClawPluginApi) {
    const logger = api.logger;
    logger.info("Larry Location extension loading...");

    api.registerTool({
      name: "find_collision_centres",
      description:
        "Find the nearest Ontario Collision Reporting Centres (CRCs) by GPS coordinates or city name. " +
        "Use this when a civilian mentions a car accident, collision, fender-bender, or needs to report a collision. " +
        "Returns the nearest centres with address, phone, hours, and distance.",
      parameters: {
        type: "object",
        properties: {
          latitude: {
            type: "number",
            description:
              "Latitude of the user's location in decimal degrees (e.g., 43.6532 for Toronto)",
          },
          longitude: {
            type: "number",
            description:
              "Longitude of the user's location in decimal degrees (e.g., -79.3832 for Toronto)",
          },
          city: {
            type: "string",
            description:
              "City name in Ontario (e.g., 'Toronto', 'Mississauga', 'Ottawa'). Used if latitude/longitude not provided.",
          },
          limit: {
            type: "number",
            description:
              "Number of nearest centres to return (default: 3, max: 5)",
          },
        },
        required: [],
      },
      async execute(_toolCallId: string, args: Record<string, any>) {
        try {
          let lat: number | undefined = args.latitude as number | undefined;
          let lng: number | undefined = args.longitude as number | undefined;
          const city = args.city as string | undefined;
          const limit = Math.min(Math.max((args.limit as number) || 3, 1), 5);

          let locationLabel: string;

          // Resolve coordinates
          if (lat != null && lng != null) {
            locationLabel = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
          } else if (city) {
            const resolved = resolveCity(city);
            if (!resolved) {
              return {
                content: [
                  {
                    type: "text",
                    text:
                      `I don't have coordinates for "${city}" in my database. ` +
                      "Could you provide your GPS coordinates (latitude and longitude), " +
                      "or try a nearby major city? I cover most Ontario cities.",
                  },
                ],
              };
            }
            lat = resolved.lat;
            lng = resolved.lng;
            locationLabel = city.trim();
          } else {
            return {
              content: [
                {
                  type: "text",
                  text:
                    "I need your location to find the nearest Collision Reporting Centre. " +
                    "You can either:\n" +
                    "1. **Share your location** (on Telegram/WhatsApp, use the attachment/paperclip icon → Location)\n" +
                    "2. **Tell me your city** (e.g., \"I'm in Mississauga\")\n" +
                    "3. **Provide coordinates** (latitude and longitude)",
                },
              ],
            };
          }

          // Calculate distances and sort
          const withDistance = ONTARIO_COLLISION_CENTRES.map((centre) => ({
            ...centre,
            distance: haversineKm(lat!, lng!, centre.lat, centre.lng),
          }));

          withDistance.sort((a, b) => a.distance - b.distance);

          const nearest = withDistance.slice(0, limit);
          const result = formatResults(
            nearest,
            locationLabel,
            ONTARIO_COLLISION_CENTRES.length,
          );

          logger.info(
            `[location] found ${nearest.length} centres near ${locationLabel} (closest: ${nearest[0]?.distance.toFixed(1)} km)`,
          );

          return {
            content: [{ type: "text", text: result }],
          };
        } catch (err: any) {
          logger.error(`[location] error: ${err.message}`);
          return {
            content: [
              {
                type: "text",
                text: `Error finding collision centres: ${err.message}. Please try again with a city name or coordinates.`,
              },
            ],
          };
        }
      },
    });

    logger.info(
      `Larry Location extension loaded — 1 tool registered (${ONTARIO_COLLISION_CENTRES.length} centres in database)`,
    );
  },
};

export default plugin;
