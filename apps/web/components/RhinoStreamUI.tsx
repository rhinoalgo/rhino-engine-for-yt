'use client';

import React, { useEffect, useMemo, useState } from 'react';

export interface SessionStat {
  underlying: string;
  open_price: string | number | null;
  running_high: string | number | null;
  running_low: string | number | null;
  close_price?: string | number | null;
  session_vwap: string | number | null;
  vwap_crossovers: number | null;
  vwap_rejections: number | null;
  cum_volume: string | number | null;
  trend_state: string | null;
}

export interface CommentaryRow {
  underlying: string;
  ts_utc: string;
  commentary_text: string;
  delta_from_prev?: string | null;
}

export interface QualityRow {
  component: string;
  severity: string;
  message: string;
  ts_utc: string;
}

export interface DashboardPayload {
  session_date_ist: string;
  public_broadcast_mode: boolean;
  stats: SessionStat[];
  commentary: CommentaryRow[];
  data_quality: QualityRow[];
  error: string | null;
}
