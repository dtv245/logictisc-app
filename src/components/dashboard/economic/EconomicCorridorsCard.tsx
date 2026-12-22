import React from "react";
import { Tooltip } from "antd";
import { Route } from "lucide-react";

import { EconomicBlockNotice } from "@/components/dashboard/economic/EconomicBlockNotice";
import type { EconomicBlockState } from "@/hooks/dashboard/useEconomicOverview";
import type { CorridorRow } from "@/utils/dashboard/economicOverview";
import { formatVndShort } from "@/utils/dashboard/vndFormat";

interface EconomicCorridorsCardProps {
  corridors: CorridorRow[];
  state: EconomicBlockState;
}

export const EconomicCorridorsCard: React.FC<EconomicCorridorsCardProps> = ({ corridors, state }) => (
  <div className="ops-summary-card">
    <div className="ops-summary-card__header">
      <h3>Tuyến Vận Chuyển Trọng Điểm</h3>
      <Tooltip title="Các tuyến (tỉnh đi ⇄ tỉnh đến) có doanh thu cao nhất, tính trên toàn bộ lô hàng">
        <Route size={16} color="#64748b" />
      </Tooltip>
    </div>
    <div className="ops-corridors-period-note">Toàn thời gian · API tuyến hiện chưa hỗ trợ lọc kỳ</div>

    <EconomicBlockNotice state={state} isEmpty={corridors.length === 0} emptyText="Chưa có lô hàng nào có doanh thu theo tuyến.">
      <ul className="ops-summary-card__corridor-list">
        {corridors.map((corridor) => (
          <li className="ops-corridor-item" key={corridor.name}>
            <div className="ops-corridor-item__top">
              <span>{corridor.name}</span>
              <span className="ops-corridor-item__revenue">{formatVndShort(corridor.revenue)}</span>
            </div>
            <div className="ops-corridor-item__bar">
              <i style={{ width: `${corridor.share * 100}%` }} />
            </div>
            <div className="ops-corridor-item__stats">
              <span>{corridor.loadCount} lô hàng</span>
              {corridor.marginPercent === null ? (
                <Tooltip title="Chưa có dữ liệu chi phí">
                  <span className="ops-corridor-item__margin ops-corridor-item__margin--unknown">Biên LN: —</span>
                </Tooltip>
              ) : (
                <span className="ops-corridor-item__margin">Biên LN: {corridor.marginPercent}%</span>
              )}
            </div>
          </li>
        ))}
      </ul>
    </EconomicBlockNotice>
  </div>
);
