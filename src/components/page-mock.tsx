import Link from "next/link";
import type { MockKind } from "@/lib/catalog";

/**
 * A CSS drawing of the printed page — used for "what's inside" previews so
 * every product shows its real layout, not a stock photo.
 */
export function PageMock({ kind, className = "" }: { kind: MockKind; className?: string }) {
  const paper =
    "relative aspect-[1/1.35] w-full overflow-hidden rounded-[3px] border border-sandline bg-[#fffdf8] px-4 py-4 text-ink shadow-[0_1px_0_rgba(0,0,0,0.04)]";

  if (kind === "habit") {
    return (
      <div className={paper + " " + className}>
        <p className="text-[5px] font-bold uppercase tracking-[0.25em] text-clay">Quietfold</p>
        <p className="mt-1 font-display text-[10px] leading-tight">Monthly habit grid</p>
        <div className="mt-3 space-y-[3px]">
          {Array.from({ length: 8 }).map((_, r) => (
            <div key={r} className="flex gap-[2px]">
              <div className="h-[6px] w-8 rounded-[1px] bg-sand/70" />
              {Array.from({ length: 12 }).map((_, c) => (
                <div key={c} className="h-[6px] flex-1 rounded-[1px] border border-sandline" />
              ))}
            </div>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-11 gap-[3px]">
          {Array.from({ length: 22 }).map((_, i) => (
            <div key={i} className="aspect-square rounded-full border border-sandline" />
          ))}
        </div>
      </div>
    );
  }

  if (kind === "daily") {
    return (
      <div className={paper + " " + className}>
        <p className="text-[5px] font-bold uppercase tracking-[0.25em] text-clay">The day</p>
        <p className="mt-1 font-display text-[10px]">Monday, undated</p>
        <div className="mt-2 rounded-[2px] bg-sand/40 px-2 py-2">
          <p className="text-[4.5px] font-bold uppercase tracking-[0.2em] text-muted">Three things</p>
          {[0, 1, 2].map((i) => (
            <div key={i} className="mt-1 flex items-center gap-1">
              <div className="h-[5px] w-[5px] rounded-full border border-sandline" />
              <div className="h-[1px] flex-1 bg-sandline" />
            </div>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {[0, 1].map((col) => (
            <div key={col} className="space-y-[5px]">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex items-center gap-1">
                  <div className="h-[1px] w-2 bg-sandline" />
                  <div className="h-[1px] flex-1 bg-sandline" />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (kind === "home") {
    return (
      <div className={paper + " " + className}>
        <p className="text-[5px] font-bold uppercase tracking-[0.25em] text-clay">Home systems</p>
        <p className="mt-1 font-display text-[10px] leading-tight">Weekly routine, by zone</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {["Kitchen", "Bathroom", "Living", "Entrance"].map((zone) => (
            <div key={zone} className="rounded-[2px] border border-sandline p-2">
              <p className="text-[5px] font-semibold">{zone}</p>
              <div className="mt-1 space-y-[4px]">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex items-center gap-1">
                    <div className="h-[4px] w-[4px] border border-sandline" />
                    <div className="h-[1px] flex-1 bg-sandline" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3 space-y-[6px]">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-[1px] w-full bg-sandline" />
          ))}
        </div>
      </div>
    );
  }

  if (kind === "budget") {
    return (
      <div className={paper + " " + className}>
        <p className="text-[5px] font-bold uppercase tracking-[0.25em] text-clay">Budget</p>
        <p className="mt-1 font-display text-[10px] leading-tight">Monthly budget</p>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div>
            <p className="text-[4.5px] font-bold uppercase tracking-[0.15em] text-muted">Money in</p>
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="mt-2 h-[1px] w-full bg-sandline" />
            ))}
            <div className="mt-2 rounded-[1px] bg-sand/60 py-[3px]" />
          </div>
          <div>
            <p className="text-[4.5px] font-bold uppercase tracking-[0.15em] text-muted">Fixed costs</p>
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="mt-1 flex items-center gap-1">
                <div className="h-[1px] flex-[3] bg-sandline" />
                <div className="h-[1px] flex-1 bg-sandline" />
              </div>
            ))}
          </div>
        </div>
        <div className="mt-4 grid grid-cols-10 gap-[2px]">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="h-2 rounded-[1px] border border-sandline" />
          ))}
        </div>
      </div>
    );
  }

  if (kind === "collection") {
    return (
      <div className={"relative aspect-[1/1.35] w-full" + (className ? " " + className : "")}>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="absolute overflow-hidden rounded-[3px] border border-sandline bg-[#fffdf8] shadow-sm"
            style={{
              width: "62%",
              height: "80%",
              left: `${6 + i * 14}%`,
              top: `${14 - i * 6}%`,
              transform: `rotate(${(i - 1) * 4}deg)`,
              zIndex: 3 - i,
            }}
          >
            <div className="h-full px-3 py-3">
              <p className="text-[4px] font-bold uppercase tracking-[0.22em] text-clay">Quietfold</p>
              <div className="mt-2 h-[1px] w-2/3 bg-sandline" />
              <div className="mt-1 h-[1px] w-1/2 bg-sandline" />
              <div className="mt-3 space-y-[3px]">
                {Array.from({ length: 12 }).map((_, r) => (
                  <div key={r} className="h-[1px] w-full bg-sandline/80" />
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  // weekly
  return (
    <div className={paper + " " + className}>
      <p className="text-[5px] font-bold uppercase tracking-[0.25em] text-clay">This week</p>
      <p className="mt-1 font-display text-[10px] leading-tight">Week of ______</p>
      <div className="mt-3 flex gap-3">
        <div className="flex-[1.5] space-y-[7px]">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
            <div key={day}>
              <p className="text-[4.5px] font-semibold">{day}</p>
              <div className="mt-[3px] h-[1px] w-full bg-sandline" />
              <div className="mt-[4px] h-[1px] w-full bg-sandline" />
            </div>
          ))}
        </div>
        <div className="flex-1">
          <p className="text-[4.5px] font-bold uppercase tracking-[0.15em] text-clay">Top three</p>
          {[0, 1, 2].map((i) => (
            <div key={i} className="mt-[6px] flex items-center gap-1">
              <div className="h-[4px] w-[4px] rounded-full border border-sandline" />
              <div className="h-[1px] flex-1 bg-sandline" />
            </div>
          ))}
          <p className="mt-3 text-[4.5px] font-bold uppercase tracking-[0.15em] text-clay">Habits</p>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="mt-[5px] flex items-center gap-1">
              <div className="h-[4px] w-[4px] border border-sandline" />
              <div className="h-[1px] flex-1 bg-sandline" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PaperStack({ className = "" }: { className?: string }) {
  return (
    <div className={className}>
      <div className="relative">
        <div className="absolute inset-x-4 top-3 h-full rounded-[4px] border border-sandline bg-[#f4ecdd]" />
        <div className="absolute inset-x-2 top-1.5 h-full rounded-[4px] border border-sandline bg-[#faf4e8]" />
        <div className="relative">
          <PageMock kind="weekly" />
        </div>
      </div>
    </div>
  );
}

export function MockGrid({ kind }: { kind: MockKind }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <PageMock kind={kind} />
      <div className="pt-6">
        <PageMock kind={kind === "collection" ? "budget" : "habit"} />
      </div>
    </div>
  );
}

export function MockLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href}>{children}</Link>;
}
