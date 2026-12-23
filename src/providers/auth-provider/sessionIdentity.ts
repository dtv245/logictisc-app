import type { OidcUserSnapshot } from "@/types/authSession.types";

export class AuthSessionExpiredError extends Error {
  constructor() {
    super("AUTH_SESSION_EXPIRED");
    this.name = "AuthSessionExpiredError";
  }
}

export const chooseIdentityName = (user: OidcUserSnapshot): string =>
  user.profile.name ??
  user.profile.preferredUsername ??
  user.profile.email ??
  user.profile.subject;
