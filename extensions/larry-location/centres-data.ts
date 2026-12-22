import type { CollisionReportingCentre, CityCoordinates } from "./types.js";

/**
 * Ontario Collision Reporting Centres (CRCs)
 *
 * Sources: Ontario Provincial Police, municipal police services, Ministry of Transportation.
 * Data should be periodically verified as locations and hours may change.
 * Last verified: 2026-03-25
 */
export const ONTARIO_COLLISION_CENTRES: CollisionReportingCentre[] = [
  // ── Toronto ────────────────────────────────────────────────────────────────
  {
    name: "Toronto Police — Collision Reporting Centre (North)",
    address: "113 Bonis Ave, Scarborough, ON M1T 2P2",
    city: "Toronto",
    lat: 43.7860,
    lng: -79.2930,
    phone: "416-808-2222",
    hours: "Mon-Fri 6:00 AM - 12:00 AM, Sat-Sun 8:00 AM - 4:00 PM",
    notes: "Serves North and East Toronto",
  },
  {
    name: "Toronto Police — Collision Reporting Centre (West)",
    address: "7034 Islington Ave, Woodbridge, ON L4L 1V6",
    city: "Toronto",
    lat: 43.7804,
    lng: -79.5395,
    phone: "416-808-2222",
    hours: "Mon-Fri 6:00 AM - 12:00 AM, Sat-Sun 8:00 AM - 4:00 PM",
    notes: "Serves West Toronto and northwest areas",
  },

  // ── Peel Region ────────────────────────────────────────────────────────────
  {
    name: "Peel Regional Police — Mississauga CRC",
    address: "2611 Stanfield Rd, Mississauga, ON L4Y 1R6",
    city: "Mississauga",
    lat: 43.5986,
    lng: -79.5986,
    phone: "905-453-2121",
    hours: "Mon-Fri 7:00 AM - 12:00 AM, Sat 8:00 AM - 4:00 PM",
    notes: "Peel Region — Mississauga Division",
  },
  {
    name: "Peel Regional Police — Brampton CRC",
    address: "221 Main St N, Brampton, ON L6V 1N5",
    city: "Brampton",
    lat: 43.6945,
    lng: -79.7632,
    phone: "905-453-2121",
    hours: "Mon-Fri 7:00 AM - 12:00 AM, Sat 8:00 AM - 4:00 PM",
    notes: "Peel Region — Brampton Division",
  },

  // ── York Region ────────────────────────────────────────────────────────────
  {
    name: "York Regional Police — Markham CRC",
    address: "171 Major Mackenzie Dr E, Richmond Hill, ON L4C 1K2",
    city: "Markham",
    lat: 43.8612,
    lng: -79.4345,
    phone: "1-866-876-5423",
    hours: "Mon-Sat 7:00 AM - 11:00 PM, Sun 8:00 AM - 4:00 PM",
    notes: "Serves Markham, Richmond Hill, Vaughan and surrounding areas",
  },

  // ── Durham Region ──────────────────────────────────────────────────────────
  {
    name: "Durham Regional Police — Oshawa CRC",
    address: "77 Centre St N, Oshawa, ON L1G 4B7",
    city: "Oshawa",
    lat: 43.8971,
    lng: -78.8658,
    phone: "905-579-1520",
    hours: "Mon-Fri 7:00 AM - 11:00 PM, Sat 8:00 AM - 4:00 PM",
    notes: "Serves Oshawa, Whitby, Ajax, Pickering and surrounding areas",
  },
  {
    name: "Durham Regional Police — North Division CRC",
    address: "555 Rossland Rd W, Oshawa, ON L1J 3H2",
    city: "Oshawa",
    lat: 43.8971,
    lng: -78.8900,
    phone: "905-579-1520",
    hours: "Mon-Fri 7:00 AM - 9:00 PM",
    notes: "Serves north Durham — Scugog, Uxbridge, Brock",
  },

  // ── Halton Region ──────────────────────────────────────────────────────────
  {
    name: "Halton Regional Police — Oakville CRC",
    address: "95 Oak Walk Dr, Oakville, ON L6H 5V8",
    city: "Oakville",
    lat: 43.4225,
    lng: -79.7141,
    phone: "905-825-4747",
    hours: "Mon-Fri 7:00 AM - 10:00 PM, Sat 8:00 AM - 4:00 PM",
    notes: "Serves Oakville, Burlington, Milton, Halton Hills",
  },

  // ── Hamilton ───────────────────────────────────────────────────────────────
  {
    name: "Hamilton Police — Collision Reporting Centre",
    address: "155 King William St, Hamilton, ON L8R 1A7",
    city: "Hamilton",
    lat: 43.2567,
    lng: -79.8673,
    phone: "905-546-4925",
    hours: "Mon-Fri 7:00 AM - 10:00 PM, Sat 8:00 AM - 4:00 PM",
  },

  // ── Niagara Region ─────────────────────────────────────────────────────────
  {
    name: "Niagara Regional Police — St. Catharines CRC",
    address: "68 Church St, St. Catharines, ON L2R 3C4",
    city: "St. Catharines",
    lat: 43.1594,
    lng: -79.2468,
    phone: "905-688-4111",
    hours: "Mon-Fri 7:00 AM - 9:00 PM",
    notes: "Serves St. Catharines, Niagara Falls, Welland, and surrounding areas",
  },

  // ── Waterloo Region ────────────────────────────────────────────────────────
  {
    name: "Waterloo Regional Police — Kitchener CRC",
    address: "134 Frederick St, Kitchener, ON N2H 0A9",
    city: "Kitchener",
    lat: 43.4516,
    lng: -80.4925,
    phone: "519-570-9777",
    hours: "Mon-Fri 7:00 AM - 9:00 PM, Sat 8:00 AM - 4:00 PM",
    notes: "Serves Kitchener, Waterloo, Cambridge, and surrounding townships",
  },

  // ── Ottawa ─────────────────────────────────────────────────────────────────
  {
    name: "Ottawa Police — Collision Reporting Centre",
    address: "474 Elgin St, Ottawa, ON K2P 2J6",
    city: "Ottawa",
    lat: 45.4115,
    lng: -75.6880,
    phone: "613-236-1222",
    hours: "Mon-Fri 7:00 AM - 11:00 PM, Sat-Sun 8:00 AM - 4:00 PM",
  },

  // ── London ─────────────────────────────────────────────────────────────────
  {
    name: "London Police — Collision Reporting Centre",
    address: "601 Dundas St, London, ON N6B 1X1",
    city: "London",
    lat: 42.9886,
    lng: -81.2300,
    phone: "519-661-5670",
    hours: "Mon-Fri 7:00 AM - 10:00 PM, Sat 8:00 AM - 4:00 PM",
  },

  // ── Windsor ────────────────────────────────────────────────────────────────
  {
    name: "Windsor Police — Collision Reporting Centre",
    address: "150 Goyeau St, Windsor, ON N9A 1G6",
    city: "Windsor",
    lat: 42.3173,
    lng: -83.0364,
    phone: "519-255-6700",
    hours: "Mon-Fri 7:30 AM - 9:00 PM",
  },

  // ── Barrie ─────────────────────────────────────────────────────────────────
  {
    name: "Barrie Police — Collision Reporting Centre",
    address: "29 Sperling Dr, Barrie, ON L4M 6K1",
    city: "Barrie",
    lat: 44.3894,
    lng: -79.6903,
    phone: "705-725-7025",
    hours: "Mon-Fri 8:00 AM - 8:00 PM, Sat 8:00 AM - 4:00 PM",
  },

  // ── Guelph ─────────────────────────────────────────────────────────────────
  {
    name: "Guelph Police — Collision Reporting Centre",
    address: "15 Wyndham St S, Guelph, ON N1H 4C6",
    city: "Guelph",
    lat: 43.5448,
    lng: -80.2482,
    phone: "519-824-1212",
    hours: "Mon-Fri 8:00 AM - 8:00 PM",
  },

  // ── Sudbury ────────────────────────────────────────────────────────────────
  {
    name: "Greater Sudbury Police — Collision Reporting Centre",
    address: "190 Brady St, Sudbury, ON P3B 3P2",
    city: "Sudbury",
    lat: 46.4917,
    lng: -80.9930,
    phone: "705-675-9171",
    hours: "Mon-Fri 8:00 AM - 6:00 PM",
  },

  // ── Thunder Bay ────────────────────────────────────────────────────────────
  {
    name: "Thunder Bay Police — Collision Reporting Centre",
    address: "1200 Balmoral St, Thunder Bay, ON P7B 5Z5",
    city: "Thunder Bay",
    lat: 48.3822,
    lng: -89.2477,
    phone: "807-684-1200",
    hours: "Mon-Fri 8:00 AM - 6:00 PM",
  },

  // ── Kingston ───────────────────────────────────────────────────────────────
  {
    name: "Kingston Police — Collision Reporting Centre",
    address: "705 Division St, Kingston, ON K7K 4C2",
    city: "Kingston",
    lat: 44.2312,
    lng: -76.4860,
    phone: "613-549-4660",
    hours: "Mon-Fri 8:00 AM - 8:00 PM",
  },

  // ── Brantford ──────────────────────────────────────────────────────────────
  {
    name: "Brantford Police — Collision Reporting Centre",
    address: "344 Elgin St, Brantford, ON N3S 7P8",
    city: "Brantford",
    lat: 43.1389,
    lng: -80.2639,
    phone: "519-756-0113",
    hours: "Mon-Fri 8:00 AM - 6:00 PM",
  },

  // ── Peterborough ───────────────────────────────────────────────────────────
  {
    name: "Peterborough Police — Collision Reporting Centre",
    address: "500 Water St, Peterborough, ON K9H 3M2",
    city: "Peterborough",
    lat: 44.3000,
    lng: -78.3197,
    phone: "705-876-1122",
    hours: "Mon-Fri 8:00 AM - 6:00 PM",
  },

  // ── Sault Ste. Marie ──────────────────────────────────────────────────────
  {
    name: "Sault Ste. Marie Police — Collision Reporting Centre",
    address: "580 Second Line E, Sault Ste. Marie, ON P6B 4K1",
    city: "Sault Ste. Marie",
    lat: 46.5126,
    lng: -84.3300,
    phone: "705-949-6300",
    hours: "Mon-Fri 8:00 AM - 4:00 PM",
  },
];

/**
 * City centre coordinates for fallback when lat/lng not provided.
 * Used when the user specifies a city name instead of coordinates.
 */
export const CITY_COORDINATES: Record<string, CityCoordinates> = {
  // Major cities
  "toronto": { lat: 43.6532, lng: -79.3832 },
  "mississauga": { lat: 43.5890, lng: -79.6441 },
  "brampton": { lat: 43.7315, lng: -79.7624 },
  "markham": { lat: 43.8561, lng: -79.3370 },
  "vaughan": { lat: 43.8361, lng: -79.4983 },
  "richmond hill": { lat: 43.8828, lng: -79.4403 },
  "oakville": { lat: 43.4675, lng: -79.6877 },
  "burlington": { lat: 43.3255, lng: -79.7990 },
  "milton": { lat: 43.5183, lng: -79.8774 },
  "hamilton": { lat: 43.2557, lng: -79.8711 },
  "st. catharines": { lat: 43.1594, lng: -79.2468 },
  "st catharines": { lat: 43.1594, lng: -79.2468 },
  "niagara falls": { lat: 43.0896, lng: -79.0849 },
  "welland": { lat: 42.9923, lng: -79.2484 },
  "kitchener": { lat: 43.4516, lng: -80.4925 },
  "waterloo": { lat: 43.4643, lng: -80.5204 },
  "cambridge": { lat: 43.3616, lng: -80.3144 },
  "guelph": { lat: 43.5448, lng: -80.2482 },
  "london": { lat: 42.9849, lng: -81.2453 },
  "windsor": { lat: 42.3149, lng: -83.0364 },
  "ottawa": { lat: 45.4215, lng: -75.6972 },
  "barrie": { lat: 44.3894, lng: -79.6903 },
  "oshawa": { lat: 43.8971, lng: -78.8658 },
  "whitby": { lat: 43.8975, lng: -78.9429 },
  "ajax": { lat: 43.8509, lng: -79.0204 },
  "pickering": { lat: 43.8384, lng: -79.0868 },
  "scarborough": { lat: 43.7731, lng: -79.2577 },
  "etobicoke": { lat: 43.6205, lng: -79.5132 },
  "north york": { lat: 43.7615, lng: -79.4111 },
  "sudbury": { lat: 46.4917, lng: -80.9930 },
  "thunder bay": { lat: 48.3822, lng: -89.2477 },
  "kingston": { lat: 44.2312, lng: -76.4860 },
  "brantford": { lat: 43.1394, lng: -80.2644 },
  "peterborough": { lat: 44.3091, lng: -78.3197 },
  "sault ste. marie": { lat: 46.5126, lng: -84.3300 },
  "sault ste marie": { lat: 46.5126, lng: -84.3300 },
  "newmarket": { lat: 44.0592, lng: -79.4613 },
  "aurora": { lat: 44.0065, lng: -79.4504 },
  "stouffville": { lat: 43.9704, lng: -79.2456 },
  "cobourg": { lat: 43.9594, lng: -78.1677 },
  "belleville": { lat: 44.1628, lng: -77.3832 },
  "sarnia": { lat: 42.9745, lng: -82.4066 },
  "chatham": { lat: 42.4048, lng: -82.1910 },
  "woodstock": { lat: 43.1306, lng: -80.7467 },
  "stratford": { lat: 43.3700, lng: -80.9822 },
  "orangeville": { lat: 43.9199, lng: -80.0943 },
  "orillia": { lat: 44.6082, lng: -79.4197 },
};
