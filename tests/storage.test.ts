import { beforeEach, describe, expect, it } from "vitest";
import { createEmptyState } from "@/entities/progress";
import { exportState, importState, loadState, resetState, saveState } from "@/shared/lib/storage";

describe("IndexedDB storage", () => {
  beforeEach(async () => {
    await resetState();
  });

  it("saves and loads state", async () => {
    const state = createEmptyState("2026.12.1");
    await saveState(state);
    const loaded = await loadState();
    expect(loaded).not.toBeNull();
    expect(loaded?.settings).toEqual(state.settings);
    expect(loaded?.contentVersion).toBe(state.contentVersion);
  });

  it("exports and imports state", async () => {
    const state = createEmptyState("2026.12.1");
    const json = await exportState(state);
    const imported = await importState(json);
    expect(imported.settings).toEqual(state.settings);
    expect((await loadState())?.settings).toEqual(state.settings);
  });

  it("resets storage", async () => {
    await saveState(createEmptyState("2026.12.1"));
    await resetState();
    const loaded = await loadState();
    expect(loaded?.chapterProgress).toEqual({});
    expect(loaded?.questionProgress).toEqual({});
    expect(loaded?.answerHistory).toEqual([]);
  });
});
