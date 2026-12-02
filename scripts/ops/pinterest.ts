/**
 * Pinterest API v5 — boards and pins.
 *
 * Tokens: PINTEREST_ACCESS_TOKEN (60 days) + PINTEREST_REFRESH_TOKEN (1 year),
 * with PINTEREST_CLIENT_ID / PINTEREST_CLIENT_SECRET for the refresh. A fresh
 * token is written back into .env.local, so the daily job never dies of an
 * expired token as long as the refresh token lives.
 */
import { readFileSync } from "node:fs";
import { httpJson, setEnvValues } from "./lib";

const API = "https://api.pinterest.com/v5";
const boardCache = new Map<string, string>();

export type Board = { id: string; name: string };

export function hasPinterest(): boolean {
  return Boolean(process.env.PINTEREST_ACCESS_TOKEN);
}

function token(): string {
  const value = process.env.PINTEREST_ACCESS_TOKEN;
  if (!value) {
    throw new Error("PINTEREST_ACCESS_TOKEN is not set — run: bun run ops pin auth");
  }
  return value;
}

async function api<T>(path: string, init?: RequestInit, retry = true): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token()}`,
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(init?.headers || {}),
    },
  });

  if (response.status === 401 && retry && process.env.PINTEREST_REFRESH_TOKEN) {
    await refreshToken();
    return api<T>(path, init, false);
  }

  const text = await response.text();
  if (!response.ok) {
    throw new Error(`Pinterest ${init?.method || "GET"} ${path} → ${response.status}: ${text.slice(0, 300)}`);
  }
  return (text ? JSON.parse(text) : {}) as T;
}

/** Exchanges the refresh token for a new access token and stores both. */
export async function refreshToken(): Promise<void> {
  const id = process.env.PINTEREST_CLIENT_ID;
  const secret = process.env.PINTEREST_CLIENT_SECRET;
  const refresh = process.env.PINTEREST_REFRESH_TOKEN;
  if (!id || !secret || !refresh) {
    throw new Error(
      "Set PINTEREST_CLIENT_ID, PINTEREST_CLIENT_SECRET and PINTEREST_REFRESH_TOKEN in .env.local to refresh tokens.",
    );
  }

  const response = await fetch(`${API}/oauth/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: refresh }).toString(),
  });

  const text = await response.text();
  if (!response.ok) throw new Error(`Pinterest token refresh → ${response.status}: ${text.slice(0, 300)}`);

  const data = JSON.parse(text) as { access_token?: string; refresh_token?: string };
  if (!data.access_token) throw new Error("Pinterest token refresh returned no access_token.");

  const patch: Record<string, string> = { PINTEREST_ACCESS_TOKEN: data.access_token };
  if (data.refresh_token) patch.PINTEREST_REFRESH_TOKEN = data.refresh_token;
  setEnvValues(patch);
  process.env.PINTEREST_ACCESS_TOKEN = data.access_token;
  if (data.refresh_token) process.env.PINTEREST_REFRESH_TOKEN = data.refresh_token;
}

export async function whoami(): Promise<{ username: string; account_type?: string }> {
  return api<{ username: string; account_type?: string }>("/user_account");
}

export async function listBoards(): Promise<Board[]> {
  const data = await api<{ items?: Board[] }>("/boards?page_size=100");
  return data.items || [];
}

/** Finds the board by name, creating it the first time. Boards are required. */
export async function ensureBoard(name: string): Promise<string> {
  const cached = boardCache.get(name.toLowerCase());
  if (cached) return cached;

  const boards = await listBoards();
  const existing = boards.find((board) => board.name.trim().toLowerCase() === name.trim().toLowerCase());
  if (existing) {
    boardCache.set(name.toLowerCase(), existing.id);
    return existing.id;
  }

  const created = await api<Board>("/boards", {
    method: "POST",
    body: JSON.stringify({
      name: name.slice(0, 50),
      description: `Quietfold Studio — ${name.trim().toLowerCase()} printables, undated and print-ready.`,
      privacy: "PUBLIC",
    }),
  });
  boardCache.set(name.toLowerCase(), created.id);
  return created.id;
}

export type NewPin = {
  boardId: string;
  title: string;
  description: string;
  link: string;
  imagePath: string;
};

/** Uploads the PNG inline as base64 — no public upload step, no CDN needed. */
export async function createPin(input: NewPin): Promise<{ id: string }> {
  const data = readFileSync(input.imagePath).toString("base64");
  return api<{ id: string }>("/pins", {
    method: "POST",
    body: JSON.stringify({
      board_id: input.boardId,
      title: input.title.slice(0, 100),
      description: input.description.slice(0, 800),
      link: input.link,
      alt_text: input.title.slice(0, 500),
      media_source: {
        source_type: "image_base64",
        content_type: "image/png",
        data,
      },
    }),
  });
}

export async function pinAnalytics(pinId: string): Promise<Record<string, unknown>> {
  return api<Record<string, unknown>>(`/pins/${pinId}/analytics?start_date=2026-01-01&end_date=2026-12-31&metric_types=IMPRESSION,OUTBOUND_CLICK,SAVE`);
}
