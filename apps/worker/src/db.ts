import { Pool } from 'pg';
import { config } from './config.js';

export const pool = new Pool({
  connectionString: config.databaseUrl,
  max: 10,
  idleTimeoutMillis: 30000,
});

export async function logQualityIssue(
  sessionDate: string,
  component: string,
  severity: 'INFO' | 'WARN' | 'CRITICAL',
  message: string,
  gapStart?: string | null,
  gapEnd?: string | null,
  metadata?: Record<string, unknown>
): Promise<void> {
  await pool.query(
    `INSERT INTO data_quality_logs
      (session_date, component, severity, gap_start, gap_end, message, metadata_json)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [sessionDate, component, severity, gapStart ?? null, gapEnd ?? null, message, metadata ?? {}]
  );
}

export async function checkStorageQuota(sessionDate: string): Promise<void> {
  const res = await pool.query<{ size_bytes: string }>(
    `SELECT pg_database_size(current_database()) AS size_bytes`
  );
  const usedMb = Number(res.rows[0]?.size_bytes ?? 0) / (1024 * 1024);
  const pct = (usedMb / config.storageLimitMb) * 100;

  if (pct >= 90) {
    await logQualityIssue(
      sessionDate,
      'STORAGE_MONITOR',
      'CRITICAL',
      `Database storage at ${pct.toFixed(1)}% (${usedMb.toFixed(1)} MB / ${config.storageLimitMb} MB). Upgrade or archive old partitions; data will NOT be silently deleted.`
    );
  } else if (pct >= 75) {
    await logQualityIssue(
      sessionDate,
      'STORAGE_MONITOR',
      'WARN',
      `Database storage at ${pct.toFixed(1)}% (${usedMb.toFixed(1)} MB / ${config.storageLimitMb} MB).`
    );
  }
}
