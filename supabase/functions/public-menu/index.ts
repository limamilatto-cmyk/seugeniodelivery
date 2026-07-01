import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const url = new URL(req.url);
    let slug = url.searchParams.get("slug");
    let storeId = url.searchParams.get("store_id");
    if (!slug && !storeId && req.method === "POST") {
      const body = await req.json().catch(() => ({}));
      slug = body.slug ?? null;
      storeId = body.store_id ?? null;
    }
    if (!slug && !storeId) {
      return new Response(JSON.stringify({ error: "slug or store_id required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    let store: any = null;
    if (storeId) {
      const r = await admin.from("stores").select("*").eq("id", storeId).maybeSingle();
      store = r.data;
    } else {
      const r = await admin.from("stores").select("*").eq("slug", slug!).maybeSingle();
      store = r.data;
    }
    if (!store) {
      return new Response(JSON.stringify({ error: "store not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const [cats, products, lunchProducts, productPrices, paymentMethods, deliveryZones] = await Promise.all([
      admin.from("store_categories").select("id, name, allow_half, emoji, sort_order").eq("store_id", store.id).eq("is_active", true).order("sort_order"),
      admin.from("store_products").select("*").eq("store_id", store.id).eq("is_active", true).order("sort_order"),
      admin.from("store_lunch_products").select("*").eq("store_id", store.id).eq("is_active", true).order("sort_order"),
      admin.from("store_product_prices").select("product_id, price").eq("store_id", store.id),
      admin.from("store_payment_methods").select("*").eq("store_id", store.id).eq("enabled", true).order("sort_order"),
      admin.from("store_delivery_zones").select("*").eq("store_id", store.id).order("neighborhood"),
    ]);

    return new Response(JSON.stringify({
      store,
      categories: cats.data ?? [],
      products: products.data ?? [],
      lunch_products: lunchProducts.data ?? [],
      product_prices: productPrices.data ?? [],
      payment_methods: paymentMethods.data ?? [],
      delivery_zones: deliveryZones.data ?? [],
    }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});