/**
 * Élias answers. Safety first: emergency wording is detected locally and never
 * routed to a delayed answer. When VITE_ASSISTANT_ENDPOINT is set (Supabase Edge
 * Function, see README), questions go to the server-side LLM; otherwise a small
 * local, non-diagnostic knowledge base answers so the demo always works.
 */
export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  kind?: 'info' | 'emergency';
  links?: { label: string; href: string }[];
}

const EMERGENCY = [
  'chest pain', 'chest pressure', "can't breathe", 'cannot breathe', 'short of breath', 'difficulty breathing',
  'stroke', 'face drooping', 'slurred speech', 'numb on one side', 'unconscious', 'fainted', 'seizure',
  'severe bleeding', 'bleeding a lot', 'suicid', 'kill myself', 'end my life', 'overdose', 'worst headache',
  'douleur thoracique', 'respirer', 'avc', 'perte de connaissance', 'saigne beaucoup', 'me suicider',
];

export function isEmergency(text: string) {
  const t = text.toLowerCase();
  if (/chest|poitrine|thorax/.test(t) && /pain|pressure|tight|sharp|stabbing|burning|douleur|serr/.test(t)) return true;
  return EMERGENCY.some((k) => t.includes(k));
}

const EMERGENCY_REPLY: ChatMessage = {
  role: 'assistant',
  kind: 'emergency',
  text:
    'What you describe may need urgent care. Please call emergency services now: 112 (EU) or 15 (SAMU, France). ' +
    'If you are in crisis or thinking about harming yourself, call 3114 (France) or 112. Do not wait for a follow-up in SIGNAL.',
};

interface Topic {
  keys: string[];
  text: string;
  links?: ChatMessage['links'];
}

const TOPICS: Topic[] = [
  {
    keys: ['what should i note', 'what should i write', 'noter'],
    text:
      'Good idea to write it down. Note: when it started, how strong it is (0–10), whether it is constant or comes and goes, what makes it better or worse, and how it affects your day (sleep, work, walking). ' +
      'Add it as an observation on that area, and schedule a follow-up so you can see how it changes. If it persists, worsens or worries you, talk to a healthcare professional.',
  },
  {
    keys: ['back', 'lumbar', 'dos'],
    text:
      'Back discomfort is very common, and its causes vary. I can’t tell you what is causing yours, but a clear record helps your doctor: ' +
      'when it started, intensity (0–10), what makes it better or worse, and how it affects daily activities. ' +
      'Tap the lower-back region on the body map to log it. If it persists, keeps getting worse, or comes with numbness, weakness, fever or trouble passing urine, see a professional promptly.',
    links: [{ label: 'NHS — Back pain', href: 'https://www.nhs.uk/conditions/back-pain/' }],
  },
  {
    keys: ['sleep', 'tired', 'fatigue', 'energy', 'sommeil'],
    text:
      'Energy and sleep are tracked in your functional check-ins. Logging them a few times a week shows trends over time. ' +
      'Persistent fatigue is worth discussing with a professional, especially if it is new or limits your day.',
    links: [{ label: 'NHS — Tiredness and fatigue', href: 'https://www.nhs.uk/conditions/tiredness-and-fatigue/' }],
  },
  {
    keys: ['follow', 'reminder', 'suivi'],
    text:
      'After you log a non-urgent observation, you can schedule a follow-up. I’ll ask how it has changed (resolved, improved, unchanged, worsened) and add it to the same history. ' +
      'A follow-up date never means waiting is medically safe — if things worsen, seek care sooner.',
  },
  {
    keys: ['doctor', 'appointment', 'question', 'report', 'médecin', 'consultation'],
    text:
      'I can help you prepare. Useful questions: “What could explain this pattern?”, “What should make me come back sooner?”, “Is there anything I should track?”. ' +
      'The Reports page turns your observations into a printable summary, clearly marked as patient-reported.',
  },
  {
    keys: ['diagnos', 'what do i have', 'is it serious', 'cancer', 'grave'],
    text:
      'I can’t give a diagnosis or say how serious something is — only a professional who examines you can. ' +
      'What I can do is help you describe it precisely and keep a history, so that conversation is easier.',
  },
  {
    keys: ['medication', 'pill', 'dose', 'ibuprofen', 'paracetamol', 'médicament'],
    text:
      'I can’t recommend medication or doses. A pharmacist or doctor can advise you based on your health and other treatments. ' +
      'You can note any medication you take in the observation, which helps them.',
  },
  {
    keys: ['how', 'use', 'start', 'body map', 'log'],
    text:
      'Start on the Body Map: tap the region that bothers you, answer a few short questions, and the observation is saved to your timeline. ' +
      'Over time you’ll see patterns, follow-ups and a report you can share with a professional.',
  },
];

const FALLBACK =
  'I’m here to help you record and understand your own observations — not to diagnose. ' +
  'Try asking about logging a symptom, follow-ups, sleep and energy tracking, or preparing questions for your doctor.';

function localAnswer(question: string): ChatMessage {
  const q = question.toLowerCase();
  const topic = TOPICS.find((t) => t.keys.some((k) => q.includes(k)));
  return { role: 'assistant', kind: 'info', text: topic?.text ?? FALLBACK, links: topic?.links };
}

export async function askElias(history: ChatMessage[]): Promise<ChatMessage> {
  const question = history[history.length - 1]?.text ?? '';
  if (isEmergency(question)) return EMERGENCY_REPLY;

  const endpoint = import.meta.env.VITE_ASSISTANT_ENDPOINT as string | undefined;
  if (endpoint) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history.map(({ role, text }) => ({ role, text })) }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { reply: string; links?: ChatMessage['links'] };
      return { role: 'assistant', kind: 'info', text: data.reply, links: data.links };
    } catch (err) {
      console.warn('[Elias] endpoint failed, using local answers', err);
    }
  }
  await new Promise((r) => setTimeout(r, 900 + Math.random() * 600)); // lets Élias "take notes"
  return localAnswer(question);
}
