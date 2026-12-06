import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type { PDFFont, PDFPage, RGB } from "pdf-lib";

export type SizeKey = "a4" | "letter";

export const PAPER: Record<SizeKey, { w: number; h: number }> = {
  a4: { w: 595.28, h: 841.89 },
  letter: { w: 612, h: 792 },
};

export const INK: RGB = rgb(0.137, 0.125, 0.11);
export const BODY: RGB = rgb(0.29, 0.275, 0.255);
export const MUTED: RGB = rgb(0.48, 0.45, 0.41);
export const HAIR: RGB = rgb(0.8, 0.77, 0.72);
export const CLAY: RGB = rgb(0.7, 0.33, 0.22);
export const SAGE: RGB = rgb(0.42, 0.48, 0.41);
export const TINT: RGB = rgb(0.968, 0.953, 0.925);
export const TINT2: RGB = rgb(0.94, 0.917, 0.878);
export const WHITE: RGB = rgb(1, 1, 1);

export type FontKind = "sans" | "bold" | "italic" | "serif";

export type TextOpts = {
  size?: number;
  font?: FontKind;
  color?: RGB;
  align?: "left" | "center" | "right";
  /** used by center / right alignment */
  width?: number;
};

export type FlowOpts = {
  size?: number;
  leading?: number;
  width?: number;
  color?: RGB;
  font?: FontKind;
};

/** A4 / Letter page builder with a top-left origin and a running cursor. */
export class Sheet {
  pdf: PDFDocument;
  page!: PDFPage;
  sans: PDFFont;
  boldFont: PDFFont;
  italicFont: PDFFont;
  serifFont: PDFFont;
  w: number;
  h: number;
  m = 52;
  pageNo = 0;

  constructor(
    pdf: PDFDocument,
    fonts: { sans: PDFFont; bold: PDFFont; italic: PDFFont; serif: PDFFont },
    size: SizeKey,
  ) {
    this.pdf = pdf;
    this.sans = fonts.sans;
    this.boldFont = fonts.bold;
    this.italicFont = fonts.italic;
    this.serifFont = fonts.serif;
    this.w = PAPER[size].w;
    this.h = PAPER[size].h;
  }

  static async create(size: SizeKey): Promise<Sheet> {
    const pdf = await PDFDocument.create();
    const fonts = {
      sans: await pdf.embedFont(StandardFonts.Helvetica),
      bold: await pdf.embedFont(StandardFonts.HelveticaBold),
      italic: await pdf.embedFont(StandardFonts.HelveticaOblique),
      serif: await pdf.embedFont(StandardFonts.TimesRomanBold),
    };
    return new Sheet(pdf, fonts, size);
  }

  get contentW(): number {
    return this.w - this.m * 2;
  }

  fontFor(kind: FontKind = "sans"): PDFFont {
    if (kind === "bold") return this.boldFont;
    if (kind === "italic") return this.italicFont;
    if (kind === "serif") return this.serifFont;
    return this.sans;
  }

  measure(text: string, size: number, kind: FontKind = "sans"): number {
    return this.fontFor(kind).widthOfTextAtSize(text, size);
  }

  addPage(): this {
    this.page = this.pdf.addPage([this.w, this.h]);
    this.pageNo += 1;
    return this;
  }

  text(x: number, yTop: number, text: string, o: TextOpts = {}): this {
    const size = o.size ?? 10;
    const font = this.fontFor(o.font);
    let dx = x;
    if (o.align && o.width) {
      const tw = font.widthOfTextAtSize(text, size);
      dx = o.align === "center" ? x + o.width / 2 - tw / 2 : x + o.width - tw;
    }
    this.page.drawText(text, {
      x: dx,
      y: this.h - yTop - size * 0.8,
      size,
      font,
      color: o.color ?? INK,
    });
    return this;
  }

  line(x1: number, yTop1: number, x2: number, yTop2: number, o: { color?: RGB; width?: number } = {}): this {
    this.page.drawLine({
      start: { x: x1, y: this.h - yTop1 },
      end: { x: x2, y: this.h - yTop2 },
      thickness: o.width ?? 0.7,
      color: o.color ?? HAIR,
    });
    return this;
  }

  rect(
    x: number,
    yTop: number,
    w: number,
    h: number,
    o: { fill?: RGB; stroke?: RGB; lineWidth?: number; radius?: number } = {},
  ): this {
    this.page.drawRectangle({
      x,
      y: this.h - yTop - h,
      width: w,
      height: h,
      color: o.fill,
      borderColor: o.stroke,
      borderWidth: o.stroke ? o.lineWidth ?? 0.7 : undefined,
      ...(o.radius ? { borderOpacity: 1 } : {}),
    });
    return this;
  }

  circle(cx: number, cyTop: number, r: number, o: { fill?: RGB; stroke?: RGB } = {}): this {
    this.page.drawCircle({
      x: cx,
      y: this.h - cyTop,
      size: r,
      color: o.fill,
      borderColor: o.stroke,
      borderWidth: o.stroke ? 0.7 : undefined,
    });
    return this;
  }

  /** Draws wrapped text and returns the y below the last line. */
  flow(x: number, yTop: number, text: string, o: FlowOpts = {}): number {
    const size = o.size ?? 9.5;
    const leading = o.leading ?? size * 1.5;
    const width = o.width ?? this.contentW;
    const font = o.font ?? "sans";
    let y = yTop;
    for (const lineText of this.wrap(text, size, font, width)) {
      this.text(x, y, lineText, { size, font, color: o.color ?? BODY });
      y += leading;
    }
    return y;
  }

  wrap(text: string, size: number, font: FontKind, width: number): string[] {
    const f = this.fontFor(font);
    const out: string[] = [];
    for (const raw of text.split("\n")) {
      const words = raw.split(/\s+/).filter(Boolean);
      if (!words.length) {
        out.push("");
        continue;
      }
      let line = words[0];
      for (const word of words.slice(1)) {
        const candidate = `${line} ${word}`;
        if (f.widthOfTextAtSize(candidate, size) <= width) line = candidate;
        else {
          out.push(line);
          line = word;
        }
      }
      out.push(line);
    }
    return out;
  }

  cursor(yTop?: number, x?: number, width?: number): Cursor {
    return new Cursor(this, x ?? this.m, yTop ?? this.m, width ?? this.contentW);
  }

  footer(label = "printable planner"): this {
    const y = this.h - 34;
    this.line(this.m, y - 10, this.w - this.m, y - 10, { color: HAIR, width: 0.5 });
    this.text(this.m, y, "QUIETFOLD", { size: 7, font: "bold", color: MUTED });
    this.text(this.m, y, `${label} · quietfold.co`, {
      size: 7,
      color: MUTED,
      align: "center",
      width: this.contentW,
    });
    this.text(this.m, y, String(this.pageNo), {
      size: 7,
      color: MUTED,
      align: "right",
      width: this.contentW,
    });
    return this;
  }
}

export class Cursor {
  constructor(
    private s: Sheet,
    public x: number,
    public y: number,
    public w: number,
  ) {}

  get sheet(): Sheet {
    return this.s;
  }

  gap(n: number): this {
    this.y += n;
    return this;
  }

  text(text: string, o: TextOpts = {}): this {
    const size = o.size ?? 10;
    this.s.text(this.x, this.y, text, { ...o, width: this.w });
    this.y += o.size ? size * 1.4 : 14;
    return this;
  }

  para(text: string, o: FlowOpts = {}): this {
    this.y = this.s.flow(this.x, this.y, text, { width: this.w, ...o });
    return this;
  }

  label(text: string, color: RGB = MUTED): this {
    this.s.text(this.x, this.y, text.toUpperCase(), { size: 7.5, font: "bold", color });
    this.y += 13;
    return this;
  }

  serif(text: string, size = 20): this {
    this.s.text(this.x, this.y, text, { size, font: "serif", color: INK });
    this.y += size * 1.35;
    return this;
  }

  rule(o: { color?: RGB; width?: number; gap?: number } = {}): this {
    this.s.line(this.x, this.y, this.x + this.w, this.y, { color: o.color ?? HAIR, width: o.width ?? 0.6 });
    this.y += o.gap ?? 14;
    return this;
  }

  /** Blank writing lines, evenly spaced. */
  lines(count: number, gap = 22, o: { color?: RGB } = {}): this {
    for (let i = 0; i < count; i++) {
      this.s.line(this.x, this.y + 14, this.x + this.w, this.y + 14, { color: o.color ?? HAIR, width: 0.6 });
      this.y += gap;
    }
    return this;
  }

  /** A label followed by writing lines. */
  field(label: string, count = 2, gap = 22): this {
    this.s.text(this.x, this.y, label, { size: 8, font: "bold", color: INK });
    this.y += 12;
    return this.lines(count, gap);
  }

  /** Boxed area with a label and optional inner lines. */
  box(height: number, o: { label?: string; fill?: RGB; lines?: number } = {}): this {
    this.s.rect(this.x, this.y, this.w, height, {
      fill: o.fill ?? TINT,
      stroke: o.fill ? undefined : HAIR,
    });
    let inner = this.y + 12;
    if (o.label) {
      this.s.text(this.x + 10, inner, o.label.toUpperCase(), { size: 7, font: "bold", color: MUTED });
      inner += 14;
    }
    if (o.lines) {
      const usable = height - (inner - this.y) - 12;
      const step = usable / o.lines;
      for (let i = 0; i < o.lines; i++) {
        this.s.line(this.x + 10, inner + step * (i + 1), this.x + this.w - 10, inner + step * (i + 1), {
          color: rgb(0.74, 0.7, 0.64),
          width: 0.7,
        });
      }
    }
    this.y += height + 12;
    return this;
  }

  checks(items: string[], o: { cols?: number; gap?: number; boxed?: boolean } = {}): this {
    const cols = o.cols ?? 1;
    const gap = o.gap ?? 17;
    const colW = this.w / cols;
    const rows = Math.ceil(items.length / cols);
    items.forEach((item, i) => {
      const col = Math.floor(i / rows);
      const row = i % rows;
      const x = this.x + col * colW;
      const y = this.y + row * gap;
      if (o.boxed) {
        this.s.rect(x, y + 1, 8, 8, { stroke: HAIR });
      } else {
        this.s.rect(x, y + 1, 8, 8, { stroke: HAIR });
      }
      this.s.text(x + 13, y, item, { size: 8.5, color: BODY });
    });
    this.y += rows * gap;
    return this;
  }

  /** Table with a tinted header row and blank ruled body rows. */
  table(o: {
    head?: string[];
    rows: number;
    widths: number[];
    rowHeight?: number;
    headerHeight?: number;
    tint?: boolean;
    labels?: string[][];
  }): this {
    const rowH = o.rowHeight ?? 24;
    const headH = o.head ? o.headerHeight ?? 22 : 0;
    const total = o.widths.reduce((a, b) => a + b, 0);
    const cols = o.widths.map((fr) => (fr / total) * this.w);

    if (o.head && o.tint !== false) {
      this.s.rect(this.x, this.y, this.w, headH, { fill: TINT2 });
    }

    let x = this.x;
    o.widths.forEach((_, i) => {
      if (i > 0) this.s.line(x, this.y, x, this.y + headH + rowH * o.rows, { color: HAIR, width: 0.5 });
      x += cols[i];
    });

    if (o.head) {
      let hx = this.x;
      o.head.forEach((label, i) => {
        this.s.text(hx + 7, this.y + 7, label.toUpperCase(), { size: 6.8, font: "bold", color: MUTED });
        hx += cols[i];
      });
    }

    const bodyTop = this.y + headH;
    for (let r = 0; r <= o.rows; r++) {
      this.s.line(this.x, bodyTop + r * rowH, this.x + this.w, bodyTop + r * rowH, { color: HAIR, width: 0.5 });
    }
    this.s.rect(this.x, this.y, this.w, headH + rowH * o.rows, { stroke: HAIR, lineWidth: 0.6 });

    if (o.labels) {
      o.labels.forEach((row, r) => {
        let lx = this.x;
        row.forEach((cell, i) => {
          if (cell) this.s.text(lx + 7, bodyTop + r * rowH + rowH / 2 - 4, cell, { size: 8, color: BODY });
          lx += cols[i] ?? 0;
        });
      });
    }

    this.y = bodyTop + o.rows * rowH + 14;
    return this;
  }

  /** Numbered / plain circles in a grid — for trackers. */
  dots(count: number, o: { cols?: number; size?: number; gapX?: number; gapY?: number; labels?: boolean } = {}): this {
    const cols = o.cols ?? 11;
    const r = o.size ?? 6;
    const gapX = o.gapX ?? this.w / cols;
    const rows = Math.ceil(count / cols);
    for (let i = 0; i < count; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cx = this.x + gapX * col + gapX / 2;
      const cy = this.y + (o.gapY ?? 28) * row + r;
      this.s.circle(cx, cy, r, { stroke: HAIR });
      if (o.labels) {
        this.s.text(cx - 6, cy - 3, String(i + 1), { size: 5.5, color: MUTED });
      }
    }
    this.y += rows * (o.gapY ?? 28);
    return this;
  }
}
