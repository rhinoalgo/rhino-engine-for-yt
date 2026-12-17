import 'dotenv/config';

export const config = {
  databaseUrl: process.env.DATABASE_URL ?? '',
  upstoxToken: process.env.UPSTOX_ACCESS_TOKEN ?? '',
  niftyKey: process.env.UPSTOX_NIFTY_KEY ?? 'NSE_INDEX|Nifty 50',
  bankniftyKey: process.env.UPSTOX_BANKNIFTY_KEY ?? 'NSE_INDEX|Nifty Bank',
  publicBroadcastMode: process.env.PUBLIC_BROADCAST_MODE === 'true',
  aiApiKey: process.env.AI_API_KEY ?? '',
  aiModel: process.env.AI_MODEL ?? 'gemini-2.5-flash',
  checkpointIntervalMs: Number(process.env.CHECKPOINT_INTERVAL_MS ?? 15000),
  analysisIntervalMs: Number(process.env.ANALYSIS_INTERVAL_MS ?? 300000),
  storageLimitMb: Number(process.env.STORAGE_LIMIT_MB ?? 500),
};

export function getIstDate(date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function getIstMinutesSinceMidnight(date = new Date()): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? 0);
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
  return hour * 60 + minute;
}
