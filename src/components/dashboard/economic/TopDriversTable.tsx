import React from "react";
import { Tag } from "antd";
import { Star } from "lucide-react";

import { EconomicBlockNotice } from "@/components/dashboard/economic/EconomicBlockNotice";
import type { EconomicBlockState } from "@/hooks/dashboard/useEconomicOverview";
import type { DriverRow } from "@/utils/dashboard/economicOverview";
import { formatVndShort } from "@/utils/dashboard/vndFormat";

interface TopDriversTableProps {
  drivers: DriverRow[];
  state: EconomicBlockState;
  isSample: boolean;
}

const RANK_CLASS: Record<number, string> = {
  1: "ops-rank-badge--gold",
  2: "ops-rank-badge--silver",
  3: "ops-rank-badge--bronze",
};
const RANK_MEDAL: Record<number, string> = { 1: "🥇", 2: "🥈", 3: "🥉" };

export const TopDriversTable: React.FC<TopDriversTableProps> = ({ drivers, state, isSample }) => (
  <div className="ops-economic-section__drivers">
    <div className="ops-economic-section__drivers__header">
      <div>
        <div className="ops-drivers-title">
          <h3>Bảng Xếp Hạng Top Tài Xế</h3>
          <span className="ops-badge-star">
            <Star size={12} fill="#d97706" /> Top Performers
          </span>
          {isSample ? <Tag color="orange">Dữ liệu mẫu từ backend</Tag> : null}
        </div>
        <p>Xếp hạng theo điểm tổng hợp: tỷ lệ đúng giờ, sản lượng và doanh thu trong 6 tháng gần nhất</p>
      </div>
    </div>

    <EconomicBlockNotice state={state} isEmpty={drivers.length === 0} emptyText="Chưa có tài xế nào hoàn thành lô hàng trong kỳ.">
      <div className="ops-drivers-table-wrapper">
        <table className="ops-drivers-table">
          <thead>
            <tr>
              <th className="ops-drivers-table__rank">Hạng</th>
              <th>Tài xế</th>
              <th>Lô hàng hoàn thành</th>
              <th>Doanh thu Đóng góp</th>
              <th>Tỷ lệ Đúng giờ</th>
              <th>Điểm xếp hạng</th>
              <th>Sự cố</th>
            </tr>
          </thead>
          <tbody>
            {drivers.map((driver) => (
              <tr key={driver.id}>
                <td className="ops-drivers-table__rank">
                  <span className={`ops-rank-badge ${RANK_CLASS[driver.rank] ?? "ops-rank-badge--normal"}`}>
                    {RANK_MEDAL[driver.rank] ?? driver.rank}
                  </span>
                </td>
                <td>
                  <div className="ops-driver-profile">
                    <div className="ops-driver-profile__avatar">{driver.initials}</div>
                    <div className="ops-driver-profile__info">
                      <strong>{driver.name}</strong>
                    </div>
                  </div>
                </td>
                <td>
                  <div className="ops-progress-mini">
                    <div className="ops-progress-mini__bar">
                      <i style={{ width: `${driver.loadsPercent}%` }} />
                    </div>
                    <span>{driver.completedLoads} lô</span>
                  </div>
                </td>
                <td>
                  <strong>{formatVndShort(driver.revenue)}</strong>
                </td>
                <td>{driver.onTimePercent}%</td>
                <td>{driver.score} / 100</td>
                <td>{driver.exceptionsCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </EconomicBlockNotice>
  </div>
);
