import { gateway } from "./archi.server.mjs";
const recent = new Map()
const model = "alibaba/qwen3.5-flash"
export async function runReview(counts, actor, runtimeToken) {
  if (!actor || !Array.isArray(counts) || counts.length !== 5 ||
      !counts.every(x => Number.isSafeInteger(x) && x >= 0 && x <= counts[0])) throw Error("Invalid scope")
  const [total, due, admin, restricted, both] = counts
  if (total < 1 || total > 250 || both > Math.min(admin, restricted) ||
      admin + restricted - both > total) throw Error("Invalid totals")
  const token = runtimeToken || process.env.VERCEL_OIDC_TOKEN
  if (!token || process.env.QWEN_DISABLED === "1") throw Error("Unavailable")
  const now = Date.now()
  for (const [key, until] of recent) if (until <= now) recent.delete(key)
  if (recent.has(actor) || recent.size >= 500) throw Error("Please wait")
  recent.set(actor, now + 15000)
  const prompt = "Draft exactly three concise English access review actions. Output just three plain lines. Start each with Review, Confirm and Record respectively. End each with a period. No numbers, names, dates or invented facts. Focus on publication and content ownership. Prioritize overlapping risks if present. Aggregate unit counts " + JSON.stringify({total,due,admin,restricted,both})
  const res = await gateway(token,{messages:[{role:"user",content:prompt}],max_tokens:900,temperature:0.2},AbortSignal.timeout(25000))
  if (!res.ok) throw Error("Qwen status "+res.status)
  const result = await res.json()
  const answer = result.choices?.[0]?.message?.content
  if (typeof answer !== "string" || !answer.trim() || answer.length > 1500) throw Error("Incomplete draft")
  return answer.trim()
}

// ArchiGatewayV1
