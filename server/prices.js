'use strict'
// USD per 1M tokens, from each provider's public API price list on 2026-12-22 (Claude: Anthropic's
// first-party rates; GPT: OpenAI's Standard tier; Gemini: Google's Standard paid tier). What a run would cost at API prices: someone on a
// subscription (Claude Max, ChatGPT) does not pay this per token.
// Cache writes default to 1.25x input and cache reads to 0.1x input where a price is not listed.
// shortcut: long-context tiers (Haiku 5.5 over 100K, GPT over 272K, Gemini 3.1 Pro over 200K) use the short-context rate; add a tier if those runs matter.
// Add or correct a price in ~/.hrless/config.json:
//   { "prices": { "gemini-3.8-flash": { "in": 0.3, "out": 2.5, "cacheRead": 0.03 } } }
// A key matches any model whose id contains it; the longest matching key wins.
const BUILTIN = {
  'claude-fable-5-2': { in: 8, out: 40, cacheRead: 0.2 },
  'claude-mythos-5-2': { in: 8, out: 40, cacheRead: 0.2 },
  'claude-fable-5-1': { in: 10, out: 50, cacheRead: 0.25 },
  'claude-mythos-5-1': { in: 10, out: 50, cacheRead: 0.25 },
  'claude-fable-5': { in: 10, out: 50 },
  'claude-mythos-5': { in: 10, out: 50 },
  'claude-opus-5-6': { in: 4, out: 20, cacheRead: 0.2 },
  'claude-opus-5-5': { in: 4, out: 20, cacheRead: 0.2 },
  'claude-opus-5': { in: 5, out: 25 },
  'claude-opus-4-8': { in: 5, out: 25 },
  'claude-opus-4-7': { in: 5, out: 25 },
  'claude-opus-4-6': { in: 5, out: 25 },
  'claude-opus-4-5': { in: 5, out: 25 },
  'claude-opus-4': { in: 15, out: 75 }, // Opus 4 and 4.1
  'claude-sonnet-5-6': { in: 2, out: 10, cacheRead: 0.1 },
  'claude-sonnet-5-5': { in: 2, out: 10, cacheRead: 0.1 },
  'claude-sonnet-5': { in: 2, out: 10 },
  'claude-sonnet-4': { in: 3, out: 15 },
  'claude-haiku-5-5': { in: 0.1, out: 0.5 },
  'claude-haiku-4': { in: 1, out: 5 },
  'gpt-6.3-astra': { in: 8, out: 40, cacheRead: 0.4 },
  'gpt-6.2-astra': { in: 8, out: 40, cacheRead: 0.4 },
  'gpt-6-astra': { in: 10, out: 50, cacheRead: 1 },
  'gpt-6.2-sol': { in: 2, out: 10, cacheRead: 0.1 },
  'gpt-6.1-sol': { in: 2, out: 10, cacheRead: 0.1 },
  'gpt-6-sol': { in: 2, out: 10, cacheRead: 0.2 },
  'gpt-6.1-terra': { in: 1, out: 5, cacheRead: 0.05 },
  'gpt-6-luna': { in: 0.1, out: 0.5, cacheRead: 0.01 },
  'gpt-5.6-sol': { in: 5, out: 30, cacheRead: 0.5 },
  'gpt-5.6-terra': { in: 2, out: 12, cacheRead: 0.2 },
  'gpt-5.6-luna': { in: 0.2, out: 1.2, cacheRead: 0.02 },
  'gpt-5.3-codex': { in: 1.75, out: 14, cacheRead: 0.175 },
  // `until` = an introductory rate, `then` from that day.
  'gemini-3.8-flash': { in: 0.75, out: 3.75, cacheRead: 0.075, until: '2027-01-01', then: { in: 1.5, out: 7.5, cacheRead: 0.15 } },
  'gemini-3.6-flash': { in: 0.75, out: 3.75, cacheRead: 0.075, until: '2027-01-01', then: { in: 1.5, out: 7.5, cacheRead: 0.15 } },
  'gemini-3.5-flash-lite': { in: 0.3, out: 2.5, cacheRead: 0.03 },
  'gemini-3.1-flash-lite': { in: 0.25, out: 1.5, cacheRead: 0.025 },
  'gemini-3.1-pro': { in: 2, out: 12, cacheRead: 0.2 },
  'gemini-3-flash': { in: 0.5, out: 3, cacheRead: 0.05 },
  'gemini-4-carbon': { in: 4, out: 20, cacheRead: 0.2 },
  'gemini-4-argon': { in: 4, out: 20, cacheRead: 0.2 }, // no longer on Google's page; last listed rate
  'gemini-4-neon': { in: 3, out: 15, cacheRead: 0.15 },
  'gemini-4-hydrogen': { in: 1.5, out: 7.5, cacheRead: 0.075 },
  'gemini-helium': { in: 1.5, out: 7.5, cacheRead: 0.075 },
}

function find(model, extra) {
  if (!model) return null
  const table = { ...BUILTIN, ...(extra || {}) }
  let best = null
  for (const k of Object.keys(table)) if (model.includes(k) && (!best || k.length > best.length)) best = k
  const p = best ? table[best] : null
  // shortcut: today's rate prices all past runs too; keep per-run dates if an old run must keep its old price.
  return p && p.until && Date.now() >= Date.parse(p.until) ? p.then : p
}

// use: { in, out, cr, cw } token counts. null when the model has no known price.
function cost(model, use, extra) {
  const p = find(model, extra)
  if (!p || !use) return null
  const n = v => (Number.isFinite(v) ? v : 0)
  const cr = p.cacheRead ?? p.in * 0.1, cw = p.cacheWrite ?? p.in * 1.25
  return (n(use.in) * p.in + n(use.out) * p.out + n(use.cr) * cr + n(use.cw) * cw) / 1e6
}

module.exports = { cost, find }

if (require.main === module) {
  const assert = require('node:assert')
  // 1M input + 1M output on Opus 5.5 = $4 + $20; cache read priced at its listed $0.20.
  assert.strictEqual(cost('claude-opus-5-5', { in: 1e6, out: 1e6 }), 24)
  assert.strictEqual(cost('claude-opus-5-5', { cr: 1e6 }), 0.2)
  // The 5.6 models have their own rate, not the older opus-5 / sonnet-5 one.
  assert.strictEqual(cost('claude-opus-5-6', { in: 1e6, out: 1e6, cr: 1e6 }), 4 + 20 + 0.2)
  assert.strictEqual(cost('claude-sonnet-5-6', { cr: 1e6 }), 0.1)
  // Unlisted cache rates fall back to 0.1x / 1.25x input; longest key wins (opus-5-5 over opus-5).
  assert.strictEqual(cost('claude-opus-5', { cr: 1e6, cw: 1e6 }), 0.5 + 6.25)
  // Codex's GPT-6.2 models, cache reads at their listed rate.
  assert.strictEqual(cost('gpt-6.2-astra', { in: 1e6, out: 1e6, cr: 1e6 }), 8 + 40 + 0.4)
  assert.strictEqual(cost('gpt-6.2-sol', { cr: 1e6 }), 0.1)
  // A config price overrides the built-in one; a model with no price stays null.
  assert.strictEqual(cost('gemini-3.8-flash-high', { in: 1e6 }, { 'gemini-3.8-flash': { in: 0.3, out: 2.5 } }), 0.3)
  assert.strictEqual(cost('gemini-unknown-model', { in: 1e6 }), null)
  // agy model ids carry an effort suffix; Hydrogen's cache reads at its listed $0.075.
  assert.strictEqual(cost('gemini-4-hydrogen-medium', { in: 1e6, out: 1e6, cr: 1e6 }), 1.5 + 7.5 + 0.075)
  // Opus 4 and 4.1 keep their old $15 rate; Opus 4.5 and later are $5.
  assert.strictEqual(cost('claude-opus-4-1-20250805', { in: 1e6 }), 15)
  assert.strictEqual(cost('claude-opus-4-8', { in: 1e6 }), 5)
  // GPT-6 Sol (cache $0.20) is not confused with GPT-6.2 Sol (cache $0.10).
  assert.strictEqual(cost('gpt-6-sol', { cr: 1e6 }), 0.2)
  // A dated rate switches on its day: 3.8 Flash doubles from 2027-01-01.
  const now = Date.now
  Date.now = () => Date.parse('2026-12-31T12:00:00Z'); assert.strictEqual(cost('gemini-3.8-flash-high', { in: 1e6 }), 0.75)
  Date.now = () => Date.parse('2027-01-01T00:00:00Z'); assert.strictEqual(cost('gemini-3.8-flash-high', { in: 1e6 }), 1.5)
  Date.now = now
  console.log('prices: ok')
}
