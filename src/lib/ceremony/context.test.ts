import { beforeEach, describe, expect, it, vi } from "vitest";

const memory = new Map<string, string>();

describe("sprint context store", () => {
  beforeEach(() => {
    memory.clear();
    vi.resetModules();
    const storage = {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => {
        memory.set(key, value);
      },
      removeItem: (key: string) => {
        memory.delete(key);
      },
    };
    vi.stubGlobal("localStorage", storage);
    vi.stubGlobal("window", {
      localStorage: storage,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => true,
    });
  });

  it("adds, lists, and removes sprint context notes per snapshot", async () => {
    const { addSprintContext, getSprintContext, removeSprintContext } = await import(
      "@/lib/ceremony/context"
    );

    expect(addSprintContext("snap-1", { category: "blocker", summary: "   " })).toBeNull();

    const first = addSprintContext("snap-1", {
      category: "blocker",
      summary: "Access approval delayed integration testing",
    });
    const second = addSprintContext("snap-1", {
      category: "feedback",
      summary: "Leadership requested scope reprioritization mid-sprint",
    });

    expect(first).not.toBeNull();
    expect(second).not.toBeNull();
    expect(getSprintContext("snap-1")).toHaveLength(2);
    expect(getSprintContext("snap-1")[0]?.category).toBe("feedback");

    removeSprintContext("snap-1", first!.id);
    expect(getSprintContext("snap-1")).toHaveLength(1);
    expect(getSprintContext("snap-1")[0]?.id).toBe(second!.id);
  });

  it("migrates context notes from draft snapshot id to saved snapshot id", async () => {
    const { addSprintContext, getSprintContext, migrateSprintContext } = await import(
      "@/lib/ceremony/context"
    );

    addSprintContext("draft:2026-05-01", {
      category: "dependency",
      summary: "Waiting on payments team API release",
    });

    migrateSprintContext("draft:2026-05-01", "snap-saved-1");

    expect(getSprintContext("draft:2026-05-01")).toHaveLength(0);
    expect(getSprintContext("snap-saved-1")).toHaveLength(1);
    expect(getSprintContext("snap-saved-1")[0]?.summary).toBe(
      "Waiting on payments team API release",
    );
  });
});
