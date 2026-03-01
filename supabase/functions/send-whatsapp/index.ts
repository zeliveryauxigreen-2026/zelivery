import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const CALLMEBOT_API_KEY = Deno.env.get('CALLMEBOT_APIKEY');
const OWNER_WHATSAPP = Deno.env.get('OWNER_WHATSAPP');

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
    if (!CALLMEBOT_API_KEY || !OWNER_WHATSAPP) {
      return new Response(JSON.stringify({ error: 'CALLMEBOT or OWNER_WHATSAPP not configured' }), { status: 500 });
    }

    const { message } = await req.json();
    if (!message) return new Response(JSON.stringify({ error: 'Missing message' }), { status: 400 });

    const url = `https://api.callmebot.com/whatsapp.php?phone=${OWNER_WHATSAPP}&text=${encodeURIComponent(
      message
    )}&apikey=${CALLMEBOT_API_KEY}`;

    const resp = await fetch(url);
    if (!resp.ok) {
      const txt = await resp.text().catch(() => '');
      return new Response(JSON.stringify({ error: 'CallMeBot failed', details: txt }), { status: 502 });
    }

    return new Response(JSON.stringify({ ok: true }), {
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  } catch (err) {
    console.error('send-whatsapp function error:', err);
    return new Response(JSON.stringify({ error: String(err) }), { status: 500 });
  }
});
