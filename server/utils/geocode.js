/** Positions of some Indian cities, for places entered without one. */
const locationCoordinates = {
  // Tamil Nadu
  'salem': { lat: 11.6643, lng: 78.1460 },
  'salem, tamil nadu': { lat: 11.6643, lng: 78.1460 },
  'chennai': { lat: 13.0827, lng: 80.2707 },
  'chennai, tamil nadu': { lat: 13.0827, lng: 80.2707 },
  'coimbatore': { lat: 11.0168, lng: 76.9558 },
  'madurai': { lat: 9.9252, lng: 78.1198 },
  
  // Karnataka
  'bangalore': { lat: 12.9716, lng: 77.5946 },
  'bangalore, karnataka': { lat: 12.9716, lng: 77.5946 },
  'bengaluru': { lat: 12.9716, lng: 77.5946 },
  'mysore': { lat: 12.2958, lng: 76.6394 },
  
  // Maharashtra
  'mumbai': { lat: 19.0760, lng: 72.8777 },
  'mumbai, maharashtra': { lat: 19.0760, lng: 72.8777 },
  'pune': { lat: 18.5204, lng: 73.8567 },
  
  // Delhi
  'delhi': { lat: 28.6139, lng: 77.2090 },
  'new delhi': { lat: 28.6139, lng: 77.2090 },
  
  // Gujarat
  'ahmedabad': { lat: 23.0225, lng: 72.5714 },
  'surat': { lat: 21.1702, lng: 72.8311 },
  
  // West Bengal
  'kolkata': { lat: 22.5726, lng: 88.3639 },
  
  // Telangana
  'hyderabad': { lat: 17.3850, lng: 78.4867 },
  
  // Kerala
  'kochi': { lat: 9.9312, lng: 76.2673 },
  'kerala': { lat: 10.8505, lng: 76.2711 },
  
  // Andhra Pradesh
  'vijayawada': { lat: 16.5062, lng: 80.6480 },
  'visakhapatnam': { lat: 17.6868, lng: 83.2185 },
  
  // Default (center of India)
  'default': { lat: 20.5937, lng: 78.9629 }
};

/** The given position if it is valid, else that of a known city in the text, else undefined. */
const getCoordinates = (location, given) => {
  const latitude = Number(given?.latitude);
  const longitude = Number(given?.longitude);
  if ((latitude || longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180) return { latitude, longitude };

  const text = String(location).toLowerCase();
  const city = Object.keys(locationCoordinates).find((name) => new RegExp(`\\b${name}\\b`).test(text));
  return city && { latitude: locationCoordinates[city].lat, longitude: locationCoordinates[city].lng };
};

module.exports = { getCoordinates };
