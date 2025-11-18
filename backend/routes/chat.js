const express = require('express');
const router = express.Router();
const https = require('https');

// Simple HTTPS GET helper returning parsed JSON
function httpsGetJSON(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (resp) => {
      let data = '';
      resp.on('data', chunk => data += chunk);
      resp.on('end', () => {
        try { resolve(JSON.parse(data)); } catch (e) { resolve(data); }
      });
    }).on('error', reject);
  });
}

// HTTPS POST helper
function httpsPostJSON({ host, path, headers, body }) {
  return new Promise((resolve, reject) => {
    const req = https.request({ host, path, method: 'POST', headers }, (resp) => {
      let data = '';
      resp.on('data', chunk => data += chunk);
      resp.on('end', () => {
        try { resolve(JSON.parse(data)); } catch (e) { resolve(data); }
      });
    });
    req.on('error', reject);
    req.write(typeof body === 'string' ? body : JSON.stringify(body));
    req.end();
  });
}

async function askOpenAI(prompt) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;
  try {
    const result = await httpsPostJSON({
      host: 'api.openai.com',
      path: '/v1/chat/completions',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: {
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: 'You are a helpful assistant for general knowledge questions.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.2,
        max_tokens: 400
      }
    });
    const text = result?.choices?.[0]?.message?.content?.trim();
    return text || null;
  } catch (e) {
    return null;
  }
}

async function askDuckDuckGo(query) {
  try {
    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_redirect=1&no_html=1`; 
    const json = await httpsGetJSON(url);
    const abstract = json?.AbstractText || json?.Abstract || '';
    const related = Array.isArray(json?.RelatedTopics) ? json.RelatedTopics
      .map(rt => rt?.Text).filter(Boolean).slice(0, 2).join('\n') : '';
    const text = [abstract, related].filter(Boolean).join('\n');
    return text || null;
  } catch (e) { return null; }
}

async function askWikipedia(query) {
  try {
    const title = query.split(/\s+/).slice(0, 6).join(' ');
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
    const json = await httpsGetJSON(url);
    const extract = json?.extract;
    return extract || null;
  } catch (e) { return null; }
}

router.post('/', async (req, res) => {
  const { message } = req.body || {};
  if (!message || typeof message !== 'string') {
    return res.status(400).json({ msg: 'Missing message' });
  }

  try {
    let answer = await askOpenAI(message);
    if (!answer) answer = await askDuckDuckGo(message);
    if (!answer) answer = await askWikipedia(message);
    if (!answer) answer = 'I could not find an answer. Try rephrasing or ask a simpler topic.';

    res.json({ answer });
  } catch (e) {
    console.error('Chat error:', e);
    res.status(500).json({ msg: 'Chat service error' });
  }
});

module.exports = router;