/**
 * GeoIP Service
 * Provides approximate geolocation for IP addresses.
 * Uses a built-in lookup table for demo purposes.
 */

// Sample geo data for common IP ranges (demo purposes)
const GEO_LOOKUP = {
  '192.168': { country: 'US', city: 'San Francisco', lat: 37.7749, lon: -122.4194 },
  '10.0': { country: 'US', city: 'New York', lat: 40.7128, lon: -74.0060 },
  '172.16': { country: 'US', city: 'Chicago', lat: 41.8781, lon: -87.6298 },
  '203.0': { country: 'CN', city: 'Beijing', lat: 39.9042, lon: 116.4074 },
  '45.33': { country: 'RU', city: 'Moscow', lat: 55.7558, lon: 37.6173 },
  '198.51': { country: 'DE', city: 'Berlin', lat: 52.5200, lon: 13.4050 },
  '91.': { country: 'RU', city: 'Saint Petersburg', lat: 59.9311, lon: 30.3609 },
  '185.': { country: 'NL', city: 'Amsterdam', lat: 52.3676, lon: 4.9041 },
  '103.': { country: 'IN', city: 'Mumbai', lat: 19.0760, lon: 72.8777 },
  '177.': { country: 'BR', city: 'São Paulo', lat: -23.5505, lon: -46.6333 },
  '41.': { country: 'NG', city: 'Lagos', lat: 6.5244, lon: 3.3792 },
  '156.': { country: 'JP', city: 'Tokyo', lat: 35.6762, lon: 139.6503 },
  '118.': { country: 'AU', city: 'Sydney', lat: -33.8688, lon: 151.2093 },
  '88.': { country: 'GB', city: 'London', lat: 51.5074, lon: -0.1278 },
  '78.': { country: 'FR', city: 'Paris', lat: 48.8566, lon: 2.3522 }
};

// Random locations for unknown IPs
const RANDOM_LOCATIONS = [
  { country: 'US', city: 'Los Angeles', lat: 34.0522, lon: -118.2437 },
  { country: 'CN', city: 'Shanghai', lat: 31.2304, lon: 121.4737 },
  { country: 'RU', city: 'Moscow', lat: 55.7558, lon: 37.6173 },
  { country: 'DE', city: 'Frankfurt', lat: 50.1109, lon: 8.6821 },
  { country: 'KR', city: 'Seoul', lat: 37.5665, lon: 126.9780 },
  { country: 'GB', city: 'London', lat: 51.5074, lon: -0.1278 },
  { country: 'BR', city: 'Rio de Janeiro', lat: -22.9068, lon: -43.1729 },
  { country: 'IN', city: 'Delhi', lat: 28.7041, lon: 77.1025 },
  { country: 'JP', city: 'Osaka', lat: 34.6937, lon: 135.5023 },
  { country: 'UA', city: 'Kyiv', lat: 50.4501, lon: 30.5234 }
];

/**
 * Get approximate geolocation for an IP address.
 * @param {string} ip - IP address
 * @returns {Object} Geo data with country, city, lat, lon
 */
function getGeoLocation(ip) {
  if (!ip) return RANDOM_LOCATIONS[0];

  // Check against known prefixes
  for (const [prefix, geo] of Object.entries(GEO_LOOKUP)) {
    if (ip.startsWith(prefix)) {
      return { ...geo };
    }
  }

  // Deterministic random selection based on IP hash
  const hash = ip.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return { ...RANDOM_LOCATIONS[hash % RANDOM_LOCATIONS.length] };
}

module.exports = { getGeoLocation };
