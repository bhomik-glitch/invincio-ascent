import { describe, it, expect } from "vitest";
import { batches, nextBatch, fullNotice } from "./batches";
import { today } from "@/lib/batch-visibility";

describe("batches data", () => {
  it("only lists batches with at least one open slot, each labelled like '15 Sep 2026'", () => {
    for (const b of batches) {
      expect(b.slots.length).toBeGreaterThan(0);
      for (const s of b.slots) {
        expect(s.label).toMatch(/^\d{2} [A-Z][a-z]{2} \d{4}$/);
        expect(s.until >= today()).toBe(true);
      }
      expect(b.fee).toMatch(/₹/);
    }
  });

  it("picks the soonest start date that has not happened yet as the next batch", () => {
    const starts = batches.flatMap((b) => b.slots.filter((s) => !s.full).map((s) => s.start)).sort();
    const upcoming = starts.filter((s) => s >= today());
    expect(nextBatch?.slot.start).toBe(upcoming[0] ?? starts[0]);
    expect(nextBatch?.batch.slots.some((s) => s.start === nextBatch!.slot.start)).toBe(true);
  });

  it("shows the sold-out notice only while the full date is listed", () => {
    const ssb = batches.find((b) => b.id === "ssb-offline")!;
    const slot = { ...ssb.slots[0], label: "18 Jan 2027" };
    expect(fullNotice({ ...ssb, slots: [{ ...slot, full: true }] })).toMatch(/18 Jan 2027 batch is full/);
    expect(fullNotice({ ...ssb, slots: [{ ...slot, full: false }] })).toBeUndefined();
  });
});
