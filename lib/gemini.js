// Gemini engine — the "brain" of the workshop.
// Every build runs on the USER'S OWN Google Gemini API key (saved from their
// Settings page and checked against Google before it is stored). The server
// calls the Gemini generateContent API in JSON mode and gets back a title
// plus ONE complete, self-contained HTML document.

const GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'];
const DEFAULT_MODEL = 'gemini-2.5-flash';
const API_BASE = 'https://generativelanguage.googleapis.com/v1beta';

const SYSTEM_INSTRUCTION = [
  'You are the engine inside a personal app builder. The user describes a small web app in plain words; you write it.',
  'Return a title (a short name for the app, no quotes) and html (ONE complete, self-contained HTML document).',
  'Rules for the html:',
  '- Start with <!DOCTYPE html> and include everything in the single file: CSS inside a <style> tag in the head, JavaScript inside a <script> tag at the end of the body.',
  '- No external files, libraries, fonts, or images from the web. Draw any visuals with CSS, emoji, or inline SVG.',
  '- It must work on a phone screen first: big tap targets, readable text, layout that fits a narrow viewport without sideways scrolling.',
  '- Make it a real working app, not a mockup: buttons must do things, inputs must compute, state must update on screen.',
  "- Keep any data the app saves in the page's own memory or localStorage; there is no server behind it.",
  '- No markdown, no code fences, no commentary: the html field is the document itself.',
].join('\n');

function buildPrompt(request, currentHtml) {
  if (!currentHtml) return `Build this app: ${request}`;
  return [
    'Here is the current version of the app:',
    currentHtml,
    '',
    `The user wants this change: ${request}`,
    'Return the full updated app (title and complete html), with the change applied and everything else kept working.',
  ].join('\n');
}

function cleanGenerated(raw) {
  let html = String((raw && raw.html) || '').trim();
  // Defensive: some models still wrap output in a markdown fence.
  const fence = html.match(/^```(?:html)?\s*\n([\s\S]*?)\n?```$/);
  if (fence && fence[1]) html = fence[1].trim();
  if (!/<html[\s>]/i.test(html) && !/<!doctype html/i.test(html)) {
    throw new Error("The builder returned something that isn't a complete app. Try again, or describe the app a little differently.");
  }
  const title = String((raw && raw.title) || '').trim().slice(0, 80) || 'Untitled app';
  return { title, html };
}

// Check a key against Google before saving it. Returns true/false; throws a
// plain-language Error when Google cannot be reached at all.
async function validateKey(apiKey) {
  let res;
  try {
    res = await fetch(`${API_BASE}/models?pageSize=1`, {
      headers: { 'x-goog-api-key': apiKey },
    });
  } catch {
    throw new Error("Couldn't reach Google to check that key. Try again in a moment.");
  }
  return res.ok;
}

// Turn a plain-words request (and optionally the current app HTML) into a
// finished app. Throws plain-language Errors the pages can show as-is.
async function generate(apiKey, model, request, currentHtml) {
  const useModel = GEMINI_MODELS.includes(model) ? model : DEFAULT_MODEL;
  let res;
  try {
    res = await fetch(`${API_BASE}/models/${useModel}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
        contents: [{ role: 'user', parts: [{ text: buildPrompt(request, currentHtml) }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              title: { type: 'STRING' },
              html: { type: 'STRING' },
            },
            required: ['title', 'html'],
          },
          maxOutputTokens: 65536,
        },
      }),
    });
  } catch {
    throw new Error("Couldn't reach Google's Gemini service. Check your connection and try again.");
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      data && typeof data === 'object' && data.error ? String(data.error.message || '') : '';
    if (res.status === 400 && /api key not valid/i.test(message)) {
      throw new Error("Google says that API key isn't valid. Check it in Settings and try again.");
    }
    if (res.status === 429) {
      throw new Error("Gemini's free tier rate limit kicked in. Wait a minute and try again.");
    }
    throw new Error(message ? `Gemini couldn't build that: ${message}` : "Gemini couldn't build that. Try again in a moment.");
  }

  const parts = (data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
  const text = parts.map((p) => p.text || '').join('');
  if (!text) throw new Error('Gemini came back empty on that one. Try describing the app a little differently.');
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("Gemini sent back code I couldn't read. Try again.");
  }
  if (!parsed || typeof parsed !== 'object' || typeof parsed.html !== 'string') {
    throw new Error("Gemini sent back code I couldn't read. Try again.");
  }
  return cleanGenerated(parsed);
}

module.exports = { GEMINI_MODELS, DEFAULT_MODEL, validateKey, generate };
