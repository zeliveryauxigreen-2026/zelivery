import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const GOOGLE_MAPS_API_KEY = Deno.env.get('GOOGLE_MAPS_API_KEY');

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, content-type',
      },
    });
  }

  try {
    if (!GOOGLE_MAPS_API_KEY) {
      return new Response(JSON.stringify({ error: 'GOOGLE_MAPS_API_KEY not configured' }), {
        status: 500,
      });
    }

    const { type, address, origin, destination, lat, lng } = await req.json();

    if (type === 'geocode' && address) {
      // Geocode address → coordinates
      const url =
        `https://maps.googleapis.com/maps/api/geocode/json?` +
        `address=${encodeURIComponent(address)}` +
        `&region=br&language=pt-BR` +
        `&key=${GOOGLE_MAPS_API_KEY}`;

      const res = await fetch(url);
      const data = await res.json();
      return new Response(JSON.stringify(data), {
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      });
    }

    if (type === 'directions' && origin && destination) {
      // Directions: origin,lat;destLat,destLng → route + polyline
      const url =
        `https://maps.googleapis.com/maps/api/directions/json?` +
        `origin=${origin}&destination=${destination}` +
        `&mode=bicycling&units=metric&language=pt-BR` +
        `&key=${GOOGLE_MAPS_API_KEY}`;

      const res = await fetch(url);
      const data = await res.json();
      return new Response(JSON.stringify(data), {
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      });
    }

    if (type === 'reverse-geocode' && lat !== undefined && lng !== undefined) {
      // Reverse geocode: coordinates → address
      const url =
        `https://maps.googleapis.com/maps/api/geocode/json?` +
        `latlng=${lat},${lng}` +
        `&language=pt-BR` +
        `&key=${GOOGLE_MAPS_API_KEY}`;

      const res = await fetch(url);
      const data = await res.json();
      return new Response(JSON.stringify(data), {
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      });
    }

    return new Response(JSON.stringify({ error: 'Invalid request: missing required parameters' }), {
      status: 400,
    });
  } catch (err) {
    console.error('google-maps function error:', err);
    return new Response(JSON.stringify({ error: String(err) }), { status: 500 });
  }
});
