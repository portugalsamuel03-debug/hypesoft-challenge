import { describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { useSession } from "next-auth/react";

import { useRoles } from "./useRoles";

vi.mock("next-auth/react", () => ({
  useSession: vi.fn(),
}));

function mockSession(roles: string[] | undefined) {
  vi.mocked(useSession).mockReturnValue({
    data: roles ? { roles } : null,
    status: roles ? "authenticated" : "unauthenticated",
    update: vi.fn(),
  } as ReturnType<typeof useSession>);
}

describe("useRoles", () => {
  it("returns isAdmin=true and canManage=true for an Admin", () => {
    mockSession(["Admin"]);

    const { result } = renderHook(() => useRoles());

    expect(result.current.isAdmin).toBe(true);
    expect(result.current.canManage).toBe(true);
  });

  it("returns isAdmin=false but canManage=true for a Manager", () => {
    mockSession(["Manager"]);

    const { result } = renderHook(() => useRoles());

    expect(result.current.isAdmin).toBe(false);
    expect(result.current.canManage).toBe(true);
  });

  it("returns isAdmin=false and canManage=false for a User", () => {
    mockSession(["User"]);

    const { result } = renderHook(() => useRoles());

    expect(result.current.isAdmin).toBe(false);
    expect(result.current.canManage).toBe(false);
  });

  it("returns no permissions when there is no session", () => {
    mockSession(undefined);

    const { result } = renderHook(() => useRoles());

    expect(result.current.roles).toEqual([]);
    expect(result.current.canManage).toBe(false);
  });
});
