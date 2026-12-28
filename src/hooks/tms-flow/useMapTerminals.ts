/**
 * Terminals (kho, cảng, ga…) shown as fixed places on the fleet maps.
 *
 * Only terminals with valid coordinates are returned. The backend grants
 * `/api/terminals/**` to ADMIN, ACCOUNTANT and DISPATCHER only, so the query
 * waits for the access check and other roles simply see no terminal markers.
 */
import { useCan } from "@refinedev/core";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { fetchAllTerminals, tmsKeys } from "@/api/tms-flow/tmsFlow.api";
import { useCurrentTenant } from "@/hooks/auth/useCurrentTenant";
import type { TerminalResponse } from "@/types/terminals/terminal.dto";
import { isValidCoordinatePair } from "@/utils/tms-flow/mapbox";

/** Terminals change rarely; there is no need to poll them like trucks. */
const TERMINAL_STALE_MS = 5 * 60_000;

export type LocatedTerminal = TerminalResponse & { latitude: number; longitude: number };

export function useMapTerminals(): readonly LocatedTerminal[] {
  const { tenant } = useCurrentTenant();
  const { data: access } = useCan({ resource: "terminals", action: "list" });
  const query = useQuery({
    queryKey: tmsKeys.terminals(tenant?.tenantKey),
    queryFn: fetchAllTerminals,
    enabled: access?.can === true,
    staleTime: TERMINAL_STALE_MS,
    refetchOnWindowFocus: false,
    retry: false,
  });
  const items = query.data?.items;
  return useMemo(
    () =>
      (items ?? []).filter((terminal): terminal is LocatedTerminal =>
        isValidCoordinatePair(terminal.latitude, terminal.longitude),
      ),
    [items],
  );
}
