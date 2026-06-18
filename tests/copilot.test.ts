import { describe, expect, it } from "vitest";
import { runPulseCopilotSkill, selectCopilotModel } from "@/lib/copilot";

describe("copilot integration", () => {
  it("returns a useful local fallback when fallback mode is forced", async () => {
    const original = process.env.PULSE_COPILOT_FORCE_FALLBACK;
    process.env.PULSE_COPILOT_FORCE_FALLBACK = "true";

    const result = await runPulseCopilotSkill({ intent: "merchandising", category: "core" });

    process.env.PULSE_COPILOT_FORCE_FALLBACK = original;
    expect(result.mode).toBe("fallback");
    expect(result.recommendation).toContain("Recovery");
    expect(result.items.length).toBeGreaterThan(0);
  });

  it("prefers an available runtime model instead of an unsupported default", () => {
    expect(selectCopilotModel([{ id: "claude-sonnet-4.5" }, { id: "gpt-4.1" }], "gpt-5")).toBe("claude-sonnet-4.5");
    expect(selectCopilotModel([{ id: "gpt-4.1" }], undefined)).toBe("gpt-4.1");
    expect(selectCopilotModel([], "gpt-5")).toBeUndefined();
  });
});
