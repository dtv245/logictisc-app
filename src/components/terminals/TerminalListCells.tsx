/** Các ô của danh sách kho bãi. */
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { TwoLineCell } from "@/components/ui/TwoLineCell";
import { recordPath, routes } from "@/constants/routes";
import { useParkedTrucks } from "@/hooks/terminals/useParkedTrucks";
import { useQuickViewParam } from "@/hooks/crud/useQuickViewParam";
import type { Terminal } from "@/types/terminals/terminal.types";
import { placeName } from "@/utils/loads/loadListRow";
import { terminalHours, terminalTypeLabel } from "@/utils/terminals/terminalDisplay";

const Empty = () => <span className="table-cell-empty">—</span>;

interface TerminalCellProps {
  terminal: Terminal;
}

/** Số trùng với số ghi trên bản đồ. */
export const TerminalNumberCell = ({ index, terminal }: TerminalCellProps & { index: number }) => {
  const { viewId } = useQuickViewParam();
  return (
    <span className={viewId === terminal.id ? "place-number place-number--active" : "place-number"}>{index + 1}</span>
  );
};

export const TerminalNameCell = ({ terminal }: TerminalCellProps) => (
  <TwoLineCell
    main={
      <Link
        className="table-number-link"
        onClick={(event) => event.stopPropagation()}
        to={recordPath(routes.resources.terminals.show, terminal.id)}
      >
        {terminal.name}
      </Link>
    }
    sub={terminal.notes?.trim()}
  />
);

export const TerminalCodeCell = ({ terminal }: TerminalCellProps) => {
  const { t } = useTranslation();
  return <TwoLineCell main={terminal.code} sub={terminalTypeLabel(terminal.type, t)} />;
};

export const TerminalAddressCell = ({ terminal }: TerminalCellProps) =>
  placeName(terminal.addressLine1, terminal.addressCity, terminal.addressState) || <Empty />;

export const TerminalHoursCell = ({ terminal }: TerminalCellProps) => {
  const { t } = useTranslation();
  const hours = terminalHours(terminal);
  return hours ? t("terminals.hours", hours) : <Empty />;
};

export const TerminalParkedCell = ({ terminal }: TerminalCellProps) => {
  const { t } = useTranslation();
  const trucks = useParkedTrucks().at(terminal.id);
  return trucks ? t("terminals.truckCount", { count: trucks.length }) : <Empty />;
};
