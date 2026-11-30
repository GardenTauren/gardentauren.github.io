// This service only adds optional character flavor. Canonical facts and progression
// remain in the static simulation, so model failure cannot change the incident.
const QUESTIONS = Object.freeze({
  task: ["Qué estabas intentando hacer", "Quería abrir Equipo para buscar una planilla. Trabajo desde casa."],
  symptom: ["Qué pasó exactamente", "El acceso directo no abre; Windows no puede acceder a la ubicación de red. La VPN aparece conectada."],
  timeline: ["Desde cuándo ocurre", "Empezó esta mañana. Ayer funcionó desde la oficina."],
  frequency: ["Cuándo se repite", "Ocurre cada vez que abro esa carpeta desde casa. Internet y correo funcionan."],
  scope: ["A quiénes afecta", "Marina puede entrar desde la oficina. Todavía no pregunté a otros remotos."],
  reproduce: ["Cómo se reproduce", "Conecto la VPN y hago doble clic en Equipo. Windows muestra el error. La ruta es \\\\archivos.lab.example\\equipo."]
});

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Vary": "Origin",
      ...(origin ? { "Access-Control-Allow-Origin": origin } : {})
    }
  });
}

async function handle(request, env) {
  const url = new URL(request.url);
  const origin = request.headers.get("Origin");
  const allowed = env.ALLOWED_ORIGIN;
  if (!allowed || origin !== allowed) return json({ error: "origen no permitido" }, 403);
  if (url.pathname !== "/reply") return json({ error: "ruta no encontrada" }, 404, origin);
  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Max-Age": "600",
        "Vary": "Origin"
      }
    });
  }
  if (request.method !== "POST") return json({ error: "método no permitido" }, 405, origin);
  if (request.headers.get("Content-Type")?.split(";")[0].trim() !== "application/json") return json({ error: "formato inválido" }, 415, origin);
  if (Number(request.headers.get("Content-Length") || 0) > 256) return json({ error: "solicitud demasiado grande" }, 413, origin);
  let body;
  try {
    const raw = await request.text();
    if (raw.length > 256) return json({ error: "solicitud demasiado grande" }, 413, origin);
    body = JSON.parse(raw);
  } catch { return json({ error: "solicitud inválida" }, 400, origin); }
  if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).length !== 1 ||
      !Object.hasOwn(QUESTIONS, body.questionId)) return json({ error: "pregunta inválida" }, 400, origin);

  const model = env.OPENROUTER_MODEL;
  if (!env.OPENROUTER_API_KEY || typeof model !== "string" || !/^[\w./-]+:free$/.test(model)) {
    return json({ error: "diálogo no configurado" }, 503, origin);
  }
  // The rate binding is approximate and local to Cloudflare's location. The free
  // model's own quota and a separate credit-limited key are additional boundaries.
  if (!env.DIALOGUE_RATE) return json({ error: "límite no configurado" }, 503, origin);
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const { success } = await env.DIALOGUE_RATE.limit({ key: ip });
  if (!success) return json({ error: "demasiadas solicitudes" }, 429, origin);

  const [topic, facts] = QUESTIONS[body.questionId];
  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { "Authorization": `Bearer ${env.OPENROUTER_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: "Sos Sofía, usuaria en un caso ficticio de soporte IT argentino. Escribí UNA sola reacción humana de hasta 140 caracteres en español rioplatense. El texto debe poder agregarse después de la respuesta factual. No agregues hechos, diagnósticos, órdenes, direcciones, nombres, pistas ni datos nuevos. Sin markdown ni comillas." },
          { role: "user", content: `Pregunta: ${topic}. Respuesta factual ya mostrada: ${facts}. Escribí sólo una reacción breve sobre la situación.` }
        ],
        max_tokens: 80,
        temperature: 0.45
      }),
      signal: AbortSignal.timeout(4500)
    });
    if (!response.ok) return json({ error: "diálogo temporalmente no disponible" }, 503, origin);
    const data = await response.json();
    const flavor = data?.choices?.[0]?.message?.content?.trim();
    if (typeof flavor !== "string" || !flavor || flavor.length > 160 || /[<>\n\r]|https?:|\b(?:sk-|api[_-]?key|password)\b/i.test(flavor)) {
      return json({ error: "respuesta descartada" }, 503, origin);
    }
    return json({ flavor }, 200, origin);
  } catch {
    return json({ error: "diálogo temporalmente no disponible" }, 503, origin);
  }
}

export default { fetch: handle };
export { handle };
