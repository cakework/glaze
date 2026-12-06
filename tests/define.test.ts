import { describe, expect, it } from "vitest";
import { defineElement } from "../src/internal/define.js";

describe("defineElement", () => {
  it("registers a custom element once and ignores duplicate registration", () => {
    class TestEl extends HTMLElement {}
    class DuplicateEl extends HTMLElement {}

    defineElement("gz-test-define", TestEl);
    expect(customElements.get("gz-test-define")).toBe(TestEl);

    expect(() => defineElement("gz-test-define", TestEl)).not.toThrow();
    expect(() => defineElement("gz-test-define", DuplicateEl)).not.toThrow();
    expect(customElements.get("gz-test-define")).toBe(TestEl);
  });
});
