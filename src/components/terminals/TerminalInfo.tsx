/** Thông tin một kho bãi, dùng chung cho ngăn xem nhanh và trang kho bãi. */
import { Descriptions } from "antd";
import { Fragment, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { recordPath, routes } from "@/constants/routes";
import { useParkedTrucks } from "@/hooks/terminals/useParkedTrucks";
import type { Terminal } from "@/types/terminals/terminal.types";
import { displayValue } from "@/utils/formatters/display";
import { toIntlLocale } from "@/utils/formatters/intlLocale";
import {
  countryName,
  hasCoordinates,
  terminalAddress,
  terminalHours,
  terminalTypeLabel,
} from "@/utils/terminals/terminalDisplay";
import { truckPlate } from "@/utils/trucks/truckDisplay";

export const TerminalInfo = ({ terminal }: { terminal: Terminal }) => {
  const { i18n, t } = useTranslation();
  const locale = toIntlLocale(i18n.language);
  const parked = useParkedTrucks();
  const trucks = parked.at(terminal.id);
  const hours = terminalHours(terminal);
  const degrees = (value: number) =>
    value.toLocaleString(locale, { maximumFractionDigits: 4, minimumFractionDigits: 4 });

  const rows: [key: string, value: ReactNode][] = [
    ["code", terminal.code],
    ["type", terminalTypeLabel(terminal.type, t)],
    ["address", displayValue(terminalAddress(terminal))],
    ["country", displayValue(countryName(terminal.countryCode, locale))],
    [
      "coordinates",
      hasCoordinates(terminal) ? `${degrees(terminal.latitude)}; ${degrees(terminal.longitude)}` : t("terminals.noCoordinates"),
    ],
    ["hours", hours ? t("terminals.hours", hours) : "—"],
    ...(parked.canView
      ? [[
          "parked",
          trucks ? (
            <span>
              {t("terminals.truckCount", { count: trucks.length })}
              {trucks.map((truck) => (
                <Fragment key={truck.id}>
                  {", "}
                  <Link to={recordPath(routes.resources.trucks.show, truck.id)}>{truckPlate(truck)}</Link>
                </Fragment>
              ))}
            </span>
          ) : "—",
        ] as [string, ReactNode]]
      : []),
    ["notes", displayValue(terminal.notes)],
  ];

  return (
    <Descriptions
      className="resource-detail-view"
      column={1}
      items={rows.map(([key, children]) => ({ children, key, label: t(`terminals.info.${key}`) }))}
      size="small"
    />
  );
};
