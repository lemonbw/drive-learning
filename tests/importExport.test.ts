import { describe, expect, it } from "vitest";
import { createEmptyState } from "@/entities/progress";
import { parseAppState, serializeAppState } from "@/domain/importExport";

describe("import/export", () => {
  it("round-trips an app state", () => {
    const state = createEmptyState("2026.12.1");
    const parsed = parseAppState(serializeAppState(state));
    expect(parsed).toEqual(state);
  });

  it("rejects files from another app", () => {
    const payload = serializeAppState(createEmptyState("2026.12.1"));
    expect(() => parseAppState({ ...payload, app: "other" })).toThrow("DriveLearning");
  });

  it("rejects an incompatible schema", () => {
    const payload = serializeAppState(createEmptyState("2026.12.1"));
    expect(() => parseAppState({ ...payload, schemaVersion: 999 })).toThrow("не поддерживается");
  });

  it("rejects malformed settings", () => {
    const payload = serializeAppState(createEmptyState("2026.12.1"));
    expect(() => parseAppState({ ...payload, state: { ...payload.state, settings: { theme: "blue", reviewLimit: 0, reduceMotion: false } } })).toThrow("Некорректные настройки");
  });
});
