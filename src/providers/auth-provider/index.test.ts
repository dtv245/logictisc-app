/**
 * Kiểm thử contract Refine AuthProvider cho deep link, 401 và 403.
 */

import { describe, expect, it, vi } from "vitest";

import { createAuthProvider } from "@/providers/auth-provider";
import { AuthSessionManager } from "@/providers/auth-provider/sessionManager";
import type {
  AccessTokenVerifier,
  OidcGateway,
} from "@/types/authSession.types";

const createManager = (
  overrides: Partial<OidcGateway> = {},
): {
  readonly manager: AuthSessionManager;
  readonly oidc: OidcGateway;
} => {
  const oidc: OidcGateway = {
    startLogin: vi.fn().mockResolvedValue(undefined),
    completeLogin: vi.fn().mockRejectedValue(new Error("not used")),
    getUser: vi.fn().mockResolvedValue(null),
    renewUser: vi.fn().mockRejectedValue(new Error("not used")),
    removeUser: vi.fn().mockResolvedValue(undefined),
    logout: vi.fn().mockResolvedValue(false),
    ...overrides,
  };
  const tokenVerifier: AccessTokenVerifier = {
    verify: vi.fn().mockRejectedValue(new Error("not used")),
  };

  return {
    oidc,
    manager: new AuthSessionManager({ oidc, tokenVerifier }),
  };
};

describe("createAuthProvider", () => {
  it("preserves the protected deep link through login state", async () => {
    const { manager, oidc } = createManager();
    const provider = createAuthProvider({
      sessions: manager,
      location: {
        getCurrentPath: () => "/trips/42?tab=stops",
      },
    });

    await expect(provider.login({})).resolves.toEqual({
      success: true,
    });
    expect(oidc.startLogin).toHaveBeenCalledWith(
      "/trips/42?tab=stops",
    );
  });

  it("completes the OIDC callback and restores the validated return path", async () => {
    const completeLogin = vi.fn().mockResolvedValue({
      user: {
        accessToken: "token",
        profile: { subject: "user-1", name: "User One" },
      },
      returnTo: "/loads?status=draft",
    });
    const oidc: OidcGateway = {
      startLogin: vi.fn().mockResolvedValue(undefined),
      completeLogin,
      getUser: vi.fn().mockResolvedValue(null),
      renewUser: vi.fn().mockRejectedValue(new Error("not used")),
      removeUser: vi.fn().mockResolvedValue(undefined),
      logout: vi.fn().mockResolvedValue(false),
    };
    const manager = new AuthSessionManager({
      oidc,
      tokenVerifier: {
        verify: vi.fn().mockResolvedValue({
          expiresAt: 4_102_444_800,
          subject: "user-1",
          tenantId: "tenant-1",
          roles: ["DISPATCHER"],
        }),
      },
    });
    const provider = createAuthProvider({
      sessions: manager,
      location: { getCurrentPath: () => "/auth/callback" },
    });

    await expect(provider.login({ mode: "callback" })).resolves.toEqual({
      success: true,
      redirectTo: "/loads?status=draft",
    });
    expect(completeLogin).toHaveBeenCalledOnce();
  });

  it("redirects unauthenticated checks back to the exact deep link", async () => {
    const { manager } = createManager();
    const provider = createAuthProvider({
      sessions: manager,
      location: {
        getCurrentPath: () => "/loads?page=3&status=draft",
      },
    });

    await expect(provider.check()).resolves.toEqual({
      authenticated: false,
      logout: true,
      redirectTo:
        "/login?returnTo=%2Floads%3Fpage%3D3%26status%3Ddraft",
    });
  });

  it("clears and redirects on 401", async () => {
    const removeUser = vi.fn().mockResolvedValue(undefined);
    const { manager } = createManager({ removeUser });
    const provider = createAuthProvider({
      sessions: manager,
      location: {
        getCurrentPath: () => "/invoices/1",
      },
    });

    await expect(
      provider.onError({
        statusCode: 401,
        message: "Unauthorized",
      }),
    ).resolves.toMatchObject({
      logout: true,
      redirectTo: "/login?returnTo=%2Finvoices%2F1",
    });
    expect(removeUser).toHaveBeenCalledOnce();
  });

  it("does not clear, refresh or redirect on 403", async () => {
    const removeUser = vi.fn().mockResolvedValue(undefined);
    const renewUser = vi.fn().mockRejectedValue(new Error("not used"));
    const { manager } = createManager({ removeUser, renewUser });
    const provider = createAuthProvider({
      sessions: manager,
      location: {
        getCurrentPath: () => "/roles",
      },
    });

    const result = await provider.onError({
      response: { status: 403 },
      message: "Forbidden",
    });

    expect(result).toEqual({
      error: expect.any(Error),
    });
    expect(removeUser).not.toHaveBeenCalled();
    expect(renewUser).not.toHaveBeenCalled();
  });

  it("never calls a Spring logout endpoint", async () => {
    const logout = vi.fn().mockResolvedValue(false);
    const { manager } = createManager({ logout });
    const provider = createAuthProvider({
      sessions: manager,
      location: {
        getCurrentPath: () => "/",
      },
    });

    await expect(provider.logout({})).resolves.toEqual({
      success: true,
      redirectTo: "/login",
    });
    expect(logout).toHaveBeenCalledOnce();
  });

  it("starts the browser-bound Lark flow through the session gateway", async () => {
    const { manager } = createManager();
    const startLarkLogin = vi.fn().mockResolvedValue(undefined);
    (manager as unknown as { startLarkLogin: typeof startLarkLogin }).startLarkLogin = startLarkLogin;
    const provider = createAuthProvider({
      sessions: manager,
      location: { getCurrentPath: () => "/operations" },
    });

    await expect(
      provider.login({
        provider: "lark",
        mode: "redirect",
        returnTo: "/operations",
      }),
    ).resolves.toEqual({ success: true });

    expect(startLarkLogin).toHaveBeenCalledWith("/operations");
  });

  it("completes Lark callback through the session gateway", async () => {
    const { manager } = createManager();
    const completeLarkLogin = vi.fn().mockResolvedValue({
      user: { accessToken: "lark-jwt-token", expiresAt: 9999999999, profile: { subject: "employee-1" } },
      returnTo: "/loads",
    });
    (manager as unknown as { completeLarkLogin: typeof completeLarkLogin }).completeLarkLogin = completeLarkLogin;

    const provider = createAuthProvider({
      sessions: manager,
      location: { getCurrentPath: () => "/auth/callback" },
    });

    const result = await provider.login({
      provider: "lark",
      mode: "callback",
      code: "auth-code-123",
      state: "state-token-456",
    });

    expect(result).toMatchObject({
      success: true,
      redirectTo: "/loads",
    });
    expect(completeLarkLogin).toHaveBeenCalledOnce();
  });

  it("routes provider cancellation through backend state validation", async () => {
    const { manager } = createManager();
    const completeLarkLogin = vi.fn().mockRejectedValue(new Error("LARK_AUTH_CANCELLED"));
    (manager as unknown as { completeLarkLogin: typeof completeLarkLogin }).completeLarkLogin = completeLarkLogin;

    const provider = createAuthProvider({
      sessions: manager,
      location: { getCurrentPath: () => "/auth/callback" },
    });

    const result = await provider.login({
      provider: "lark",
      mode: "callback",
      error: "access_denied",
      errorDescription: "User cancelled authentication",
    });

    expect(result).toEqual({ success: false, error: expect.any(Error) });
    expect(completeLarkLogin).toHaveBeenCalledOnce();
  });

  it("handles Lark callback failure", async () => {
    const { manager } = createManager();
    const completeLarkLogin = vi.fn().mockRejectedValue(new Error("LARK_CALLBACK_STATE_MISMATCH"));
    (manager as unknown as { completeLarkLogin: typeof completeLarkLogin }).completeLarkLogin = completeLarkLogin;

    const provider = createAuthProvider({
      sessions: manager,
      location: { getCurrentPath: () => "/auth/callback" },
    });

    const result = await provider.login({
      provider: "lark",
      mode: "callback",
      code: "code-unmapped",
      state: "valid-state",
    });

    expect(result).toEqual({
      success: false,
      error: expect.any(Error),
    });
    expect(completeLarkLogin).toHaveBeenCalledOnce();
  });
});

describe("createAuthProvider — Lark login", () => {
  it("calls startLarkLogin with the current path for lark-redirect mode", async () => {
    const startLarkLogin = vi.fn();
    const { manager } = createManager();
    // Inject startLarkLogin into the manager directly for isolation.
    (manager as unknown as { startLarkLogin: typeof startLarkLogin }).startLarkLogin = startLarkLogin;

    const provider = createAuthProvider({
      sessions: manager,
      location: { getCurrentPath: () => "/loads?status=draft" },
    });

    await expect(
      provider.login({ mode: "lark-redirect" }),
    ).resolves.toEqual({ success: true });
    expect(startLarkLogin).toHaveBeenCalledWith("/loads?status=draft");
  });

  it("passes explicit returnTo to startLarkLogin for lark-redirect mode", async () => {
    const startLarkLogin = vi.fn();
    const { manager } = createManager();
    (manager as unknown as { startLarkLogin: typeof startLarkLogin }).startLarkLogin = startLarkLogin;

    const provider = createAuthProvider({
      sessions: manager,
      location: { getCurrentPath: () => "/" },
    });

    await expect(
      provider.login({ mode: "lark-redirect", returnTo: "/trips/42" }),
    ).resolves.toEqual({ success: true });
    expect(startLarkLogin).toHaveBeenCalledWith("/trips/42");
  });

  it("completes Lark callback and redirects to validated returnTo", async () => {
    const completeLarkLogin = vi.fn().mockResolvedValue({
      user: {
        accessToken: "lark.jwt.token",
        expiresAt: 4_102_444_800,
        profile: { subject: "lark-user-1" },
      },
      returnTo: "/dashboard",
    });
    const { manager } = createManager();
    (manager as unknown as { completeLarkLogin: typeof completeLarkLogin }).completeLarkLogin = completeLarkLogin;

    const provider = createAuthProvider({
      sessions: manager,
      location: { getCurrentPath: () => "/auth/callback" },
    });

    await expect(
      provider.login({ mode: "lark-callback" }),
    ).resolves.toEqual({
      success: true,
      redirectTo: "/dashboard",
    });
    expect(completeLarkLogin).toHaveBeenCalledOnce();
  });

  it("goes to the home route when the Lark callback has no return path", async () => {
    const completeLarkLogin = vi.fn().mockResolvedValue({});
    const { manager } = createManager();
    (manager as unknown as { completeLarkLogin: typeof completeLarkLogin }).completeLarkLogin = completeLarkLogin;

    const provider = createAuthProvider({
      sessions: manager,
      location: { getCurrentPath: () => "/auth/callback" },
    });

    await expect(
      provider.login({ provider: "lark", mode: "callback" }),
    ).resolves.toMatchObject({ success: true, redirectTo: "/" });
  });

  it("propagates Lark callback error to the caller", async () => {
    const completeLarkLogin = vi
      .fn()
      .mockRejectedValue(new Error("LARK_CALLBACK_STATE_MISMATCH"));
    const { manager } = createManager();
    (manager as unknown as { completeLarkLogin: typeof completeLarkLogin }).completeLarkLogin = completeLarkLogin;

    const provider = createAuthProvider({
      sessions: manager,
      location: { getCurrentPath: () => "/auth/callback" },
    });

    await expect(
      provider.login({ mode: "lark-callback" }),
    ).rejects.toThrow("LARK_CALLBACK_STATE_MISMATCH");
  });
});
