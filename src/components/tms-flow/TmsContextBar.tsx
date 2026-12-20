/**
 * Floating context strip used by the four TMS screens.
 *
 * It lives inside the map's existing top overlay (or the trips header) so it
 * never consumes full-screen map height and never stacks another panel on top
 * of the left/right/bottom panels.
 */

import { useTranslation } from "react-i18next";

import type {
  TmsNavigationContext,
  TmsNavigationTarget,
} from "@/types/tms-flow/navigation.types";
import { TmsContextNav } from "@/components/tms-flow/TmsContextNav";

import "./TmsContextBar.scss";

export interface TmsContextBarProps {
  context: TmsNavigationContext;
  buildUrl: (
    target: TmsNavigationTarget,
    overrides?: Partial<TmsNavigationContext>,
  ) => string;
  shipmentLabel?: string | null;
  /** Licence plate when known; the primary name of the truck everywhere on the map screens. */
  truckLabel?: string | null;
  /** Fleet code (e.g. TRK-020), shown small beside the plate when it differs. */
  truckCode?: string | null;
  tripLabel?: string | null;
  hasApproval?: boolean;
  active?: TmsNavigationTarget;
  /** Passed through to TmsContextNav: targets that are not rendered. */
  hide?: readonly TmsNavigationTarget[];
  testIdPrefix?: string;
}

export const TmsContextBar = ({
  buildUrl,
  context,
  shipmentLabel,
  truckLabel,
  truckCode,
  tripLabel,
  hasApproval = false,
  active,
  hide,
  testIdPrefix,
}: TmsContextBarProps) => {
  const { t } = useTranslation();

  const code = truckCode?.trim();
  const showCode = Boolean(truckLabel && code && code !== truckLabel);

  const chips = [
    shipmentLabel
      ? {
          key: "shipment",
          text: t("tmsNavigation.shipmentChip", {
            defaultValue: "Lô {{label}}",
            label: shipmentLabel,
          }),
        }
      : null,
    truckLabel
      ? {
          key: "truck",
          text: t("tmsNavigation.truckChip", {
            defaultValue: "Xe {{label}}",
            label: truckLabel,
          }),
          code: showCode ? code : undefined,
        }
      : null,
    tripLabel
      ? {
          key: "trip",
          text: t("tmsNavigation.tripChip", {
            defaultValue: "Chuyến {{label}}",
            label: tripLabel,
          }),
        }
      : null,
  ].filter((chip): chip is { key: string; text: string; code?: string } => Boolean(chip));

  return (
    <div className="tms-context-bar" data-testid="tms-context-bar">
      {chips.length > 0 ? (
        <div className="tms-context-bar__summary">
          {chips.map((chip) => (
            <span className="tms-context-bar__chip" key={chip.key}>
              {chip.text}
              {chip.code ? (
                <small className="tms-context-bar__chip-code" data-testid="tms-context-truck-code">
                  {chip.code}
                </small>
              ) : null}
            </span>
          ))}
        </div>
      ) : null}
      <TmsContextNav
        active={active}
        buildUrl={buildUrl}
        context={context}
        hasApproval={hasApproval}
        hide={hide}
        testIdPrefix={testIdPrefix}
      />
    </div>
  );
};
