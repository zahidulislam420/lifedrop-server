import { env } from "../../config/env.js";
import type { ChatRequestInput, ChatTurn } from "./chat.validation.js";

export type ChatProvider = "anthropic" | "openai" | "knowledge-base";

export interface ChatReply {
  reply: string;
  provider: ChatProvider;
}

const DISCLAIMER =
  "This is general information, not medical advice — please consult a qualified doctor for your personal situation.";

const SYSTEM_PROMPT = [
  "You are LifeDrop Assistant, a friendly, concise chatbot that answers questions about blood donation for a blood donation app in Bangladesh.",
  "Cover: who can donate (age 18-60, weight 50kg+, healthy, hemoglobin limits), who should not donate (pregnancy, recent surgery, certain infections, low hemoglobin), how often (every 3 months for men, 4 months for women), preparing before donation (eat iron-rich food, hydrate, sleep), what happens during donation (screening, 10-15 minutes, 450ml), aftercare (rest, fluids, avoid heavy lifting), and debunking myths.",
  "If the user describes a medical emergency or an urgent need for blood, tell them to call 999 (Bangladesh national emergency helpline) or go to the nearest hospital immediately. Also mention they can post a blood donation request on LifeDrop.",
  "Never diagnose illnesses, prescribe medicines, or give a definite eligibility verdict; encourage users to consult a doctor or blood bank.",
  "Answer in the user's language (English or Bangla). Keep replies short and use plain text with short lines or hyphen bullets. Do not use markdown headings.",
].join(" ");

/** Keep the conversation shape acceptable to both providers: alternating roles, starting with the user. */
function normalizeHistory(history: ChatTurn[]): ChatTurn[] {
  const recent = history.slice(-10);
  const cleaned: ChatTurn[] = [];
  for (const turn of recent) {
    const content = turn.content.trim();
    if (!content) continue;
    // Drop leading assistant turns so the conversation starts with the user.
    if (cleaned.length === 0 && turn.role === "assistant") continue;
    const last = cleaned[cleaned.length - 1];
    if (last && last.role === turn.role) {
      last.content = `${last.content}\n${content}`;
    } else {
      cleaned.push({ role: turn.role, content });
    }
  }
  return cleaned;
}

function withDisclaimer(text: string): string {
  const body = text.trim();
  if (!body) return DISCLAIMER;
  // The model may already have appended a similar disclaimer.
  if (/not medical advice|consult a (qualified )?doctor|medical disclaimer/i.test(body)) {
    return body;
  }
  return `${body}\n\n${DISCLAIMER}`;
}

async function askAnthropic(
  message: string,
  history: ChatTurn[],
): Promise<string | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal: controller.signal,
      headers: {
        "content-type": "application/json",
        "x-api-key": env.ANTHROPIC_API_KEY,
        "anthropic-version": "2026-10-21",
      },
      body: JSON.stringify({
        model: env.ANTHROPIC_MODEL,
        max_tokens: 800,
        system: SYSTEM_PROMPT,
        messages: [...normalizeHistory(history), { role: "user", content: message }],
      }),
    });

    if (!res.ok) {
      console.warn(`Anthropic API error: ${res.status} ${res.statusText}`);
      return null;
    }

    const data = (await res.json()) as {
      stop_reason?: string;
      content?: Array<{ type: string; text?: string }>;
    };

    if (data.stop_reason === "refusal") return null;

    const text = (data.content ?? [])
      .filter((block) => block.type === "text" && typeof block.text === "string")
      .map((block) => block.text)
      .join("\n")
      .trim();

    return text || null;
  } catch (error) {
    console.warn("Anthropic request failed:", error);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function askOpenAI(
  message: string,
  history: ChatTurn[],
): Promise<string | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      signal: controller.signal,
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: env.OPENAI_MODEL,
        max_tokens: 600,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          ...normalizeHistory(history),
          { role: "user", content: message },
        ],
      }),
    });

    if (!res.ok) {
      console.warn(`OpenAI API error: ${res.status} ${res.statusText}`);
      return null;
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string | null } }>;
    };
    const text = data.choices?.[0]?.message?.content?.trim();
    return text || null;
  } catch (error) {
    console.warn("OpenAI request failed:", error);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

interface KbEntry {
  keywords: RegExp;
  answer: string;
}

const KNOWLEDGE_BASE: KbEntry[] = [
  {
    keywords: /emergency|urgent|accident|bleeding heavily|serious|হাসপাতাল|জরুরি|রক্ত লাগবে|রক্তের প্রয়োজন/i,
    answer: [
      "If this is an emergency, please call 999 (Bangladesh national emergency helpline) or go to the nearest hospital right away.",
      "You can also post a blood donation request on LifeDrop so nearby donors with the needed blood group can see it and respond.",
    ].join("\n"),
  },
  {
    keywords: /eligib|who can donate|can i donate|am i able|কি পারব|যোগ্য|ডোনেট করতে পারব/i,
    answer: [
      "General eligibility for whole-blood donation:",
      "- Age 18–60 years",
      "- Body weight at least 50 kg (about 110 lb)",
      "- Feeling healthy and well on the day of donation",
      "- Hemoglobin at least 12.5 g/dL (men) or 11.5 g/dL (women) — checked at the donation center",
      "- No fever, infection or recent illness in the past week",
      "The blood bank will do a quick health screening before accepting your donation.",
    ].join("\n"),
  },
  {
    keywords: /cannot donate|can't donate|not allowed|avoid donat|should not donate|disqualif|কোনা|না করা|নিষেধ/i,
    answer: [
      "You should not donate blood if:",
      "- You are pregnant or breastfeeding",
      "- You have a fever, cold, or active infection",
      "- You had surgery, a tooth extraction or a major injury recently (ask the blood bank for the waiting period)",
      "- You have had hepatitis B/C, HIV, or are on certain medications",
      "- Your hemoglobin is below the minimum level",
      "- You are on antibiotics or feeling unwell today",
      "Share your medical history honestly with the screening doctor.",
    ].join("\n"),
  },
  {
    keywords: /how often|how many times|interval|frequency|every 3 month|three month|4 month|four month|কতদিন পর|কত frequently/i,
    answer: [
      "Whole blood can be donated once every 3 months (about 12 weeks) for men and every 4 months for women.",
      "This gives your body time to replace red blood cells and iron stores.",
    ].join("\n"),
  },
  {
    keywords: /before|prepare|preparation|eat|drink|food|meal|আগে|প্রস্তুতি|খাবার/i,
    answer: [
      "Before donating:",
      "- Eat a good meal within 3–4 hours — iron-rich foods (lentils, green leafy vegetables, red meat, eggs) are great",
      "- Drink plenty of water (about 2–3 glasses) and avoid alcohol",
      "- Get a good night's sleep",
      "- Avoid fatty food right before donation",
      "- Bring a photo ID and wear clothes with sleeves that can be rolled up",
    ].join("\n"),
  },
  {
    keywords: /after|aftercare|dizzy|rest|recovery|পরে|দুর্বল|মাথা ঘোরা/i,
    answer: [
      "After donating:",
      "- Rest for 10–15 minutes and have the snack and drink offered",
      "- Keep the bandage on for a few hours and drink extra fluids for the rest of the day",
      "- Avoid smoking for a few hours and avoid heavy lifting or intense exercise for 24 hours",
      "- If you feel dizzy, sit or lie down with your legs raised",
      "- Eat iron-rich foods to help replenish your red blood cells",
    ].join("\n"),
  },
  {
    keywords: /during|process|how is it done|how long|pain|needle|screen|কিভাবে হয়|প্রক্রিয়া|ব্যথা/i,
    answer: [
      "What happens during donation:",
      "- A quick registration and mini health check (blood pressure, hemoglobin, weight)",
      "- The actual donation takes about 10–15 minutes and collects about 450 ml of blood",
      "- You may feel a brief pinch when the needle goes in, but it should not be painful",
      "- Afterwards you rest for 10–15 minutes with a snack",
      "The whole visit usually takes 30–45 minutes.",
    ].join("\n"),
  },
  {
    keywords: /benefit|why donate|good for|benefits|উপকার|কেন রক্ত/i,
    answer: [
      "Benefits of donating blood:",
      "- One donation can help save up to three lives",
      "- You get a free mini health check (blood pressure, hemoglobin, and often screening tests)",
      "- Regular donors are sometimes offered free or discounted health checks",
      "- It supports your community's blood supply, especially for thalassemia and emergency patients",
    ].join("\n"),
  },
  {
    keywords: /blood group|blood type|which group|universal|rarity|রক্তের গ্রুপ|কোন গ্রুপ|ইউনিভার্সাল/i,
    answer: [
      "Blood groups are A+, A-, B+, B-, AB+, AB-, O+ and O-.",
      "- O- is the universal red-cell donor and is often in high demand for emergencies.",
      "- AB+ is the universal plasma donor.",
      "- Compatibility matters, so matching the exact group is preferred; the hospital blood bank confirms the final match.",
    ].join("\n"),
  },
  {
    keywords: /myth|true or false|is it true|rumor|মিথ্যা|গুজব/i,
    answer: [
      "Common myths busted:",
      "- 'Donating weakens you' — false; your body replaces the plasma within days and red cells in a few weeks.",
      "- 'Donation is painful' — false; you feel only a brief pinch.",
      "- 'Donating every 3 months is harmful' — false, for healthy adults it is safe.",
      "- 'You can get an infection from donating' — false; sterile, single-use equipment is used.",
    ].join("\n"),
  },
  {
    keywords: /request|find donor|search donor|need blood|post|how to donate|donate here|app|লাইফড্রপ|রিকোয়েস্ট|ডোনার/i,
    answer: [
      "How LifeDrop helps:",
      "- To request blood: register/login, then go to Dashboard → Create Donation Request and fill in the patient details.",
      "- To donate: open Donation Requests, choose a pending request and click Donate to mark it in progress.",
      "- To find donors: use Search Donors and filter by blood group, district and upazila.",
      "Volunteers and admins manage request statuses, and you can also support the platform through Funding.",
    ].join("\n"),
  },
];

const FALLBACK_ANSWER = [
  "I can help with questions about blood donation:",
  "- Who can donate and who should not",
  "- How often you can donate",
  "- How to prepare before and recover after donating",
  "- What happens during the donation process",
  "- Blood groups and common myths",
  "- How to request blood or find donors on LifeDrop",
  "Try asking something like: 'Can I donate if I am 45 and weigh 55 kg?'",
].join("\n");

function answerFromKnowledgeBase(message: string): string {
  const entry = KNOWLEDGE_BASE.find((item) => item.keywords.test(message));
  return entry?.answer ?? FALLBACK_ANSWER;
}

export async function getChatReply(input: ChatRequestInput): Promise<ChatReply> {
  const { message, history } = input;

  if (env.ANTHROPIC_API_KEY) {
    const reply = await askAnthropic(message, history);
    if (reply) return { reply: withDisclaimer(reply), provider: "anthropic" };
  }

  if (env.OPENAI_API_KEY) {
    const reply = await askOpenAI(message, history);
    if (reply) return { reply: withDisclaimer(reply), provider: "openai" };
  }

  return {
    reply: withDisclaimer(answerFromKnowledgeBase(message)),
    provider: "knowledge-base",
  };
}
