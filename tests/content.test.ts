import { describe, expect, it } from "vitest";
import { course } from "@/content/course";
import { sources } from "@/content/sources";
import { validateCourseContent } from "@/domain/contentValidation";

describe("content validation", () => {
  it("validates the active course and source registry", () => {
    const result = validateCourseContent(course, sources);
    expect(result.ok).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.stats.verifiedQuestions).toBeGreaterThanOrEqual(40);
  });
});
