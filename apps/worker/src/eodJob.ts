import { pool } from './db.js';
import type { SessionState } from './sessionState.js';
import { runFullSessionAnalysis } from './aiEngine.js';

export async function finalizeSession(state: SessionState): Promise<void> {
  await pool.query(
    `UPDATE market_candles SET is_final = TRUE WHERE session_date = $1 AND symbol = $2`,
    [state.sessionDate, state.underlying]
  );
  await pool.query(
    `UPDATE session_statistics SET is_finalized = TRUE, updated_at = NOW()
     WHERE session_date = $1 AND underlying = $2`,
    [state.sessionDate, state.underlying]
  );
  await runFullSessionAnalysis(state);
}
