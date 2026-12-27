/** Cột của danh sách kho bãi. */
import { createCrudColumns } from "@/components/crud/crudColumns";
import {
  TerminalAddressCell,
  TerminalCodeCell,
  TerminalHoursCell,
  TerminalNameCell,
  TerminalNumberCell,
  TerminalParkedCell,
} from "@/components/terminals/TerminalListCells";
import type { Terminal } from "@/types/terminals/terminal.types";

export const terminalColumns = createCrudColumns<Terminal>(
  "terminals",
  [
    {
      dataIndex: "id",
      titleKey: "terminals.columns.number",
      width: 60,
      render: (_, terminal, index) => <TerminalNumberCell index={index} terminal={terminal} />,
    },
    {
      dataIndex: "name",
      titleKey: "terminals.columns.name",
      sorter: true,
      width: 176,
      render: (_, terminal) => <TerminalNameCell terminal={terminal} />,
    },
    {
      dataIndex: "code",
      titleKey: "terminals.columns.code",
      sorter: true,
      width: 116,
      render: (_, terminal) => <TerminalCodeCell terminal={terminal} />,
    },
    {
      dataIndex: "addressLine1",
      titleKey: "terminals.columns.address",
      width: 170,
      render: (_, terminal) => <TerminalAddressCell terminal={terminal} />,
    },
    {
      dataIndex: "workingHoursOpen",
      titleKey: "terminals.columns.hours",
      width: 104,
      render: (_, terminal) => <TerminalHoursCell terminal={terminal} />,
    },
    {
      dataIndex: "latitude",
      titleKey: "terminals.columns.parked",
      width: 80,
      render: (_, terminal) => <TerminalParkedCell terminal={terminal} />,
    },
  ],
  { renderActions: null },
);
