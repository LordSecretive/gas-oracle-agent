import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Cache } from "../../src/services/cache.js";

describe("Cache Logic Tests", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("basic operations", () => {
    it("should store and retrieve values", () => {
      const cache = new Cache<string>(60_000);
      cache.set("key1", "value1");
      const result = cache.get("key1");
      expect(result).not.toBeNull();
      expect(result!.value).toBe("value1");
    });

    it("should return null for missing keys", () => {
      const cache = new Cache<string>(60_000);
      expect(cache.get("nonexistent")).toBeNull();
    });

    it("should delete entries", () => {
      const cache = new Cache<string>(60_000);
      cache.set("key1", "value1");
      cache.delete("key1");
      expect(cache.get("key1")).toBeNull();
    });

    it("should clear all entries", () => {
      const cache = new Cache<string>(60_000);
      cache.set("key1", "value1");
      cache.set("key2", "value2");
      cache.clear();
      expect(cache.size).toBe(0);
    });

    it("should track size", () => {
      const cache = new Cache<string>(60_000);
      expect(cache.size).toBe(0);
      cache.set("key1", "value1");
      expect(cache.size).toBe(1);
      cache.set("key2", "value2");
      expect(cache.size).toBe(2);
    });

    it("should overwrite existing keys", () => {
      const cache = new Cache<string>(60_000);
      cache.set("key1", "value1");
      cache.set("key1", "value2");
      expect(cache.get("key1")!.value).toBe("value2");
    });
  });

  describe("TTL expiration", () => {
    it("should expire entries after TTL", () => {
      const cache = new Cache<string>(1000);
      cache.set("key1", "value1");
      expect(cache.get("key1")).not.toBeNull();
      vi.advanceTimersByTime(1001);
      expect(cache.get("key1")).toBeNull();
    });

    it("should not expire entries before TTL", () => {
      const cache = new Cache<string>(1000);
      cache.set("key1", "value1");
      vi.advanceTimersByTime(999);
      expect(cache.get("key1")).not.toBeNull();
    });

    it("should support custom TTL per entry", () => {
      const cache = new Cache<string>(60_000);
      cache.set("short", "value", 500);
      cache.set("long", "value", 5000);
      vi.advanceTimersByTime(600);
      expect(cache.get("short")).toBeNull();
      expect(cache.get("long")).not.toBeNull();
    });

    it("should report correct ageMs", () => {
      const cache = new Cache<string>(60_000);
      cache.set("key1", "value1");
      vi.advanceTimersByTime(500);
      const result = cache.get("key1");
      expect(result).not.toBeNull();
      expect(result!.ageMs).toBe(500);
    });
  });

  describe("stale access", () => {
    it("should return stale entries past TTL via getStale", () => {
      const cache = new Cache<string>(1000);
      cache.set("key1", "value1");
      vi.advanceTimersByTime(2000);
      // getStale returns expired entries without deleting them
      const stale = cache.getStale("key1");
      expect(stale).not.toBeNull();
      expect(stale!.value).toBe("value1");
      expect(stale!.ageMs).toBe(2000);
    });

    it("should return null for non-existent stale keys", () => {
      const cache = new Cache<string>(1000);
      expect(cache.getStale("nonexistent")).toBeNull();
    });
  });

  describe("has", () => {
    it("should return true for existing non-expired entries", () => {
      const cache = new Cache<string>(60_000);
      cache.set("key1", "value1");
      expect(cache.has("key1")).toBe(true);
    });

    it("should return false for expired entries", () => {
      const cache = new Cache<string>(1000);
      cache.set("key1", "value1");
      vi.advanceTimersByTime(1001);
      expect(cache.has("key1")).toBe(false);
    });

    it("should return false for missing entries", () => {
      const cache = new Cache<string>(60_000);
      expect(cache.has("nonexistent")).toBe(false);
    });
  });

  describe("makeKey", () => {
    it("should join parts with colons", () => {
      expect(Cache.makeKey("a", "b", "c")).toBe("a:b:c");
    });

    it("should filter undefined parts", () => {
      expect(Cache.makeKey("a", undefined, "c")).toBe("a:c");
    });

    it("should convert numbers to strings", () => {
      expect(Cache.makeKey("chain", 1)).toBe("chain:1");
    });

    it("should handle single part", () => {
      expect(Cache.makeKey("only")).toBe("only");
    });
  });
});
