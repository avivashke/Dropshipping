/**
 * The Sunday Reset — email content and rendering.
 *
 * Every file in content/emails is one drip email: front matter carries the
 * subject and the day it goes out, the body is plain Markdown-ish text.
 * Editing a file is the whole content workflow; `ops mail drip` does the rest.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { paths } from "./lib";

export type DripEmail = { file: string; subject: string; day: number; markdown: string };

function parse(file: string, raw: string): DripEmail {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(raw);
  if (!match) return { file, subject: file, day: 0, markdown: raw.trim() };

  const meta: Record<string, string> = {};
  for (const line of match[1].split("\n")) {
    const index = line.indexOf(":");
    if (index > 0) meta[line.slice(0, index).trim()] = line.slice(index + 1).trim();
  }

  return {
    file,
    subject: meta.subject || file,
    day: Number(meta.day) || 0,
    markdown: match[2].trim(),
  };
}

export function list(): DripEmail[] {
  if (!existsSync(paths.mail)) return [];
  return readdirSync(paths.mail)
    .filter((file) => file.endsWith(".md"))
    .map((file) => parse(file, readFileSync(join(paths.mail, file), "utf8")))
    .sort((a, b) => a.day - b.day || a.file.localeCompare(b.file));
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function inline(text: string, site: string): string {
  return text
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_match, label: string, href: string) => {
      const url = href.startsWith("/") ? `${site}${href}` : href;
      return `<a href="${url}" style="color:#b5543a;text-decoration:underline">${label}</a>`;
    })
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
}

function toHtml(markdown: string, site: string): string {
  const blocks = markdown.split(/\n{2,}/);

  return blocks
    .map((block) => {
      const lines = block.split("\n");
      if (block.trim() === "---") return `<hr style="border:none;border-top:1px solid #e3d7c3;margin:24px 0" />`;
      if (block.startsWith("## ")) {
        return `<h2 style="font-family:Georgia,serif;font-size:20px;color:#23201c;margin:26px 0 10px">${inline(
          escapeHtml(block.slice(3).trim()),
          site,
        )}</h2>`;
      }
      if (lines.every((line) => line.startsWith("- "))) {
        const items = lines
          .map((line) => `<li style="margin:0 0 6px">${inline(escapeHtml(line.slice(2).trim()), site)}</li>`)
          .join("");
        return `<ul style="margin:0 0 18px;padding-left:20px;color:#5a5248;font-size:15px;line-height:1.7">${items}</ul>`;
      }
      return `<p style="margin:0 0 18px;color:#5a5248;font-size:15px;line-height:1.7">${inline(
        escapeHtml(block.trim()),
        site,
      ).replace(/\n/g, "<br />")}</p>`;
    })
    .join("\n");
}

export function render(email: DripEmail, site: string): string {
  const body = toHtml(email.markdown, site);
  return `<!doctype html><html><body style="margin:0;background:#f7f1e7;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif">
  <div style="max-width:560px;margin:0 auto;padding:32px 24px">
    <p style="letter-spacing:.22em;font-size:11px;font-weight:700;color:#b5543a;margin:0 0 20px">QUIETFOLD</p>
    ${body}
    <hr style="border:none;border-top:1px solid #e3d7c3;margin:26px 0 16px" />
    <p style="color:#8a8178;font-size:11px;line-height:1.7;margin:0">
      Quietfold Studio · <a href="${site}" style="color:#8a8178">the studio</a> · personal-use licence, A4 + US Letter.<br />
      Reply to this email and a person answers. <a href="${site}/shop" style="color:#8a8178">Unsubscribe</a> any time.
    </p>
  </div></body></html>`;
}
