/** Định nghĩa columns cho Load resource với chuẩn UX/a11y và Design Tokens. */
import { Link } from "react-router-dom";
import { Tooltip } from "antd";
import { routes } from "@/constants/routes";
import { createCrudColumns } from "@/components/crud/crudColumns";
import { displayValue } from "@/utils/formatters/display";
import type { Load } from "@/types/loads/load.types";
import { LoadAiOverviewCell } from "@/components/loads/ai/LoadAiOverviewCell";
import { subjectStatusTones } from "@/utils/statusTone";

export const loadColumns = createCrudColumns<Load>(
  "loads",
  [
    {
      dataIndex: "number",
      titleKey: "columns.loads.number",
      sorter: true,
      width: 140,
      minWidth: 120,
      ellipsis: true,
      render: (value: unknown, record: Load) => {
        const text = displayValue(value);
        if (text === "—") {
          return <span className="table-cell-empty">—</span>;
        }
        return (
          <Tooltip title={text}>
            <Link
              to={routes.resources.loads.show.replace(":id", String(record.id))}
              className="table-number-link table-cell-ellipsis"
            >
              {text}
            </Link>
          </Tooltip>
        );
      },
    },
    {
      dataIndex: "name",
      titleKey: "columns.loads.name",
      sorter: true,
      minWidth: 180,
      ellipsis: true,
      render: (value: unknown) => {
        if (!value || String(value).trim() === "") {
          return <span className="table-cell-empty">—</span>;
        }
        const text = String(value);
        return (
          <Tooltip title={text}>
            <span className="table-cell-ellipsis">{text}</span>
          </Tooltip>
        );
      },
    },
    {
      dataIndex: "status",
      titleKey: "columns.loads.status",
      status: subjectStatusTones.loads,
      sorter: true,
      width: 170,
      minWidth: 150,
    },
    {
      dataIndex: "customerName",
      titleKey: "columns.loads.customerName",
      minWidth: 180,
      ellipsis: true,
      render: (value: unknown, record: Load) => {
        const text = value ? String(value) : (record.customerId ? String(record.customerId) : "");
        if (!text.trim()) {
          return <span className="table-cell-empty">—</span>;
        }
        return (
          <Tooltip title={text}>
            <span className="table-cell-ellipsis">{text}</span>
          </Tooltip>
        );
      },
    },
    {
      dataIndex: "assignedTruckNumber",
      titleKey: "columns.loads.assignedTruckNumber",
      width: 160,
      minWidth: 140,
      ellipsis: true,
      render: (value: unknown) => {
        if (!value || String(value).trim() === "") {
          return <span className="table-cell-empty">—</span>;
        }
        const text = String(value);
        return (
          <Tooltip title={text}>
            <span className="tabular-nums table-cell-ellipsis">{text}</span>
          </Tooltip>
        );
      },
    },
    {
      dataIndex: "id",
      titleKey: "columns.loads.aiAssistant",
      width: 170,
      minWidth: 150,
      render: (_value: unknown, record: Load) => (
        <LoadAiOverviewCell loadId={record.id} />
      ),
    },
  ],
  {
    actionsWidth: 130,
    fixedActions: "right",
  },
);


