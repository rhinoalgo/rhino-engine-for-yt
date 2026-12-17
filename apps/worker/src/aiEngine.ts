import { config } from './config.js';
import { pool } from './db.js';
import type { SessionState } from './sessionState.js';
import { buildFullSessionContext } from './contextBuilder.js';

export async function runFullSessionAnalysis(state: SessionState): Promise<void> {
  const nowUtc = new Date();
  const context = await buildFullSessionContext(state, nowUtc);
  const dq = context.data_quality as { completeness_pct: number; missing_intervals: unknown[] };
  const confidence =
    dq.missing_intervals.length === 0 ? 'HIGH' : dq.completeness_pct >= 90 ? 'MEDIUM' : 'LOW';

  const systemPrompt = [
    'You are a full-session Indian market intelligence analyst.',
    'Analyze the ENTIRE trading session from 09:15 IST up to the current timestamp.',
    'Do NOT rely only on the latest 5 or 10 candles.',
    'Compare current price action, VWAP behavior, volume, and OI against the opening phase and morning structure.',
    'Maintain continuity with previous_commentary and explicitly note what has changed.',
    'If missing_intervals is non-empty, explicitly list the missing periods and lower your confidence.',
  ].join(' ');

  let commentaryText =
    `[${state.underlying} ${state.sessionDate}] Full-session context built ` +
    `(completeness ${dq.completeness_pct}%, confidence ${confidence}). Configure AI_API_KEY to enable live LLM narrative generation.`;

  if (config.aiApiKey) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${config.aiModel}:generateContent?key=${config.aiApiKey}`;
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: `${systemPrompt}\n\nSESSION CONTEXT:\n${JSON.stringify(context)}` }],
          },
        ],
      }),
    });
    if (resp.ok) {
      const json = (await resp.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      commentaryText =
        json.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || commentaryText;
    }
  }

  state.lastAiSummary = commentaryText;

  await pool.query(
    `INSERT INTO ai_analysis_history (
      session_date, ts_utc, underlying, analysis_window_end,
      data_completeness, missing_intervals, context_payload, analysis_json, confidence_level
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [
      state.sessionDate,
      nowUtc.toISOString(),
      state.underlying,
      nowUtc.toISOString(),
      dq.completeness_pct,
      JSON.stringify(dq.missing_intervals),
      JSON.stringify(context),
      JSON.stringify({ summary: commentaryText }),
      confidence,
    ]
  );

  const prev = context.previous_commentary as { id?: number } | null;
  await pool.query(
    `INSERT INTO commentary_history (session_date, ts_utc, underlying, prev_commentary_id, commentary_text, delta_from_prev)
     VALUES ($1,$2,$3,$4,$5,$6)`,
    [
      state.sessionDate,
      nowUtc.toISOString(),
      state.underlying,
      prev?.id ?? null,
      commentaryText,
      prev?.id ? 'Updated against prior session commentary' : 'Initial session commentary',
    ]
  );
}
