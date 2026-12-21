import type { PdfKind } from '../../types';
import { Sheet, Cursor, INK, MUTED, BODY, HAIR, CLAY, TINT, TINT2 } from "./sheet";

type Opts = { cover?: boolean };

const YEAR_NOTE = "Undated · print a fresh copy any time";

function pageHeader(s: Sheet, title: string, sub?: string): number {
  s.text(s.m, 34, "QUIETFOLD", { size: 7.5, font: "bold", color: CLAY });
  s.text(s.m, 34, "quietfold.co", {
    size: 7.5,
    color: MUTED,
    align: "right",
    width: s.contentW,
  });
  s.line(s.m, 46, s.w - s.m, 46, { color: HAIR, width: 0.5 });
  let y = 68;
  if (title) {
    s.text(s.m, y, title, { size: 21, font: "serif", color: INK });
    y += 26;
  }
  if (sub) {
    y = s.flow(s.m, y, sub, { size: 8.5, color: MUTED, width: s.contentW, leading: 12 }) + 6;
  }
  return y + 6;
}

function simplePage(s: Sheet, title: string, sub: string | undefined, draw: (c: Cursor, y: number) => void) {
  s.addPage();
  const y = pageHeader(s, title, sub);
  draw(s.cursor(y), y);
  s.footer();
}

function coverPage(
  s: Sheet,
  p: { kicker: string; title: string; subtitle: string; bullets: string[]; note?: string },
) {
  s.addPage();
  s.rect(0, 0, s.w, s.h, { fill: TINT });
  s.rect(s.m - 18, 30, s.contentW + 36, s.h - 60, { stroke: HAIR, lineWidth: 0.8 });

  s.text(s.m, 88, p.kicker.toUpperCase(), { size: 8, font: "bold", color: CLAY });
  s.line(s.m, 104, s.m + 52, 104, { color: CLAY, width: 1.2 });

  let y = 150;
  for (const line of s.wrap(p.title, 36, "serif", s.contentW - 40)) {
    s.text(s.m, y, line, { size: 36, font: "serif", color: INK });
    y += 42;
  }
  y += 6;
  y = s.flow(s.m, y, p.subtitle, { size: 11, color: BODY, width: s.contentW - 70, leading: 17 }) + 24;

  const panelTop = y + 6;
  const panelH = 34 + p.bullets.length * 19;
  s.rect(s.m, panelTop, s.contentW, panelH, { fill: undefined, stroke: HAIR, lineWidth: 0.7 });
  s.text(s.m + 16, panelTop + 14, "INSIDE", { size: 7, font: "bold", color: MUTED });
  let by = panelTop + 32;
  p.bullets.forEach((b) => {
    s.rect(s.m + 16, by + 3, 4, 4, { fill: CLAY });
    s.text(s.m + 27, by, b, { size: 9, color: BODY, width: s.contentW - 50 });
    by += 19;
  });

  const footY = Math.min(s.h - 120, panelTop + panelH + 40);
  s.line(s.m, footY, s.m + 40, footY, { color: CLAY, width: 1.2 });
  s.text(s.m, footY + 14, p.note ?? YEAR_NOTE, { size: 8.5, color: MUTED, width: s.contentW });
  s.text(s.m, footY + 30, "Designed by Quietfold Studio", { size: 8.5, color: MUTED, width: s.contentW });
  s.text(s.m, s.h - 78, "A4 + US LETTER  ·  PERSONAL USE LICENCE", {
    size: 7,
    font: "bold",
    color: MUTED,
    width: s.contentW,
  });
}

function howToPage(s: Sheet, title: string, intro: string, steps: { t: string; d: string }[], closing?: string) {
  simplePage(s, title, intro, (c) => {
    steps.forEach((step, i) => {
      c.sheet.circle(c.x + 9, c.y + 8, 10.5, { fill: TINT2 });
      c.sheet.text(c.x + 5, c.y + 4.5, String(i + 1), { size: 9, font: "bold", color: CLAY });
      c.sheet.text(c.x + 28, c.y, step.t, { size: 10, font: "bold", color: INK, width: c.w - 28 });
      c.y += 15;
      c.y = c.sheet.flow(c.x + 28, c.y, step.d, { size: 9, color: BODY, width: c.w - 28 }) + 12;
    });
    if (closing) {
      c.y += 4;
      c.sheet.rect(c.x, c.y, c.w, 54, { fill: TINT });
      c.sheet.flow(c.x + 14, c.y + 14, closing, { size: 8.5, color: MUTED, width: c.w - 28 });
      c.y += 66;
    }
  });
}

/* ───────────────────────── Weekly Reset ───────────────────────── */

function weeklyPages(s: Sheet) {
  howToPage(
    s,
    "How to use this planner",
    "Print one spread per week. Everything else on these pages is optional support.",
    [
      {
        t: "Print at 100%",
        d: "A4 on European paper, US Letter anywhere else. Print a spare — you will want it.",
      },
      {
        t: "Fill the right column first",
        d: "Three priorities before the appointments. If the week goes sideways, those three still make it a good week.",
      },
      {
        t: "Park the interruptions",
        d: "When a thought arrives mid-task, write it on the brain dump page instead of chasing it.",
      },
      {
        t: "Close the week on Sunday",
        d: "Fifteen minutes with the reset checklist at the back. Then the planner is closed, and so is the week.",
      },
    ],
    "No app, no reminders, no notifications. The page is the system.",
  );

  simplePage(
    s,
    "This week",
    "Week of ______________________",
    (c) => {
      const leftW = c.w * 0.6;
      const rightX = c.x + leftW + 22;
      const rightW = c.w - leftW - 22;
      const top = c.y;

      const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
      days.forEach((day) => {
        c.sheet.text(c.x, c.y, day, { size: 8.5, font: "bold", color: INK });
        c.y += 11;
        for (let l = 0; l < 3; l++) {
          c.sheet.line(c.x, c.y + 16 + l * 21, c.x + leftW, c.y + 16 + l * 21, { color: HAIR, width: 0.5 });
        }
        c.y += 66;
      });

      c.gap(2);
      c.label("Remember next week", CLAY);
      c.lines(3, 20);

      const rc = new Cursor(c.sheet, rightX, top, rightW);
      rc.label("Top three", CLAY);
      for (let i = 0; i < 3; i++) {
        rc.sheet.circle(rc.x + 7, rc.y + 6, 7, { stroke: HAIR });
        rc.sheet.text(rc.x + 4, rc.y + 3, String(i + 1), { size: 7, color: MUTED });
        rc.sheet.line(rc.x + 18, rc.y + 14, rc.x + rightW, rc.y + 14, { color: HAIR, width: 0.6 });
        rc.y += 26;
      }
      rc.gap(6);
      rc.label("Habits");
      rc.checks(["", "", "", "", "", ""], { gap: 16 });
      rc.gap(6);
      rc.label("Notes");
      rc.lines(8, 22);
      rc.gap(4);
      rc.label("Win of the week");
      rc.lines(2, 22);
    },
  );

  simplePage(s, "Brain dump", "Everything that is circling in your head. Get it on paper, then pick three.", (c) => {
    const colGap = 20;
    const colW = (c.w - colGap * 2) / 3;
    for (let i = 0; i < 3; i++) {
      const x = c.x + i * (colW + colGap);
      c.sheet.text(x, c.y, ["Now", "Soon", "Someday"][i], { size: 9, font: "bold", color: i === 0 ? CLAY : MUTED });
      for (let l = 0; l < 17; l++) {
        c.sheet.line(x, c.y + 20 + l * 24, x + colW, c.y + 20 + l * 24, { color: HAIR, width: 0.5 });
      }
    }
    c.y += 20 + 17 * 24 + 18;
    c.sheet.rect(c.x, c.y, c.w, 96, { fill: TINT });
    c.sheet.text(c.x + 14, c.y + 14, "THREE THINGS THAT MUST HAPPEN", { size: 7, font: "bold", color: MUTED });
    for (let i = 0; i < 3; i++) {
      c.sheet.circle(c.x + 22, c.y + 40 + i * 17, 5, { stroke: HAIR });
      c.sheet.line(c.x + 34, c.y + 44 + i * 17, c.x + c.w - 20, c.y + 44 + i * 17, { color: HAIR, width: 0.6 });
    }
  });

  simplePage(s, "Meals & groceries", "A week of food, decided once.", (c) => {
    c.table({
      head: ["", "Breakfast", "Lunch", "Dinner"],
      rows: 7,
      widths: [1.1, 2, 2, 2.2],
      rowHeight: 30,
      labels: [["Mon"], ["Tue"], ["Wed"], ["Thu"], ["Fri"], ["Sat"], ["Sun"]],
    });
    c.gap(4);
    c.label("Groceries", CLAY);
    const colW = (c.w - 40) / 3;
    for (let i = 0; i < 3; i++) {
      const x = c.x + i * (colW + 20);
      for (let l = 0; l < 9; l++) {
        c.sheet.rect(x, c.y + 3 + l * 20, 7, 7, { stroke: HAIR });
        c.sheet.line(x + 13, c.y + 12 + l * 20, x + colW, c.y + 12 + l * 20, { color: HAIR, width: 0.5 });
      }
    }
  });

  simplePage(s, "The week in review", "Ten quiet minutes on Sunday. Honest, not tidy.", (c) => {
    c.field("What actually worked this week?", 2);
    c.gap(6);
    c.field("What drained me, and what will I drop next week?", 2);
    c.gap(6);
    c.field("The one small change for next week", 2);
    c.gap(6);
    c.field("Something worth remembering", 2);
    c.gap(14);
    c.label("How full was the week?", CLAY);
    const labels = ["Empty", "Light", "Even", "Full", "Overflowing"];
    const step = c.w / 5;
    labels.forEach((l, i) => {
      c.sheet.circle(c.x + step * i + 12, c.y + 8, 7.5, { stroke: HAIR });
      c.sheet.text(c.x + step * i + 2, c.y + 26, l, { size: 7.5, color: MUTED, width: step - 4 });
    });
    c.y += 52;
    c.gap(10);
    c.box(70, { label: "Next week's first domino", lines: 2 });
  });

  simplePage(s, "The Sunday Reset", "Fifteen minutes, in this order. Then close the notebook.", (c) => {
    const blocks: [string, string[]][] = [
      ["2 minutes · clear the surface", ["Bin the paper that has no job", "Straighten the desk", "One thing back where it belongs"]],
      ["5 minutes · capture", ["Empty your head onto the brain dump page", "Unpack the bag and the pockets", "Photograph anything you must remember"]],
      ["5 minutes · choose", ["Pick three things for the week", "Put one of them in the calendar", "Say no to one thing out loud"]],
      ["3 minutes · look ahead", ["Check the week's appointments", "Decide two dinners", "Write the first hour of Monday"]],
    ];
    blocks.forEach(([title, items]) => {
      c.sheet.text(c.x, c.y, title, { size: 10, font: "bold", color: INK, width: c.w });
      c.y += 16;
      c.checks(items, { gap: 16 });
      c.rule({ gap: 18 });
    });
    c.gap(2);
    c.sheet.rect(c.x, c.y, c.w, 62, { fill: TINT });
    c.sheet.flow(c.x + 14, c.y + 14, "The week does not need to be perfect. It needs to be decided.", {
      size: 11,
      font: "italic",
      color: MUTED,
      width: c.w - 28,
    });
  });
}

/* ───────────────────────── Daily Focus ───────────────────────── */

function dailyPages(s: Sheet) {
  howToPage(
    s,
    "Two minutes to start the day",
    "This page works best printed in a stack and filled in with coffee.",
    [
      { t: "Three priorities, not ten", d: "If everything is a priority, the day chooses for you. Pick three before you open anything." },
      { t: "Block the hours", d: "Write the day into the timeline in pen. Leave one gap — days never run to plan." },
      { t: "Park the rest", d: "Ideas and requests go into the parking lot, not into your attention." },
      { t: "Shut down out loud", d: "Two minutes at the end: what is done, what moves, what you start with tomorrow." },
    ],
    "A page you finish is worth more than a system you abandon.",
  );

  simplePage(s, "The day", "Date  ____________          Word of the day  ______________________", (c) => {
    c.sheet.rect(c.x, c.y, c.w, 106, { fill: TINT });
    c.sheet.text(c.x + 14, c.y + 12, "THREE THINGS THAT MAKE TODAY GOOD", { size: 7, font: "bold", color: MUTED });
    for (let i = 0; i < 3; i++) {
      c.sheet.circle(c.x + 22, c.y + 38 + i * 22, 6, { stroke: HAIR });
      c.sheet.text(c.x + 18, c.y + 34.5 + i * 22, String(i + 1), { size: 6.5, color: MUTED });
      c.sheet.line(c.x + 36, c.y + 42 + i * 22, c.x + c.w - 18, c.y + 42 + i * 22, { color: HAIR, width: 0.6 });
    }
    c.y += 120;

    const colW = (c.w - 26) / 2;
    const hours = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21];
    const half = hours.length / 2;
    for (let col = 0; col < 2; col++) {
      const x = c.x + col * (colW + 26);
      for (let i = 0; i < half; i++) {
        const hour = hours[col * half + i];
        const label = hour < 12 ? `${hour}am` : hour === 12 ? "12pm" : `${hour - 12}pm`;
        c.sheet.text(x, c.y, label, { size: 7.5, color: MUTED });
        c.sheet.line(x + 26, c.y + 8, x + colW, c.y + 8, { color: HAIR, width: 0.5 });
        c.y += 25;
      }
      c.y -= half * 25;
    }
    c.y += half * 25 + 10;

    const rc = c;
    rc.label("Parking lot · not today", CLAY);
    rc.lines(3, 20);
    rc.gap(6);
    rc.label("Notes");
    rc.lines(4, 20);
    rc.gap(6);
    rc.label("One good thing about today", CLAY);
    rc.lines(2, 22);
  });

  simplePage(s, "Focus blocks", "Two blocks of real work. Everything else waits.", (c) => {
    [1, 2].forEach((n) => {
      c.sheet.text(c.x, c.y, `Block ${n}`, { size: 11, font: "bold", color: INK });
      c.sheet.text(c.x, c.y, "start ______  end ______", {
        size: 9,
        color: MUTED,
        align: "right",
        width: c.w,
      });
      c.y += 18;
      c.field("One outcome", 1, 20);
      c.gap(2);
      c.field("What I will ignore until the block ends", 1, 20);
      c.gap(2);
      c.field("Where I got stuck", 2, 20);
      c.gap(14);
      c.rule({ gap: 20 });
    });
    c.label("Sessions completed this week", CLAY);
    c.dots(20, { cols: 10, gapY: 26 });
  });

  simplePage(s, "Shutdown", "Two minutes at the end of the day, so tomorrow starts already decided.", (c) => {
    c.field("Done today (however small)", 3);
    c.gap(6);
    c.field("Left undone — move it or drop it", 2);
    c.gap(6);
    c.field("The one thing I start with tomorrow", 1, 24);
    c.gap(10);
    c.label("Rate the day");
    const labels = ["Rough", "Patchy", "Fine", "Good", "Great"];
    const step = c.w / 5;
    labels.forEach((l, i) => {
      c.sheet.circle(c.x + step * i + 12, c.y + 8, 7.5, { stroke: HAIR });
      c.sheet.text(c.x + step * i, c.y + 26, l, { size: 7.5, color: MUTED, width: step - 4 });
    });
    c.y += 54;
    c.gap(8);
    c.sheet.rect(c.x, c.y, c.w, 58, { fill: TINT });
    c.sheet.flow(c.x + 14, c.y + 14, "Tomorrow is allowed to be a ordinary day. Plan it anyway.", {
      size: 11,
      font: "italic",
      color: MUTED,
      width: c.w - 28,
    });
  });
}

/* ───────────────────────── Habits ───────────────────────── */

function habitPages(s: Sheet) {
  simplePage(s, "Monthly habit grid", "One row per habit. One dot per day. Mark it and move on.", (c) => {
    const labelW = 132;
    const days = 31;
    const dayW = (c.w - labelW) / days;
    const rows = 12;
    const rowH = 26;

    c.sheet.rect(c.x, c.y, c.w, rowH, { fill: TINT2 });
    for (let d = 0; d < days; d++) {
      c.sheet.text(c.x + labelW + d * dayW, c.y + 8, String(d + 1), {
        size: 6,
        color: MUTED,
        align: "center",
        width: dayW,
      });
    }
    c.sheet.text(c.x + 7, c.y + 8, "HABIT", { size: 6.4, font: "bold", color: MUTED });
    c.y += rowH;

    for (let r = 0; r < rows; r++) {
      for (let d = 0; d <= days; d++) {
        c.sheet.line(c.x + labelW + d * dayW, c.y, c.x + labelW + d * dayW, c.y + rowH, {
          color: HAIR,
          width: 0.4,
        });
      }
      c.sheet.line(c.x, c.y + rowH, c.x + c.w, c.y + rowH, { color: HAIR, width: 0.5 });
      c.y += rowH;
    }
    c.sheet.rect(c.x, c.y - rows * rowH - rowH, labelW, rowH * (rows + 1), {});
    c.gap(16);
    c.sheet.flow(c.x, c.y, "Tip: choose three habits, not twelve. Keep the empty rows for later in the year.", {
      size: 8.5,
      color: MUTED,
      width: c.w,
    });
    c.gap(10);
    c.field("This month, the only habit that matters is", 1, 22);
    c.gap(14);
    c.label("Habits to start later", CLAY);
    for (let i = 0; i < 6; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = c.x + col * (c.w / 2);
      const y = c.y + row * 20;
      c.sheet.rect(x, y + 2, 8, 8, { stroke: HAIR });
      c.sheet.line(x + 15, y + 10, x + c.w / 2 - 16, y + 10, { color: HAIR, width: 0.5 });
    }
    c.y += 3 * 20;
    c.gap(12);
    c.box(80, { label: "What usually gets in the way", lines: 2 });
  });

  simplePage(s, "The 66-day tracker", "Habits take about two months to feel automatic. One circle a day.", (c) => {
    c.field("The habit", 1, 26);
    c.gap(4);
    c.field("Why it matters (one line)", 1, 26);
    c.gap(16);
    c.label("Day", CLAY);
    c.dots(66, { cols: 11, size: 8, gapY: 34, labels: true });
    c.gap(18);
    c.sheet.rect(c.x, c.y, c.w, 70, { fill: TINT });
    c.sheet.text(c.x + 14, c.y + 12, "IF I MISS A DAY", { size: 7, font: "bold", color: MUTED });
    c.sheet.flow(c.x + 14, c.y + 28, "Never miss twice. The second miss is the habit you are actually building.", {
      size: 9,
      color: BODY,
      width: c.w - 28,
    });
  });

  simplePage(s, "Weekly habit review", "Five minutes. Keep what works, drop what only looks good.", (c) => {
    c.table({
      head: ["Day", "Habit", "Done", "Note"],
      rows: 7,
      widths: [1, 2.6, 0.7, 3],
    });
    c.gap(4);
    c.field("Which habit was easiest, and why?", 2);
    c.gap(6);
    c.field("Which one keeps slipping — and what is the smallest version of it?", 2);
    c.gap(6);
    c.field("One thing I will make easier next week", 2);
    c.gap(10);
    c.label("Days marked this week");
    c.dots(7, { cols: 7, size: 9, gapY: 26 });
  });
}

/* ───────────────────────── Home systems ───────────────────────── */

function homePages(s: Sheet) {
  simplePage(s, "Weekly routine, by zone", "Twenty minutes a day beats a lost Saturday.", (c) => {
    const zones: [string, string[]][] = [
      ["Zone 1 · Kitchen", ["Wipe the counters and the hob", "Empty the sink before bed", "One shelf or drawer, per week"]],
      ["Zone 2 · Bathroom", ["Spray the shower, squeegee the glass", "Fresh towel day", "Bin and mirror, mid-week"]],
      ["Zone 3 · Living", ["Clear the flat surfaces", "One cushion shake, one hoover", "Nothing lives on the table overnight"]],
      ["Zone 4 · Bedroom", ["Make the bed, open a window", "One laundry load, start to folded", "Ten minutes of nothing on the chair"]],
      ["Zone 5 · Entrance", ["Shoes to the rack", "Post opened and binned", "Tomorrow's bag and keys by the door"]],
    ];
    zones.forEach(([title, items]) => {
      c.sheet.text(c.x, c.y, title, { size: 9.5, font: "bold", color: INK });
      c.y += 15;
      c.checks(items, { gap: 15 });
      c.gap(4);
      c.rule({ gap: 16 });
    });
    c.gap(6);
    c.field("Our house rule", 1, 22);
  });

  simplePage(
    s,
    "The twenty-minute reset",
    "For the weeks when the house has become a to-do list. Set a timer and go in this order.",
    (c) => {
      const rooms: [string, string[]][] = [
        ["Kitchen · 6 minutes", ["Dishes away, sink empty", "Counters and hob wiped", "Bin out if it is full"]],
        ["Bathroom · 4 minutes", ["Toilet, sink and mirror", "Fresh towel", "One sweep of the floor"]],
        ["Living · 6 minutes", ["Clear the flat surfaces", "Cushions and one hoover pass", "Anything that belongs upstairs, upstairs"]],
        ["Bedroom · 4 minutes", ["Bed made", "Clothes to the basket", "Window open for ten minutes"]],
      ];
      rooms.forEach(([title, items]) => {
        c.sheet.text(c.x, c.y, title, { size: 9.5, font: "bold", color: INK });
        c.y += 15;
        c.checks(items, { gap: 16 });
        c.gap(6);
        c.rule({ gap: 16 });
      });
      c.gap(2);
      c.box(74, { label: "Ten minutes before someone arrives", lines: 2 });
    },
  );

  simplePage(s, "Monthly deep clean", "One room at a time, in the order that makes sense.", (c) => {
    const groups: [string, string[]][] = [
      ["Kitchen", ["Oven and hob", "Fridge shelves", "Cupboard fronts", "Bins washed"]],
      ["Bathroom", ["Grout and sealant", "Extractor vent", "Towels at 60°", "Shower head"]],
      ["Living & bedroom", ["Skirting boards", "Under the sofa", "Windows inside", "Mirror and frames"]],
      ["Laundry & storage", ["Machine clean cycle", "Lint filter and hose", "One cupboard decluttered", "Under the bed"]],
    ];
    const colW = (c.w - 22) / 2;
    groups.forEach(([title, items], i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = c.x + col * (colW + 22);
      const y = c.y + row * 170;
      c.sheet.rect(x, y, colW, 156, { stroke: HAIR });
      c.sheet.text(x + 12, y + 12, title, { size: 9.5, font: "bold", color: INK });
      items.forEach((item, j) => {
        c.sheet.rect(x + 12, y + 38 + j * 22, 8, 8, { stroke: HAIR });
        c.sheet.text(x + 25, y + 35 + j * 22, item, { size: 8.5, color: BODY, width: colW - 40 });
      });
    });
    c.y += 2 * 170 + 6;
    c.field("Carry to next month", 1, 22);
    c.gap(12);
    c.label("Supplies to restock", CLAY);
    c.checks(
      ["All-purpose cleaner", "Descaler", "Microfibre cloths", "Bin bags", "Sponges", "Rubber gloves"],
      { cols: 2, gap: 18 },
    );
    c.gap(12);
    c.box(84, { label: "Worth paying someone to do", lines: 2 });
  });

  simplePage(s, "Maintenance log", "Every repair, so you are not guessing in five years.", (c) => {
    c.table({
      head: ["Date", "What was done", "Who", "Cost", "Next due"],
      rows: 15,
      widths: [1, 3.4, 1.2, 0.9, 1],
    });
    c.gap(6);
    c.label("Service dates", CLAY);
    const rowsData: [string, string][] = [
      ["Boiler / heating", ""],
      ["Smoke alarms", ""],
      ["Gutters", ""],
      ["Filters (air / water)", ""],
    ];
    rowsData.forEach(([label]) => {
      c.sheet.text(c.x, c.y, label, { size: 8.5, color: BODY });
      c.sheet.line(c.x + 130, c.y + 8, c.x + c.w, c.y + 8, { color: HAIR, width: 0.5 });
      c.y += 22;
    });
  });

  simplePage(s, "Household inventory", "For insurance claims and for the day the boiler dies.", (c) => {
    c.table({
      head: ["Item", "Room", "Bought", "Warranty until", "Receipt filed"],
      rows: 16,
      widths: [2.6, 1.3, 1, 1.4, 1.2],
    });
    c.gap(4);
    c.field("Serial numbers worth keeping", 2);
  });

  simplePage(s, "Contacts & where things are", "The page you will be glad exists.", (c) => {
    const fields: [string, number][] = [
      ["Emergency", 1],
      ["Doctor / dentist", 1],
      ["Plumber", 1],
      ["Electrician", 1],
      ["Neighbour", 1],
      ["Buildings / landlord", 1],
    ];
    fields.forEach(([label]) => c.field(label, 1, 24));
    c.gap(8);
    c.rule({ gap: 16 });
    c.label("Where things live", CLAY);
    const items = ["Spare keys", "Fuses / trip switch", "Stopcock", "First aid", "Documents", "Spare bulbs"];
    items.forEach((label) => {
      c.sheet.text(c.x, c.y, label, { size: 8.5, color: BODY });
      c.sheet.line(c.x + 130, c.y + 8, c.x + c.w, c.y + 8, { color: HAIR, width: 0.5 });
      c.y += 21;
    });
  });

  simplePage(s, "Seasonal reset", "Four short lists. Do the one that matches the month.", (c) => {
    const seasons: [string, string[]][] = [
      ["Spring", ["Windows and curtains", "Clear one cupboard", "Garden / balcony reset", "Service the boiler"]],
      ["Summer", ["Fridge deep clean", "Patio and outdoor kit", "Holiday list", "Water the plants plan"]],
      ["Autumn", ["Gutters and drains", "Heating on, bleed radiators", "Winter bedding out", "Smoke alarm batteries"]],
      ["Winter", ["Burst-pipe check", "Salt and boots by the door", "Emergency kit", "Plan the quieter months"]],
    ];
    const colW = (c.w - 22) / 2;
    seasons.forEach(([title, items], i) => {
      const x = c.x + (i % 2) * (colW + 22);
      const y = c.y + Math.floor(i / 2) * 170;
      c.sheet.rect(x, y, colW, 156, { fill: i % 2 === 0 ? TINT : undefined, stroke: i % 2 === 0 ? undefined : HAIR });
      c.sheet.text(x + 12, y + 12, title, { size: 10, font: "serif", color: INK });
      items.forEach((item, j) => {
        c.sheet.rect(x + 12, y + 40 + j * 24, 8, 8, { stroke: HAIR });
        c.sheet.text(x + 25, y + 37 + j * 24, item, { size: 8.5, color: BODY, width: colW - 40 });
      });
    });
  });
}

/* ───────────────────────── Budget ───────────────────────── */

function budgetPages(s: Sheet) {
  simplePage(s, "Monthly budget", "Month  ____________________          Fixed first, then everything else.", (c) => {
    const leftW = c.w * 0.44;
    const rightX = c.x + leftW + 24;
    const rightW = c.w - leftW - 24;

    c.sheet.text(c.x, c.y, "Money in", { size: 9.5, font: "bold", color: INK });
    c.y += 16;
    for (let i = 0; i < 5; i++) {
      c.sheet.line(c.x, c.y + 12, c.x + leftW, c.y + 12, { color: HAIR, width: 0.5 });
      c.y += 24;
    }
    c.y += 4;
    c.sheet.rect(c.x, c.y, leftW, 26, { fill: TINT });
    c.sheet.text(c.x + 8, c.y + 8, "Total in", { size: 8, font: "bold", color: MUTED });
    c.y += 44;

    const lc = new Cursor(c.sheet, c.x, c.y, leftW);
    lc.label("Savings & goals", CLAY);
    for (let i = 0; i < 4; i++) {
      lc.sheet.line(lc.x, lc.y + 12, lc.x + leftW, lc.y + 12, { color: HAIR, width: 0.5 });
      lc.y += 24;
    }
    lc.gap(8);
    lc.box(84, { label: "Left over at the end of the month", lines: 2 });

    const rc = new Cursor(c.sheet, rightX, 96, rightW);
    rc.table({
      head: ["Fixed / regular", "Amount"],
      rows: 10,
      widths: [3, 1],
      rowHeight: 24,
      labels: [["Rent / mortgage"], ["Utilities"], ["Phone & internet"], ["Insurance"], ["Subscriptions"], ["Debt payment"], ["Transport"], ["Childcare"], ["Food"], ["Other"]],
    });
    rc.gap(2);
    rc.table({
      head: ["This month only", "Amount"],
      rows: 6,
      widths: [3, 1],
      rowHeight: 24,
    });
  });

  simplePage(s, "Bills & subscriptions", "The quiet leak in every budget.", (c) => {
    c.table({
      head: ["Bill", "Due", "Amount", "Paid", "Cancel?"],
      rows: 16,
      widths: [3, 1, 1, 0.8, 0.8],
    });
    c.gap(6);
    c.label("Subscriptions to review", CLAY);
    c.table({ head: ["Service", "Monthly", "Last used", "Keep or cut"], rows: 8, widths: [2.4, 1, 1.3, 1.3] });
  });

  simplePage(
    s,
    "Irregular costs",
    "The bills that are not monthly are the ones that break the month.",
    (c) => {
      c.para(
        "Write the annual or twice-yearly costs, divide by twelve, and move that amount to savings each month. When the bill lands, the money is already there.",
        { size: 8.5, color: MUTED },
      );
      c.gap(8);
      c.table({
        head: ["Cost", "When due", "Yearly total", "Monthly set-aside"],
        rows: 12,
        widths: [2.7, 1.1, 1.2, 1.4],
        labels: [
          ["Insurance"],
          ["Car service / MOT"],
          ["Registration or road tax"],
          ["Gifts"],
          ["Holidays"],
          ["Home repairs"],
          ["Health / dental"],
          ["School or clubs"],
          ["Annual subscriptions"],
          [""],
          [""],
          [""],
        ],
      });
      c.gap(6);
      c.box(66, { label: "Total to set aside each month", lines: 1 });
    },
  );

  simplePage(s, "Savings goals", "Name it, price it, and give it a monthly number.", (c) => {
    [1, 2, 3].forEach((n) => {
      c.sheet.rect(c.x, c.y, c.w, 168, { stroke: HAIR });
      c.sheet.text(c.x + 14, c.y + 14, `Goal ${n}`, { size: 7, font: "bold", color: CLAY });
      c.field("What is it for", 1, 24);
      c.gap(2);
      c.sheet.line(c.x + 14, c.y + 46, c.x + c.w - 14, c.y + 46, { color: HAIR, width: 0.5 });
      c.sheet.text(c.x + 14, c.y + 58, "Target", { size: 7.5, color: MUTED });
      c.sheet.text(c.x + c.w / 2, c.y + 58, "Saved so far", { size: 7.5, color: MUTED });
      c.sheet.text(c.x + 14, c.y + 78, "Monthly amount", { size: 7.5, color: MUTED });
      c.sheet.line(c.x + 120, c.y + 88, c.x + c.w - 14, c.y + 88, { color: HAIR, width: 0.5 });
      for (let i = 0; i < 10; i++) {
        c.sheet.rect(c.x + 14 + i * ((c.w - 28) / 10), c.y + 118, (c.w - 28) / 10 - 3, 18, { stroke: HAIR });
      }
      c.sheet.text(c.x + 14, c.y + 144, "One box per 10% saved", { size: 7, color: MUTED });
      c.y += 184;
    });
  });

  simplePage(s, "Debt log", "Smallest balance first, or highest rate first. Write down which.", (c) => {
    c.field("My plan", 1, 22);
    c.gap(10);
    c.table({
      head: ["Creditor", "Balance", "Rate", "Minimum", "Paid", "New balance"],
      rows: 12,
      widths: [2.4, 1.2, 0.8, 1, 1, 1.3],
    });
    c.gap(6);
    c.box(64, { label: "Total debt, this month", lines: 1 });
  });

  simplePage(s, "Monthly check-in", "Ten minutes on the first of the month.", (c) => {
    c.field("Did the month go where I expected?", 2);
    c.gap(6);
    c.field("The one expense I would take back", 2);
    c.gap(6);
    c.field("One cost I can lower next month", 2);
    c.gap(6);
    c.field("What I am grateful I spent money on", 2);
    c.gap(12);
    c.table({ head: ["Budget", "Actual", "Difference"], rows: 5, widths: [2.4, 1.2, 1.2] });
  });

  simplePage(s, "The year at a glance", "Twelve rows, filled in as you go. Patterns show up by spring.", (c) => {
    c.table({
      head: ["Month", "In", "Out", "Saved", "Note"],
      rows: 13,
      widths: [1.4, 1, 1, 1, 3],
      labels: [
        ["Jan"], ["Feb"], ["Mar"], ["Apr"], ["May"], ["Jun"],
        ["Jul"], ["Aug"], ["Sep"], ["Oct"], ["Nov"], ["Dec"], ["Year"],
      ],
    });
    c.gap(6);
    c.sheet.rect(c.x, c.y, c.w, 58, { fill: TINT });
    c.sheet.flow(c.x + 14, c.y + 14, "This is a planning page, not financial advice. For decisions with real consequences, talk to a qualified adviser.", {
      size: 8,
      color: MUTED,
      width: c.w - 28,
    });
  });
}

/* ───────────────────────── Free checklist ───────────────────────── */

function freePages(s: Sheet) {
  simplePage(s, "The fifteen-minute Sunday reset", "Print this one page. Do it tonight.", (c) => {
    const blocks: [string, string[]][] = [
      ["Clear · 3 minutes", ["Bin the paper with no job", "Clear the kitchen table", "One pile back where it lives"]],
      ["Capture · 4 minutes", ["Empty your head onto paper", "Unpack bags and pockets", "Photograph what you must remember"]],
      ["Choose · 5 minutes", ["Pick three things for the week", "Put one in the calendar", "Say no to one thing"]],
      ["Look ahead · 3 minutes", ["Check appointments", "Decide two dinners", "Write Monday's first hour"]],
    ];
    blocks.forEach(([title, items]) => {
      c.sheet.text(c.x, c.y, title, { size: 10.5, font: "bold", color: INK });
      c.y += 17;
      c.checks(items, { gap: 17 });
      c.gap(4);
      c.rule({ gap: 18 });
    });
    c.gap(4);
    c.sheet.rect(c.x, c.y, c.w, 66, { fill: TINT });
    c.sheet.text(c.x + 14, c.y + 14, "THE HOUSE RESET", { size: 7, font: "bold", color: MUTED });
    c.sheet.flow(c.x + 14, c.y + 28, "Sink empty · bin out · one load of laundry started · tomorrow's clothes out", {
      size: 9,
      color: BODY,
      width: c.w - 28,
    });
  });
}

/* ───────────────────────── Gentle Weekly Reset (viral hero) ───────────────────────── */

function resetPages(s: Sheet) {
  howToPage(
    s,
    "How to use — the 20-minute rule",
    "One room a day. Set a timer for 20 minutes. When it dings, you stop — even if it is not perfect.",
    [
      { t: "Print the fridge page first", d: "Week of ______ on the fridge. One zone a day, ticked in pen. That page sells the habit." },
      { t: "Do the room page, not the whole house", d: "Kitchen Monday, bathroom Tuesday — each room has its own 20-minute checklist." },
      { t: "Morning + evening, 5 minutes each", d: "The two tiny checklists stop mess from becoming a project." },
      { t: "Guests coming? Use the 10-minute page", d: "Bathroom, surfaces, smells, light. Doors can shake, but people only see five things." },
      { t: "Full house? Do zones in order", d: "Kitchen, bathroom, living, bedroom, entrance — the order that makes the biggest difference first." },
    ],
    "A house that is 80% reset every day beats a house that is 100% reset once a month.",
  );

  simplePage(s, "The fridge weekly reset", "Print, pin to fridge, tick in pen. Week of ______________________", (c) => {
    c.table({
      head: ["Day", "20-min zone", "Done", "One thing left for tomorrow"],
      rows: 7,
      widths: [1, 2.2, 0.7, 3.2],
      rowHeight: 32,
      labels: [["Mon"], ["Tue"], ["Wed"], ["Thu"], ["Fri"], ["Sat"], ["Sun"]],
    });
    c.gap(2);
    c.field("Deep zone this week (pick one, not all)", 1, 22);
    c.gap(4);
    c.field("Groceries / laundry / bins — the three jobs that always slip", 2);
    c.gap(6);
    c.box(66, { label: "One rule that keeps this house calm", lines: 1 });
  });

  simplePage(s, "Morning reset (5 min)", "Do before your phone. Coffee is allowed after step 3.", (c) => {
    c.checks(["Make beds, open one window", "Empty dishwasher / start one load", "Clear kitchen counters", "Wipe bathroom sink + mirror", "Bin the overnight pile", "Shoes, keys, bag by the door", "Write today's ONE must-do"], { gap: 20 });
    c.gap(8);
    c.rule({ gap: 16 });
    c.field("Today's must-do", 1, 24);
    c.gap(6);
    c.box(70, { label: "If today goes sideways, this still makes it a win", lines: 1 });
  });

  simplePage(s, "Evening reset (5 min)", "The page that makes tomorrow morning easy.", (c) => {
    c.checks(["Dishes away, sink empty", "Surfaces cleared to one basket", "Tomorrow's clothes + bag out", "Bathroom towel + bin check", "Front door locked, lights off", "Phone on charge outside the bed", "Write tomorrow's first task"], { gap: 20 });
    c.gap(8);
    c.rule({ gap: 16 });
    c.field("Tomorrow's first task", 1, 24);
    c.gap(4);
    c.sheet.rect(c.x, c.y, c.w, 62, { fill: TINT });
    c.sheet.flow(c.x + 14, c.y + 14, "Done is a closed sink, clear counters, and a bag by the door. That is enough.", { size: 10, font: "italic", color: MUTED, width: c.w - 28 });
  });

  const rooms: [string, string[]][] = [
    ["Kitchen reset (20 min)", ["Counters + hob wiped", "Sink empty, kettle filled", "Fridge: toss one expired item", "Take out bins if full", "Floor sweep (dry goods only)", "One drawer or shelf emptied"]],
    ["Bathroom reset (20 min)", ["Toilet, sink, mirror", "Shower sprayed + squeegeed", "Fresh towel out", "Bin + empty toilet roll", "Floor sweep + mat shake", "One cupboard declutter"]],
    ["Living reset (20 min)", ["Clear every flat surface", "Cushions shaken, one hoover pass", "Remote + chargers in one tray", "Coasters, mail, recycling sorted", "Lamp + window sill wipe", "One pile back where it lives"]],
    ["Bedroom reset (20 min)", ["Strip + remake bed", "Dirty clothes to basket", "Lamp on, curtains open", "Dresser cleared in 3 piles", "Floor sweep", "Window open 10 minutes"]],
    ["Entrance reset (20 min)", ["Shoes to rack, coats hung", "Post opened, binned, filed", "Keys + wallet in one spot", "Bag packed for tomorrow", "Umbrella + bin check", "Lightbulb tested, batteries logged"]],
  ];
  rooms.forEach(([title, items]) => {
    simplePage(s, title, "Timer on 20 minutes. Stop when it dings.", (c) => {
      c.checks(items, { gap: 22 });
      c.gap(10);
      c.rule({ gap: 16 });
      c.field("What I will buy / replace (write it, do not go now)", 2);
      c.gap(6);
      c.box(74, { label: "Bought / fixed / booked", lines: 1 });
    });
  });

  simplePage(s, "10-minute guests-are-coming reset", "For the knock at the door. In this order.", (c) => {
    const blocks: [string, string[]][] = [
      ["Minutes 0-3 · Bathroom", ["Lid down, sink wiped, mirror wiped", "Fresh hand towel out", "Bin emptied"]],
      ["Minutes 3-6 · Kitchen", ["Counters cleared, dishes in sink", "Bin out if it smells", "One wipe of the hob"]],
      ["Minutes 6-8 · Living", ["Surfaces cleared to a basket", "Cushions up, lamp on", "Shoes to the rack"]],
      ["Minutes 8-10 · Air + light", ["Open windows / light a candle", "Coats on hooks, hallway clear", "Breathe. Open the door."]],
    ];
    blocks.forEach(([title, items]) => {
      c.sheet.text(c.x, c.y, title, { size: 10, font: "bold", color: INK });
      c.y += 16;
      c.checks(items, { gap: 16 });
      c.gap(6);
      c.rule({ gap: 16 });
    });
  });

  simplePage(s, "Brain dump", "Everything in your head, on paper, in 3 minutes.", (c) => {
    c.lines(14, 24);
    c.gap(4);
    c.field("Three things that must happen this week", 2);
  });

  simplePage(s, "12-week reset tracker", "One dot per week you did at least 4 zones. Perfect is not the point.", (c) => {
    c.dots(84, { cols: 12, size: 9, gapY: 34 });
    c.gap(10);
    c.field("Weeks marked", 1, 22);
    c.gap(6);
    c.box(70, { label: "What made a marked week easy?", lines: 1 });
  });

  simplePage(s, "Monthly deep zone", "One deep zone a month. Circle it, date it, do 20 minutes at a time.", (c) => {
    c.checks(["Fridge deep clean + list", "Oven + extractor", "Wardrobe swap (season)", "Under-bed / storage boxes", "Windows inside", "Cupboard + pantry reset"], { cols: 2, gap: 20 });
    c.gap(8);
    c.table({ head: ["Month", "Deep zone", "Done"], rows: 12, widths: [1.2, 3, 0.8], labels: [["Jan"],["Feb"],["Mar"],["Apr"],["May"],["Jun"],["Jul"],["Aug"],["Sep"],["Oct"],["Nov"],["Dec"]] });
  });

  simplePage(s, "Notes", "Dot grid for the rest.", (c) => {
    const step = 18;
    const cols = Math.floor(c.w / step);
    const rows = Math.floor((s.h - c.y - 56) / step);
    for (let r = 0; r < rows; r++) {
      for (let i = 0; i < cols; i++) {
        c.sheet.circle(c.x + i * step + step / 2, c.y + r * step + step / 2, 0.65, { fill: HAIR });
      }
    }
  });
}

/* ───────────────────────── Exports ───────────────────────── */

export const RENDERERS: Record<Exclude<PdfKind, "bundle">, (s: Sheet, o?: Opts) => void> = {
  weekly: (s, o) => {
    if (o?.cover !== false) {
      coverPage(s, {
        kicker: "Quietfold Studio · Planner 01",
        title: "The Weekly Reset Planner",
        subtitle:
          "One page a week. Everything out of your head, onto paper, and into a week you can actually see.",
        bullets: [
          "The weekly spread — seven days, three priorities",
          "Brain dump and the next-week list",
          "Meal plan with a grocery column",
          "The week in review",
          "The fifteen-minute Sunday Reset",
        ],
        note: "Undated · A4 + US Letter · 7 pages",
      });
    }
    weeklyPages(s);
  },
  daily: (s, o) => {
    if (o?.cover !== false) {
      coverPage(s, {
        kicker: "Quietfold Studio · Planner 02",
        title: "The Daily Focus Planner",
        subtitle: "One clear day at a time. Three priorities, two focus blocks, one honest shutdown.",
        bullets: [
          "The daily page with an hourly timeline",
          "Top three, plus a parking lot for the rest",
          "Two focus blocks with a distraction log",
          "The two-minute shutdown",
        ],
        note: "Undated · A4 + US Letter · 5 pages",
      });
    }
    dailyPages(s);
  },
  habit: (s, o) => {
    if (o?.cover !== false) {
      coverPage(s, {
        kicker: "Quietfold Studio · Planner 03",
        title: "The Habit Tracker Pack",
        subtitle: "Mark the day. Watch the streak build itself. The boring, effective kind of habit tracking.",
        bullets: [
          "Monthly grid: 12 habits × 31 days",
          "The 66-day tracker",
          "Weekly habit review",
          "Space for the habits you have not started yet",
        ],
        note: "Undated · A4 + US Letter · 4 pages",
      });
    }
    habitPages(s);
  },
  home: (s, o) => {
    if (o?.cover !== false) {
      coverPage(s, {
        kicker: "Quietfold Studio · Planner 04",
        title: "The Home Systems Binder",
        subtitle:
          "Stop re-deciding how your house runs. Cleaning zones, maintenance dates, warranties and the phone numbers you can never find.",
        bullets: [
          "Weekly routine, by zone",
          "Monthly deep clean, room by room",
          "Maintenance log and service dates",
          "Household inventory and warranties",
          "Contacts, seasonal resets",
        ],
        note: "Undated · A4 + US Letter · 8 pages",
      });
    }
    homePages(s);
  },
  budget: (s, o) => {
    if (o?.cover !== false) {
      coverPage(s, {
        kicker: "Quietfold Studio · Planner 05",
        title: "The Simple Budget Planner",
        subtitle: "One month, one page. No spreadsheet, no formulas, no app to log into.",
        bullets: [
          "Monthly budget: money in, money out",
          "Bills and subscriptions tracker",
          "Savings goals with progress boxes",
          "Debt log and monthly check-in",
          "The year at a glance",
        ],
        note: "Undated · A4 + US Letter · 8 pages",
      });
    }
    budgetPages(s);
  },
  reset: (s, o) => {
    if (o?.cover !== false) {
      coverPage(s, {
        kicker: "Quietfold Studio · Viral Hero 01",
        title: "The Gentle Weekly Reset Kit",
        subtitle:
          "One room a day. Twenty minutes. A calm house without the overwhelm. Undated, fridge-friendly, and made to be shared.",
        bullets: [
          "Fridge weekly zone plan (Mon-Sun)",
          "Morning + evening 5-minute resets",
          "Five 20-minute room resets",
          "10-minute guests-are-coming reset",
          "Brain dump, 12-week tracker, monthly deep zone",
        ],
        note: "Undated · A4 + US Letter · 15 pages",
      });
    }
    resetPages(s);
  },
  free: (s, o) => {
    if (o?.cover !== false) {
      coverPage(s, {
        kicker: "Quietfold Studio · Free",
        title: "The Reset Checklist",
        subtitle: "The fifteen-minute Sunday reset, plus the one-page house reset. No email wall, no catch.",
        bullets: ["The fifteen-minute reset", "The house reset", "A4 + US Letter PDF"],
        note: "Free · A4 + US Letter · 2 pages",
      });
    }
    freePages(s);
  },
};

function notesPage(s: Sheet) {
  simplePage(s, "Notes", "A dot grid for everything the printed pages cannot hold.", (c) => {
    const step = 18;
    const cols = Math.floor(c.w / step);
    const rows = Math.floor((s.h - c.y - 56) / step);
    for (let r = 0; r < rows; r++) {
      for (let i = 0; i < cols; i++) {
        c.sheet.circle(c.x + i * step + step / 2, c.y + r * step + step / 2, 0.65, { fill: HAIR });
      }
    }
    c.y += rows * step;
  });
}

export function renderBundle(s: Sheet) {
  coverPage(s, {
    kicker: "Quietfold Studio · Complete Collection",
    title: "The Complete Quietfold Collection",
    subtitle:
      "Every planner in the studio, in one print-ready book. Undated, so it lasts as long as you do.",
    bullets: [
      "The Weekly Reset Planner",
      "The Daily Focus Planner",
      "The Habit Tracker Pack",
      "The Home Systems Binder",
      "The Simple Budget Planner",
      "Bonus: The Reset Checklist",
    ],
    note: "Undated · A4 + US Letter · 30 pages",
  });
  weeklyPages(s);
  dailyPages(s);
  habitPages(s);
  homePages(s);
  budgetPages(s);
  freePages(s);
  notesPage(s);
}

export { howToPage };
