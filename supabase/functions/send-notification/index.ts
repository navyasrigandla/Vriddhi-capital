import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { trigger_type, invoice_id, channel, recipient, message_preview, client_name, invoice_number, total_amount, due_date } = body;

    // In a production environment, this would call:
    // - Email: SMTP/Resend/SendGrid API
    // - Telegram: Bot API sendMessage
    // - WhatsApp: Twilio/Business API
    //
    // Since we don't have real API keys configured, we simulate the send
    // and return a success response that the frontend logs.

    const simulatedResponse = {
      success: true,
      simulated: true,
      trigger_type,
      invoice_id,
      channel,
      recipient,
      message_preview,
      sent_at: new Date().toISOString(),
      note: "This is a simulated notification. In production, configure SMTP_EMAIL, SMTP_PASSWORD, and TELEGRAM_BOT_TOKEN secrets.",
    };

    return new Response(JSON.stringify(simulatedResponse), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
