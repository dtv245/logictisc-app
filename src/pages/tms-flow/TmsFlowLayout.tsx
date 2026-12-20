import { Button } from "antd";
import { Plus } from "lucide-react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";

import { routes } from "@/constants/routes";
import "@/styles/tms-flow.scss";

/** Real `/tms` shell: no demo provider, no fixture chrome. */
export function TmsFlowLayout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // /tms/dispatch (cả 3 tab) đã có nút "Tạo lô hàng" riêng.
  const showCreateAction = pathname !== routes.tmsFlow.dispatch;

  return (
    <div className="tms-flow">
      {showCreateAction ? (
        <div className="tms-workspace-actions">
          <Button
            icon={<Plus size={15} aria-hidden="true" />}
            onClick={() => navigate(routes.resources.loads.create)}
            type="primary"
          >
            Tạo lô hàng
          </Button>
        </div>
      ) : null}
      <Outlet />
    </div>
  );
}
