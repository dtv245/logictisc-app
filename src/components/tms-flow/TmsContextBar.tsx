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
  truckLabel?: string | null;
  tripLabel?: string | null;
  hasApproval?: boolean;
  active?: TmsNavigationTarget;
  testIdPrefix?: string;
}

export const TmsContextBar = ({
  buildUrl,
  context,
  shipmentLabel,
  truckLabel,
  tripLabel,
  hasApproval = false,
  active,
  testIdPrefix,
}: TmsContextBarProps) => {
  const { t } = useTranslation();

  const chips = [
    shipmentLabel
      ? t("tmsNavigation.shipmentChip", {
          defaultValue: "Lô {{label}}",
          label: shipmentLabel,
        })
      : null,
    truckLabel
      ? t("tmsNavigation.truckChip", {
          defaultValue: "Xe {{label}}",
          label: truckLabel,
        })
      : null,
    tripLabel
      ? t("tmsNavigation.tripChip", {
          defaultValue: "Chuyến {{label}}",
          label: tripLabel,
        })
      : null,
  ].filter((chip): chip is string => Boolean(chip));

  return (
    <div className="tms-context-bar" data-testid="tms-context-bar">
      {chips.length > 0 ? (
        <div className="tms-context-bar__summary">
          {chips.map((chip) => (
            <span className="tms-context-bar__chip" key={chip}>
              {chip}
            </span>
          ))}
        </div>
      ) : null}
      <TmsContextNav
        active={active}
        buildUrl={buildUrl}
        context={context}
        hasApproval={hasApproval}
        testIdPrefix={testIdPrefix}
      />
    </div>
  );
};
