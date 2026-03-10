import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import Stripe from "stripe";

const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!, {
    apiVersion: "2024-04-10",
    httpClient: Stripe.createFetchHttpClient(),
});

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

Deno.serve(async (req: Request) => {
    if (req.method === "OPTIONS") {
        return new Response(null, {
            headers: {
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Methods": "POST, OPTIONS",
                "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
            },
        });
    }

    try {
        const { order_id } = await req.json();
        if (!order_id) {
            return new Response(JSON.stringify({ error: "order_id is required" }), {
                status: 400,
                headers: { "Content-Type": "application/json" },
            });
        }

        // Fetch order with company data
        const orderRes = await fetch(
            `${supabaseUrl}/rest/v1/service_orders?id=eq.${order_id}&select=id,total_price,company_id,client_id,companies(stripe_account_id)`,
            {
                headers: {
                    apikey: supabaseKey,
                    Authorization: `Bearer ${supabaseKey}`,
                },
            }
        );
        const orders = await orderRes.json();
        const order = orders?.[0];

        if (!order) {
            return new Response(JSON.stringify({ error: "Order not found" }), {
                status: 404,
                headers: { "Content-Type": "application/json" },
            });
        }

        const amount = Math.round((order.total_price || 0) * 100); // Convert BRL to centavos
        if (amount <= 0) {
            return new Response(JSON.stringify({ error: "Invalid order amount" }), {
                status: 400,
                headers: { "Content-Type": "application/json" },
            });
        }

        // Get take rate for this company
        const takeRateRes = await fetch(
            `${supabaseUrl}/rest/v1/rpc/get_company_take_rate`,
            {
                method: "POST",
                headers: {
                    apikey: supabaseKey,
                    Authorization: `Bearer ${supabaseKey}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ p_company_id: order.company_id }),
            }
        );
        const takeRate = await takeRateRes.json();
        const feePercent = typeof takeRate === "number" ? takeRate : 20;
        const applicationFee = Math.round(amount * (feePercent / 100));

        // Get or create Stripe Customer for the client
        const profileRes = await fetch(
            `${supabaseUrl}/rest/v1/profiles?id=eq.${order.client_id}&select=id,stripe_customer_id,first_name,last_name`,
            {
                headers: {
                    apikey: supabaseKey,
                    Authorization: `Bearer ${supabaseKey}`,
                },
            }
        );
        const profiles = await profileRes.json();
        const clientProfile = profiles?.[0];

        let stripeCustomerId = clientProfile?.stripe_customer_id;

        if (!stripeCustomerId) {
            const customer = await stripe.customers.create({
                name: `${clientProfile?.first_name || ""} ${clientProfile?.last_name || ""}`.trim() || "Cliente",
                metadata: { supabase_id: order.client_id },
            });
            stripeCustomerId = customer.id;

            // Save stripe_customer_id
            await fetch(
                `${supabaseUrl}/rest/v1/profiles?id=eq.${order.client_id}`,
                {
                    method: "PATCH",
                    headers: {
                        apikey: supabaseKey,
                        Authorization: `Bearer ${supabaseKey}`,
                        "Content-Type": "application/json",
                        Prefer: "return=minimal",
                    },
                    body: JSON.stringify({ stripe_customer_id: stripeCustomerId }),
                }
            );
        }

        // Build PaymentIntent params
        const paymentIntentParams: Stripe.PaymentIntentCreateParams = {
            amount,
            currency: "brl",
            customer: stripeCustomerId,
            metadata: {
                order_id,
                company_id: order.company_id,
                client_id: order.client_id,
            },
        };

        // If company has Stripe Connect account, add split
        const connectedAccountId = order.companies?.stripe_account_id;
        if (connectedAccountId) {
            paymentIntentParams.application_fee_amount = applicationFee;
            paymentIntentParams.transfer_data = {
                destination: connectedAccountId,
            };
        }

        const paymentIntent = await stripe.paymentIntents.create(paymentIntentParams);

        return new Response(
            JSON.stringify({
                client_secret: paymentIntent.client_secret,
                payment_intent_id: paymentIntent.id,
                amount,
                fee: applicationFee,
                take_rate: feePercent,
            }),
            {
                status: 200,
                headers: {
                    "Content-Type": "application/json",
                    "Access-Control-Allow-Origin": "*",
                },
            }
        );
    } catch (error: any) {
        console.error("Payment Intent Error:", error);
        return new Response(
            JSON.stringify({ error: error.message || "Internal Server Error" }),
            {
                status: 500,
                headers: { "Content-Type": "application/json" },
            }
        );
    }
});
