import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const styles = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");

describe("frontend accessibility styles", () => {
  it("provides a visible keyboard focus indicator for all common interactive controls", () => {
    expect(styles).toContain(
      ':where(button, a, input, select, textarea, [role="button"]):focus-visible{outline:3px solid #8d7cf0;outline-offset:3px}',
    );
  });

  it("respects reduced-motion preferences", () => {
    expect(styles).toMatch(/@media\(prefers-reduced-motion:reduce\)/);
    expect(styles).toContain("scroll-behavior:auto!important");
    expect(styles).toContain("transition-duration:.01ms!important");
  });
});
