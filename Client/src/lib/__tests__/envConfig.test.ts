import { describe, expect, it } from "vitest";
import { resolveApiBaseUrl } from "@/lib/api";
import { resolveIsMockMode } from "@/lib/supabase";

describe("Production environment resolution", () => {
  it("normalizes VITE_API_URL with or without scheme and trailing slashes", () => {
    expect(resolveApiBaseUrl(undefined)).toBe("http://localhost:8000");
    expect(resolveApiBaseUrl("")).toBe("http://localhost:8000");
    expect(resolveApiBaseUrl("https://deam-fods-api.onrender.com/")).toBe(
      "https://deam-fods-api.onrender.com",
    );
    expect(resolveApiBaseUrl("deam-fods-api.onrender.com/")).toBe(
      "https://deam-fods-api.onrender.com",
    );
    expect(resolveApiBaseUrl("http://localhost:8000/")).toBe(
      "http://localhost:8000",
    );
  });

  it("disables mock mode in production when VITE_USE_MOCKS=false or real Supabase env is set", () => {
    expect(resolveIsMockMode({})).toBe(true);
    expect(
      resolveIsMockMode({
        supabaseUrl: "https://your-project-ref.supabase.co",
        supabaseAnonKey: "your-supabase-anon-key",
      }),
    ).toBe(true);
    expect(
      resolveIsMockMode({
        supabaseUrl: "https://abcd1234.supabase.co",
        supabaseAnonKey: "real-anon-key",
      }),
    ).toBe(false);
    expect(
      resolveIsMockMode({
        useMocks: "true",
        supabaseUrl: "https://abcd1234.supabase.co",
        supabaseAnonKey: "real-anon-key",
      }),
    ).toBe(true);
    expect(
      resolveIsMockMode({
        useMocks: "false",
      }),
    ).toBe(false);
  });
});
