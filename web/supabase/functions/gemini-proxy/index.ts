import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface ProxyRequestBody {
  mode?: 'chat' | 'vision' | 'meal_parse' | 'meal_parse_items';
  prompt?: string;
  systemContext?: string;
  instruction?: string;
  imageBase64?: string;
  mimeType?: string;
  text?: string;
  lang?: 'ar' | 'en';
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  // Verify caller is an authenticated Supabase user
  const supabaseUrl = Deno.env.get('SUPABASE_URL')?.trim();
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')?.trim();
  const authHeader = req.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    return jsonResponse({ error: 'Missing Authorization token.' }, 401);
  }
  if (supabaseUrl && supabaseAnonKey) {
    const authClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await authClient.auth.getUser();
    if (userErr || !userData?.user) {
      return jsonResponse({ error: 'Unauthorized user session.' }, 401);
    }
  }

  const geminiApiKey = Deno.env.get('GEMINI_API_KEY')?.trim();
  if (!geminiApiKey) {
    return jsonResponse(
      { error: 'GEMINI_API_KEY secret is not configured in Supabase Edge Functions.' },
      500
    );
  }

  try {
    const payload = (await req.json()) as ProxyRequestBody;
    const mode = payload.mode ?? 'chat';

    let parts: Array<Record<string, unknown>> = [];
    let generationConfig: Record<string, unknown> | undefined;

    if (mode === 'vision') {
      const imageBase64 = (payload.imageBase64 ?? '').trim();
      if (!imageBase64) {
        return jsonResponse({ error: 'imageBase64 is required for vision mode.' }, 400);
      }
      const mimeType = payload.mimeType || 'image/jpeg';
      const instruction =
        payload.instruction?.trim() ||
        'Estimate meal name, calories, protein(g), carbs(g), fat(g), and servingInfo from this food image. Return strict JSON: {"name":"","cal":0,"protein":0,"carbs":0,"fat":0,"servingInfo":""}';

      parts = [{ text: instruction }, { inlineData: { mimeType, data: imageBase64 } }];
      generationConfig = { responseMimeType: 'application/json' };
    } else if (mode === 'meal_parse') {
      const text = (payload.text ?? '').trim().slice(0, 500);
      if (!text) {
        return jsonResponse({ error: 'text is required for meal_parse mode.' }, 400);
      }
      const instruction = `Parse this natural meal description into realistic nutritional totals (including Egyptian dishes if mentioned): "${text}". Return strict JSON ONLY: {"name":"","cal":0,"protein":0,"carbs":0,"fat":0}`;
      parts = [{ text: instruction }];
      generationConfig = { responseMimeType: 'application/json' };
    } else if (mode === 'meal_parse_items') {
      const text = (payload.text ?? '').trim().slice(0, 500);
      if (!text) {
        return jsonResponse({ error: 'text is required for meal_parse_items mode.' }, 400);
      }
      const instruction = `Parse this Egyptian/fitness meal text into JSON array of items [{nameAr,nameEn,cal,p,c,f}]. Return JSON only: "${text}"`;
      parts = [{ text: instruction }];
      generationConfig = { responseMimeType: 'application/json' };
    } else {
      const prompt = (payload.prompt ?? '').trim().slice(0, 2000);
      if (!prompt) {
        return jsonResponse({ error: 'prompt is required for chat mode.' }, 400);
      }
      const systemContext =
        payload.systemContext?.trim().slice(0, 2000) || 'You are Amaino Lab AI Fitness Coach.';
      parts = [{ text: `${systemContext}\nUser Question: ${prompt}` }];
    }

    const upstreamRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts }],
          ...(generationConfig ? { generationConfig } : {}),
        }),
      }
    );

    const upstreamJson = await upstreamRes.json();
    if (!upstreamRes.ok) {
      return jsonResponse(
        {
          error: upstreamJson?.error?.message || 'Upstream Gemini request failed',
          status: upstreamRes.status,
        },
        upstreamRes.status
      );
    }

    const replyText: string =
      upstreamJson?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';

    return jsonResponse({
      text: replyText,
      candidates: upstreamJson?.candidates ?? [],
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected proxy error';
    return jsonResponse({ error: message }, 500);
  }
});
