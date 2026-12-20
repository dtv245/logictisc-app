import React from "react";
import { Tag, Tooltip } from "antd";
import { CircleHelp, Star } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { EconomicBlockNotice } from "@/components/dashboard/economic/EconomicBlockNotice";
import type { EconomicBlockState } from "@/hooks/dashboard/useEconomicOverview";
import type { DriverRow } from "@/utils/dashboard/economicOverview";
import { formatVndShort } from "@/utils/dashboard/vndFormat";
import { routes } from "@/constants/routes";
import { formatDistance } from "@/utils/distance";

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

export const TopDriversTable: React.FC<TopDriversTableProps> = ({ drivers, state, isSample }) => {
  const navigate = useNavigate();
  const maxCompletedLoads = Math.max(0, ...drivers.map((driver) => driver.completedLoads));
  const openTrips = (driverId: string) => navigate(
    `${routes.resources.drivers.show.replace(":id", encodeURIComponent(driverId))}?tab=trips`,
  );

  return (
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
        <p>Xếp hạng theo điểm tổng hợp: đúng giờ, quãng đường, doanh thu và sự cố trong kỳ báo cáo</p>
      </div>
    </div>

    <EconomicBlockNotice state={state} isEmpty={drivers.length === 0} emptyText="Chưa có tài xế nào hoàn thành lô hàng trong kỳ.">
      <div className="ops-drivers-table-wrapper">
        <table className="ops-drivers-table">
          <colgroup>
            <col style={{ width: "6%" }} /><col style={{ width: "18%" }} />
            <col style={{ width: "12%" }} /><col style={{ width: "10%" }} />
            <col style={{ width: "15%" }} /><col style={{ width: "12%" }} />
            <col style={{ width: "14%" }} /><col style={{ width: "13%" }} />
          </colgroup>
          <thead>
            <tr>
              <th className="ops-drivers-table__rank">Hạng</th>
              <th>Tài xế</th>
              <th className="ops-drivers-table__numeric">Lô hàng hoàn thành</th>
              <th className="ops-drivers-table__numeric">Quãng đường</th>
              <th className="ops-drivers-table__numeric">Doanh thu Đóng góp</th>
              <th className="ops-drivers-table__numeric">Tỷ lệ Đúng giờ</th>
              <th className="ops-drivers-table__numeric">
                <span className="ops-drivers-score-heading">Điểm xếp hạng
                  <Tooltip title="Điểm = OTD × 40% + (quãng đường / quãng đường cao nhất) × 30% + (doanh thu / doanh thu cao nhất) × 30% − 2 điểm mỗi sự cố. Điểm được giới hạn trong khoảng 0–100; mức cao nhất tính trên toàn bộ tài xế đủ điều kiện trong kỳ.">
                    <CircleHelp size={14} aria-label="Công thức điểm xếp hạng" />
                  </Tooltip>
                </span>
              </th>
              <th className="ops-drivers-table__numeric">Sự cố</th>
            </tr>
          </thead>
          <tbody>
            {drivers.map((driver) => (
              <tr
                key={driver.id}
                className="ops-drivers-table__driver-row"
                role="link"
                tabIndex={0}
                aria-label={`Xem lịch sử chuyến của ${driver.name}`}
                onClick={() => openTrips(driver.id)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    openTrips(driver.id);
                  }
                }}
              >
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
                      <i style={{ width: `${maxCompletedLoads > 0 ? (driver.completedLoads / maxCompletedLoads) * 100 : 0}%` }} />
                    </div>
                    <span>{driver.completedLoads} lô</span>
                  </div>
                </td>
                <td className="ops-drivers-table__numeric">{formatDistance(driver.totalMiles, "mi", { locale: "vi-VN" })}</td>
                <td className="ops-drivers-table__numeric">
                  <strong>{formatVndShort(driver.revenue)}</strong>
                </td>
                <td className="ops-drivers-table__numeric">{driver.onTimePercent}%</td>
                <td className="ops-drivers-table__numeric">{driver.score} / 100</td>
                <td className="ops-drivers-table__numeric">{driver.exceptionsCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </EconomicBlockNotice>
  </div>
  );
};
