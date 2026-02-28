import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const MP_ACCESS_TOKEN = Deno.env.get('MP_ACCESS_TOKEN')!;
const APP_URL = Deno.env.get('APP_URL') ?? 'https://zelivery.vercel.app';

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
    const { rideId, amount, clientEmail, description } = await req.json();

    // Criar preferência de pagamento no Mercado Pago
    const preference = {
      items: [
        {
          title: description || 'Entrega Zelivery',
          quantity: 1,
          unit_price: amount,
          currency_id: 'BRL',
        },
      ],
      payer: {
        email: clientEmail,
      },
      payment_methods: {
        excluded_payment_types: [],
        installments: 1, // sem parcelamento
        default_payment_method_id: 'pix',
      },
      back_urls: {
        success: `${APP_URL}?payment=success&ride=${rideId}`,
        failure: `${APP_URL}?payment=failure&ride=${rideId}`,
        pending: `${APP_URL}?payment=pending&ride=${rideId}`,
      },
      auto_return: 'approved',
      notification_url: `${APP_URL}/api/mp-webhook`,
      external_reference: rideId,
    };

    const response = await fetch(
      'https://api.mercadopago.com/checkout/preferences',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${MP_ACCESS_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(preference),
      }
    );

    const data = await response.json();

    return new Response(
      JSON.stringify({
        preferenceId: data.id,
        checkoutUrl: data.init_point, // produção
        sandboxUrl: data.sandbox_init_point, // testes
      }),
      {
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      }
    );
  } catch (err) {
    console.error('Error creating payment preference:', err);
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
});
