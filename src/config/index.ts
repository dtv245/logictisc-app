/**
 * Public API for validated deployment configuration and API availability.
 */

export {
  RuntimeConfigProvider,
  type RuntimeConfigProviderProps,
} from "@/config/RuntimeConfigProvider";
export {
  probeHealth,
  type HealthProbeResult,
  type HealthResponse,
} from "@/config/healthProbe";
export { loadRuntimeConfig } from "@/config/loadRuntimeConfig";
export {
  parseRuntimeConfig,
  runtimeConfigSchema,
} from "@/config/runtimeConfigSchema";
export {
  RuntimeConfigError,
  type OAuthRuntimeConfig,
  type RuntimeConfig,
  type RuntimeConfigErrorCode,
  type SupportedLocale,
} from "@/config/types";
export { useRuntimeConfig } from "@/config/useRuntimeConfig";
export {
  AppBootstrap,
  type AppBootstrapProps,
} from "@/config/AppBootstrap";
export {
  type AppBootstrapState,
} from "@/config/bootstrapState";

