# Kimi K3 로컬 — חיבור ל‑Quietfold (תשתית)

ה环境保护ה (engine) `kimi-k3-in-c` הוא מנוע C99 שמפעיל את Kimi K3 (2.78T פרמטרים) על CPU בודד, עם 8–224 GB זיכרון, ללא GPU. הוא סטרימינג מהדיסק (~1.56 TB משקלים + ~109 GB trunk דחוס).

## דרישות חומרה (ASUS)
- CPU עם AVX2 + FMA (x86‑64) או NEON (arm64).
- 8 GB RAM ומעלה (preset `laptop`/`desktop`).
- ~1.7 TB דיסק פנוי (1.56 TB checkpoint + 109 GB trunk).
- Linux (Ubuntu/Debian) מומלץ; Windows דרך MSYS2 MinGW64; macOS גם נתמך (Homebrew libomp).

## התקנה (על ה‑ASUS)
```bash
cd /path/to/Quietfold
bash scripts/kimi/setup.sh
```
הסקריפט: בודק toolchain → משכפל את הריפו → בונה (`make -j`) → מריץ tests → doctor.

לאחר מכן, הורדת המשקלים (ידני, ~1.56 TB):
```bash
export HF_TOKEN=hf_...   # טוקן עם גישה ל‑moonshotai/Kimi-K3
~/kimi-k3-in-c/scripts/download-model.sh ~/k3model
~/kimi-k3-in-c/scripts/pack-trunk.sh ~/k3model ~/k3trunk
```

## הרצת ה‑bridge
```bash
KIMI_MODEL_DIR=~/k3model KIMI_TRUNK_DIR=~/k3trunk \
  bun scripts/kimi/bridge.ts
# → http://127.0.0.1:8799  (health: GET /health)
```

## חיבור ל‑Quietfold
- פיתוח מקומי: ב‑`.dev.vars` / `.env.local`:
  ```
  KIMI_BASE_URL=http://127.0.0.1:8799
  ```
- הפרודקשן (Cloudflare Worker) לא יכול להגיע ל‑localhost. Чтобы использовать Kimi בפרודקשן יש לחשוף את ה‑bridge דרך tunnel (cloudflared) ולהגדיר `KIMI_BASE_URL` כ‑secret, או להריץ את Quietfold מקומית.
- סדר עדיפות ב‑`src/services/ai.ts`: **Kimi (Tier 0)** → Gemini → Pollinations → OpenRouter → HuggingFace → Template. אם `KIMI_BASE_URL` ריק, מדלגים ל‑Tier 1.

## הערות
- Kimi הוא completion engine ( Fortsetzung ), לא chat server. ה‑bridge שולח את ההודעה האחרונה של המשתמש כ‑prompt ומחזיר את הטקסט שנוצר; `extractJsonObject` מנתח JSON מהתשובה.
- מהירות: ~26 שניות/טוקן ב‑preset laptop. הגבלת `KIMI_GEN` (default 700) keeps latency bounded.
- אין weights bundled; ה‑bridge מחזיר 500 אם הבינארי/модель לא זמינים.

## קבצים שנוספו
- `scripts/kimi/setup.sh` — התקנה
- `scripts/kimi/bridge.ts` — HTTP bridge (OpenAI‑compatible)
- `src/services/ai.ts` — Tier 0 Kimi
- `src/types.ts` — `KIMI_BASE_URL` ב‑Env + provider `'kimi'`
- `.env.example` — `KIMI_BASE_URL`