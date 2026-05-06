import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.7"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { title, body, target_audience, store_id } = await req.json()

    const { data: store, error: storeError } = await supabase
      .from('stores')
      .select('fcm_server_key')
      .single()

    if (storeError || !store?.fcm_server_key) {
      throw new Error('Configuração FCM não encontrada.')
    }

    const { data: tokens, error: tokensError } = await supabase.from('push_tokens').select('token')

    if (tokensError) throw tokensError

    if (!tokens || tokens.length === 0) {
      return new Response(JSON.stringify({ success: true, message: 'Nenhum dispositivo registrado.' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const registration_ids = tokens.map(t => t.token)

    const fcmResponse = await fetch('https://fcm.googleapis.com/fcm/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `key=${store.fcm_server_key}`,
      },
      body: JSON.stringify({
        registration_ids,
        notification: {
          title,
          body,
        },
      }),
    })

    const fcmResult = await fcmResponse.json()

    await supabase.from('push_notifications_history').insert({
      title,
      body,
      status: 'sent',
      sent_count: fcmResult.success || 0,
      target_audience,
    })

    return new Response(JSON.stringify(fcmResult), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
