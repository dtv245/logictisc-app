import React from "react";
import { Spin } from "antd";

import type { EconomicBlockState } from "@/hooks/dashboard/useEconomicOverview";

interface EconomicBlockNoticeProps {
  state: EconomicBlockState;
  isEmpty: boolean;
  emptyText: string;
  children: React.ReactNode;
}

/** Shows loading, no-permission, error or empty in place of a report block. */
export const EconomicBlockNotice: React.FC<EconomicBlockNoticeProps> = ({ state, isEmpty, emptyText, children }) => {
  if (state.isLoading) {
    return (
      <div className="ops-econ-notice" role="status">
        <Spin size="small" /> Đang tải dữ liệu…
      </div>
    );
  }
  if (state.isForbidden) {
    return <div className="ops-econ-notice">Tài khoản của bạn không có quyền xem báo cáo này.</div>;
  }
  if (state.error) {
    return (
      <div className="ops-econ-notice ops-econ-notice--error" role="alert">
        Không tải được dữ liệu: {state.error.message}
      </div>
    );
  }
  if (isEmpty) {
    return <div className="ops-econ-notice">{emptyText}</div>;
  }
  return <>{children}</>;
};
