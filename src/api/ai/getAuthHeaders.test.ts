/** TEST-06 / BIZ-06: AI requests use only the active session token. */
import { afterEach, describe, expect, it } from "vitest";
import { getAuthHeaders } from "@/api/ai/ai.api";
import { setActiveAccessToken } from "@/providers/auth-provider/activeToken";

afterEach(() => {
  setActiveAccessToken(null);
  window.localStorage.clear();
  window.sessionStorage.clear();
});

describe("getAuthHeaders", () => {
  it("sends the active session token", () => {
    setActiveAccessToken("active-token");
    expect(getAuthHeaders()).toEqual({ Authorization: "Bearer active-token" });
  });

  it("prefers the active token over leftover stored sessions", () => {
    window.localStorage.setItem("logistics_lark_session", JSON.stringify({ accessToken: "stale-lark" }));
    setActiveAccessToken("active-token");
    expect(getAuthHeaders()).toEqual({ Authorization: "Bearer active-token" });
  });

  it("never falls back to a stale Lark or OIDC token after logout", () => {
    window.localStorage.setItem("logistics_lark_session", JSON.stringify({ accessToken: "stale-lark" }));
    window.sessionStorage.setItem("oidc.user:https://issuer:client", JSON.stringify({ access_token: "stale-oidc" }));
    setActiveAccessToken(null);
    expect(getAuthHeaders()).toEqual({});
  });
});
