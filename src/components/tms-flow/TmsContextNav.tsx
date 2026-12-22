/**
 * The single source of cross-screen navigation inside the TMS workspace.
 *
 * Every screen uses this component (optionally wrapped by `TmsContextBar`);
 * do not duplicate these buttons in page panels. Actions that need a stable id
 * are disabled with a reason instead of navigating to an empty selection.
 */

import { Button, Tooltip } from "antd";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import type {
  TmsNavigationContext,
  TmsNavigationTarget,
} from "@/types/tms-flow/navigation.types";

export interface TmsContextNavProps {
  context: TmsNavigationContext;
  buildUrl: (
    target: TmsNavigationTarget,
    overrides?: Partial<TmsNavigationContext>,
  ) => string;
  /** Show "Duyệt AI" only when the current load has a pending proposal. */
  hasApproval?: boolean;
  /** Target represented by the current screen; rendered disabled. */
  active?: TmsNavigationTarget;
  /** Targets not rendered at all, e.g. ones already shown as tabs of `/tms/dispatch`. */
  hide?: readonly TmsNavigationTarget[];
  size?: "small" | "middle";
  testIdPrefix?: string;
}

export const TmsContextNav = ({
  buildUrl,
  context,
  hasApproval = false,
  active,
  hide,
  size = "small",
  testIdPrefix = "tms-nav",
}: TmsContextNavProps) => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const canLive = Boolean(context.truckId);
  const canTrips = Boolean(context.truckId || context.tripId);
  const tripsTarget: TmsNavigationTarget = context.tripId
    ? "tripShow"
    : "trips";

  const go = (target: TmsNavigationTarget) => {
    navigate(buildUrl(target));
  };

  const renderButton = (
    target: TmsNavigationTarget,
    label: string,
    options: { disabled?: boolean; reason?: string } = {},
  ) => {
    // The trips button is rendered with `tripsTarget`, so it is checked against that target.
    if (hide?.includes(target)) return null;
    const isActive = active === target;
    const disabled = isActive || options.disabled === true;
    const reason = isActive
      ? t("tmsNavigation.currentScreen", {
          defaultValue: "Bạn đang ở màn này.",
        })
      : options.reason;

    const button = (
      <Button
        aria-current={isActive ? "page" : undefined}
        className={isActive ? "is-active" : undefined}
        data-testid={`${testIdPrefix}-${target}`}
        disabled={disabled}
        onClick={() => go(target)}
        size={size}
      >
        {label}
      </Button>
    );

    return reason ? (
      <Tooltip key={target} title={reason}>
        <span>{button}</span>
      </Tooltip>
    ) : (
      <span key={target}>{button}</span>
    );
  };

  return (
    <div className="tms-context-nav" role="group" aria-label={t("tmsNavigation.label", { defaultValue: "Điều hướng nghiệp vụ" })}>
      {renderButton(
        "dispatch",
        t("navigation.items.tms-dispatch", { defaultValue: "Điều phối" }),
      )}
      {hasApproval
        ? renderButton(
            "approvals",
            t("navigation.items.tms-approvals", { defaultValue: "Duyệt AI" }),
          )
        : null}
      {renderButton(
        "liveTracking",
        t("navigation.items.tms-live-tracking", {
          defaultValue: "Theo dõi xe",
        }),
        {
          disabled: !canLive,
          reason: t("tmsNavigation.disabledNoTruck", {
            defaultValue: "Lô/chuyến chưa được gán xe.",
          }),
        },
      )}
      {renderButton(
        tripsTarget,
        t("navigation.items.trips", { defaultValue: "Chuyến xe" }),
        {
          disabled: !canTrips,
          reason: t("tmsNavigation.disabledNoTrip", {
            defaultValue: "Chưa xác định được xe hoặc chuyến.",
          }),
        },
      )}
    </div>
  );
};
