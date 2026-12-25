import type {
  AccessTokenVerifier,
  AuthSessionSnapshot,
  OidcGateway,
} from "@/types/authSession.types";
import type { LarkGateway } from "@/providers/auth-provider/larkGateway";

export interface AuthSessionManagerOptions {
  readonly oidc: OidcGateway;
  readonly lark?: LarkGateway;
  readonly tokenVerifier: AccessTokenVerifier;
  readonly refreshSkewSeconds?: number;
  readonly nowEpochSeconds?: () => number;
  readonly storage?: Storage;
}

export type AuthSessionListener = (
  session: AuthSessionSnapshot | null,
) => void;
