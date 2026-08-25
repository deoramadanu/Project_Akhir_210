import dotenv from 'dotenv';
import pg from 'pg';

dotenv.config();

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL belum ditemukan di file .env');
  process.exit(1);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false,
  },
});

// 51 data cuaca
const cities = [
  ['Jakarta', 'Indonesia', -6.2088, 106.8456, 30.2, 34.1, 78, 14.2, 'Partly cloudy', 1008, 9.5],
  ['Surabaya', 'Indonesia', -7.2575, 112.7521, 31.1, 35.0, 74, 16.5, 'Sunny', 1007, 10.0],
  ['Bandung', 'Indonesia', -6.9175, 107.6191, 24.8, 26.0, 82, 8.3, 'Light rain', 1012, 7.0],
  ['Yogyakarta', 'Indonesia', -7.7956, 110.3695, 28.4, 31.2, 79, 11.0, 'Cloudy', 1009, 8.5],
  ['Semarang', 'Indonesia', -6.9667, 110.4167, 30.0, 33.5, 76, 13.8, 'Partly cloudy', 1008, 9.2],
  ['Medan', 'Indonesia', 3.5952, 98.6722, 29.5, 34.0, 80, 10.5, 'Thunderstorm', 1007, 8.0],
  ['Makassar', 'Indonesia', -5.1477, 119.4327, 30.8, 34.4, 72, 18.1, 'Sunny', 1006, 10.0],
  ['Denpasar', 'Indonesia', -8.65, 115.2167, 29.1, 32.0, 77, 12.4, 'Mostly cloudy', 1009, 9.0],
  ['Palembang', 'Indonesia', -2.9761, 104.7754, 31.0, 35.2, 75, 10.9, 'Sunny', 1008, 9.7],
  ['Balikpapan', 'Indonesia', -1.2379, 116.8529, 28.6, 32.1, 81, 15.0, 'Light rain', 1010, 7.8],
  ['Bandar Lampung', 'Indonesia', -5.4292, 105.261, 29.0, 32.5, 78, 13.1, 'Cloudy', 1009, 8.4],
  ['Banjarmasin', 'Indonesia', -3.3194, 114.5908, 30.1, 34.3, 83, 9.8, 'Light rain', 1007, 7.2],
  ['Manado', 'Indonesia', 1.4748, 124.8421, 28.9, 33.0, 79, 12.7, 'Thunderstorm', 1008, 8.1],
  ['Padang', 'Indonesia', -0.9471, 100.4172, 27.7, 31.4, 84, 11.2, 'Rain', 1011, 6.8],
  ['Pekanbaru', 'Indonesia', 0.5071, 101.4478, 30.7, 35.1, 77, 9.7, 'Hazy', 1006, 6.5],
  ['Malang', 'Indonesia', -7.9666, 112.6326, 24.1, 26.8, 80, 7.4, 'Cloudy', 1013, 8.2],
  ['Bogor', 'Indonesia', -6.595, 106.8167, 25.0, 28.0, 86, 6.8, 'Heavy rain', 1012, 5.9],
  ['Solo', 'Indonesia', -7.5755, 110.8243, 27.9, 31.0, 78, 10.3, 'Partly cloudy', 1009, 8.8],
  ['Mataram', 'Indonesia', -8.5833, 116.1167, 29.2, 32.1, 73, 17.0, 'Sunny', 1007, 9.6],
  ['Jayapura', 'Indonesia', -2.5337, 140.7181, 28.0, 31.8, 82, 12.0, 'Rain', 1009, 7.4],

  ['Singapore', 'Singapore', 1.3521, 103.8198, 29.4, 34.2, 79, 13.2, 'Partly cloudy', 1008, 10.0],
  ['Kuala Lumpur', 'Malaysia', 3.139, 101.6869, 30.0, 35.0, 77, 8.9, 'Thunderstorm', 1007, 8.7],
  ['Bangkok', 'Thailand', 13.7563, 100.5018, 32.1, 38.0, 66, 14.5, 'Sunny', 1005, 10.0],
  ['Manila', 'Philippines', 14.5995, 120.9842, 30.5, 36.2, 76, 17.6, 'Rain', 1004, 7.9],
  ['Ho Chi Minh City', 'Vietnam', 10.8231, 106.6297, 31.3, 36.0, 70, 12.3, 'Cloudy', 1006, 9.1],
  ['Tokyo', 'Japan', 35.6762, 139.6503, 27.0, 29.4, 68, 10.5, 'Clear', 1015, 10.0],
  ['Seoul', 'South Korea', 37.5665, 126.978, 25.4, 27.8, 71, 9.1, 'Cloudy', 1012, 9.4],
  ['Beijing', 'China', 39.9042, 116.4074, 24.9, 28.1, 55, 12.4, 'Hazy', 1009, 6.2],
  ['Shanghai', 'China', 31.2304, 121.4737, 28.7, 32.2, 73, 13.7, 'Light rain', 1008, 8.5],
  ['Hong Kong', 'Hong Kong', 22.3193, 114.1694, 30.8, 35.5, 79, 19.2, 'Thunderstorm', 1004, 7.6],
  ['Sydney', 'Australia', -33.8688, 151.2093, 18.6, 20.2, 62, 16.3, 'Sunny', 1020, 10.0],
  ['Melbourne', 'Australia', -37.8136, 144.9631, 14.9, 17.2, 68, 21.4, 'Windy', 1018, 9.8],
  ['Perth', 'Australia', -31.9505, 115.8605, 20.7, 23.5, 54, 18.0, 'Clear', 1019, 10.0],

  ['London', 'United Kingdom', 51.5074, -0.1278, 17.2, 16.4, 72, 13.6, 'Cloudy', 1016, 9.2],
  ['Paris', 'France', 48.8566, 2.3522, 20.3, 20.0, 65, 11.2, 'Partly cloudy', 1014, 10.0],
  ['Berlin', 'Germany', 52.52, 13.405, 18.8, 18.2, 61, 14.7, 'Rain', 1011, 8.6],
  ['Amsterdam', 'Netherlands', 52.3676, 4.9041, 17.6, 16.8, 75, 19.0, 'Windy', 1009, 9.0],
  ['Rome', 'Italy', 41.9028, 12.4964, 27.1, 28.0, 51, 10.2, 'Sunny', 1015, 10.0],
  ['Madrid', 'Spain', 40.4168, -3.7038, 29.0, 29.4, 38, 13.0, 'Clear', 1013, 10.0],
  ['New York', 'United States', 40.7128, -74.006, 24.7, 25.0, 64, 15.5, 'Partly cloudy', 1012, 10.0],
  ['Los Angeles', 'United States', 34.0522, -118.2437, 26.1, 26.0, 49, 12.4, 'Sunny', 1015, 10.0],
  ['San Francisco', 'United States', 37.7749, -122.4194, 18.9, 18.4, 67, 20.1, 'Foggy', 1014, 6.8],
  ['Toronto', 'Canada', 43.6532, -79.3832, 19.4, 19.0, 70, 17.0, 'Cloudy', 1010, 9.0],
  ['Vancouver', 'Canada', 49.2827, -123.1207, 17.1, 16.7, 78, 8.4, 'Rain', 1012, 7.5],
  ['Mexico City', 'Mexico', 19.4326, -99.1332, 22.3, 22.0, 54, 9.2, 'Partly cloudy', 1013, 10.0],
  ['Sao Paulo', 'Brazil', -23.5558, -46.6396, 20.8, 20.7, 73, 12.8, 'Cloudy', 1015, 8.7],
  ['Buenos Aires', 'Argentina', -34.6037, -58.3816, 16.5, 15.9, 67, 14.4, 'Clear', 1018, 10.0],
  ['Cairo', 'Egypt', 30.0444, 31.2357, 34.2, 35.1, 29, 18.6, 'Sunny', 1004, 10.0],
  ['Dubai', 'United Arab Emirates', 25.2048, 55.2708, 38.0, 42.5, 45, 23.0, 'Clear', 998, 10.0],
  ['Cape Town', 'South Africa', -33.9249, 18.4241, 17.9, 17.4, 59, 22.1, 'Windy', 1017, 10.0],
  ['Nairobi', 'Kenya', -1.2921, 36.8219, 21.5, 21.3, 63, 11.5, 'Cloudy', 1020, 9.2]
];

const insertQuery = `
  INSERT INTO weather_data (
    city,
    country,
    latitude,
    longitude,
    temperature_c,
    feels_like_c,
    humidity_percent,
    wind_kph,
    condition,
    pressure_hpa,
    visibility_km
  )
  VALUES (
    $1, $2, $3, $4, $5,
    $6, $7, $8, $9, $10, $11
  )
`;

try {
  console.log('Connecting to Supabase PostgreSQL...');

  await pool.query('TRUNCATE TABLE weather_data RESTART IDENTITY');

  console.log('Old weather data cleared.');

  for (const city of cities) {
    await pool.query(insertQuery, city);
  }

  console.log(`Successfully seeded ${cities.length} weather records.`);
  console.log('WeatherHub database is ready.');

} catch (error) {
  console.error('Failed to seed weather data.');
  console.error(error.message);
  process.exitCode = 1;

} finally {
  await pool.end();
}