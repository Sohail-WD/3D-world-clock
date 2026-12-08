export interface City { id: string; name: string; zone: string; lat: number; lon: number }

// Chosen to cover every continent and the awkward offsets (+5:30, +5:45, +13 in NZ summer).
export const CITIES: City[] = [
  { id: 'san-francisco', name: 'San Francisco', zone: 'America/Los_Angeles', lat: 37.77, lon: -122.42 },
  { id: 'new-york', name: 'New York', zone: 'America/New_York', lat: 40.71, lon: -74.01 },
  { id: 'sao-paulo', name: 'São Paulo', zone: 'America/Sao_Paulo', lat: -23.55, lon: -46.63 },
  { id: 'london', name: 'London', zone: 'Europe/London', lat: 51.51, lon: -0.13 },
  { id: 'lagos', name: 'Lagos', zone: 'Africa/Lagos', lat: 6.52, lon: 3.38 },
  { id: 'cairo', name: 'Cairo', zone: 'Africa/Cairo', lat: 30.04, lon: 31.24 },
  { id: 'dubai', name: 'Dubai', zone: 'Asia/Dubai', lat: 25.2, lon: 55.27 },
  { id: 'bengaluru', name: 'Bengaluru', zone: 'Asia/Kolkata', lat: 12.97, lon: 77.59 },
  { id: 'kathmandu', name: 'Kathmandu', zone: 'Asia/Kathmandu', lat: 27.72, lon: 85.32 },
  { id: 'singapore', name: 'Singapore', zone: 'Asia/Singapore', lat: 1.35, lon: 103.82 },
  { id: 'tokyo', name: 'Tokyo', zone: 'Asia/Tokyo', lat: 35.68, lon: 139.69 },
  { id: 'sydney', name: 'Sydney', zone: 'Australia/Sydney', lat: -33.87, lon: 151.21 },
  { id: 'auckland', name: 'Auckland', zone: 'Pacific/Auckland', lat: -36.85, lon: 174.76 },
];
