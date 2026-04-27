import { Router } from 'express';
import logger from '../config/logger.js';

const router = Router();

// Mock polling booth data (in production, this would come from a GIS database)
const POLLING_BOOTHS = [
  { id: 1, name: 'Government High School, Sector 12', constituency: 'Delhi North', lat: 28.7041, lng: 77.1025, address: 'Sector 12, Rohini, Delhi - 110085' },
  { id: 2, name: 'Community Hall, Connaught Place', constituency: 'New Delhi', lat: 28.6315, lng: 77.2167, address: 'Connaught Place, New Delhi - 110001' },
  { id: 3, name: 'Municipal School, Hyderabad', constituency: 'Secunderabad', lat: 17.3850, lng: 78.4867, address: 'Begumpet, Hyderabad - 500016' },
  { id: 4, name: 'Panchayat Bhavan, Varanasi', constituency: 'Varanasi', lat: 25.3176, lng: 82.9739, address: 'Dashashwamedh, Varanasi - 221001' },
];

// GET /api/location/detect — auto-detect constituency (mock)
router.get('/detect', (req, res) => {
  const { lat, lng } = req.query;
  // In production: reverse geocode → constituency mapping
  res.json({
    detected: true,
    state: 'Delhi',
    constituency: 'New Delhi',
    note: 'Auto-detection based on approximate coordinates. Please verify.',
  });
});

// GET /api/location/booths?lat=&lng=&radius=
router.get('/booths', (req, res) => {
  const { lat, lng, radius = 10 } = req.query;

  // Simple distance filter (Haversine would be ideal in production)
  let results = POLLING_BOOTHS;
  if (lat && lng) {
    const userLat = parseFloat(lat);
    const userLng = parseFloat(lng);
    results = POLLING_BOOTHS.filter(b => {
      const d = Math.sqrt(Math.pow(b.lat - userLat, 2) + Math.pow(b.lng - userLng, 2));
      return d < parseFloat(radius);
    });
  }

  res.json({ booths: results, total: results.length });
});

export default router;
