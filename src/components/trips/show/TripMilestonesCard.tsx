/** Thẻ "Mốc thời gian hành trình": khởi tạo, xuất bến, hoàn thành và hủy chuyến. */
import { CalendarOutlined, CheckOutlined, ClockCircleOutlined, CloseOutlined } from "@ant-design/icons";
import { Tag } from "antd";
import { useTranslation } from "react-i18next";

import type { Trip } from "@/types/trips/trip.types";
import { formatDateTime } from "@/utils/formatters/dateTime";
import { isStatus } from "@/utils/statusMatch";

import styles from "./TripShowPage.module.css";

export const TripMilestonesCard = ({ trip }: { trip: Trip }) => {
  const { t } = useTranslation();
  const completedAtInconsistent = Boolean(
    trip.completedAt && !isStatus(trip.status, "completed"),
  );

  const milestones: Array<{
    key: string;
    label: string;
    time?: string | null;
    danger?: boolean;
    warning?: boolean;
  }> = [
    {
      key: "created",
      label: t("trips.detail.milestones.created", {
        defaultValue: "Khởi tạo chuyến",
      }),
      time: trip.createdAt,
    },
    {
      key: "dispatched",
      label: t("trips.detail.milestones.dispatched", {
        defaultValue: "Xuất bến / Điều phối",
      }),
      time: trip.dispatchedAt,
    },
    {
      key: "completed",
      label: t("trips.detail.milestones.completed", {
        defaultValue: "Hoàn thành chuyến",
      }),
      time: trip.completedAt,
      warning: completedAtInconsistent,
    },
  ];

  if (trip.cancelledAt || isStatus(trip.status, "CANCELLED")) {
    milestones.push({
      key: "cancelled",
      label: t("trips.detail.milestones.cancelled", {
        defaultValue: "Hủy chuyến",
      }),
      time: trip.cancelledAt,
      danger: true,
    });
  }

  return (
    <section
      className={styles.sectionCard}
      data-testid="trip-milestones-card"
    >
      <div className={styles.sectionHeader}>
        <div className={styles.sectionHeading}>
          <h3 className={styles.sectionTitle}>
            <CalendarOutlined
              className={styles.sectionTitleIcon}
              aria-hidden="true"
            />
            <span>
              {t("trips.detail.timeline", {
                defaultValue: "Mốc thời gian hành trình",
              })}
            </span>
          </h3>
          <span className={styles.sectionDesc}>
            {t("trips.detail.timelineDesc", {
              defaultValue:
                "Tiến trình các thời điểm vận hành chính của chuyến xe",
            })}
          </span>
        </div>
      </div>

      <div className={styles.sectionBody}>
        <ol className={styles.milestoneList}>
          {milestones.map((item) => {
            const hasTime = Boolean(item.time);
            const dotClass = item.danger
              ? `${styles.milestoneDot} ${styles.milestoneDotDanger}`
              : hasTime
                ? `${styles.milestoneDot} ${styles.milestoneDotDone}`
                : styles.milestoneDot;

            return (
              <li className={styles.milestoneItem} key={item.key}>
                <span className={dotClass} aria-hidden="true">
                  {item.danger ? (
                    <CloseOutlined />
                  ) : hasTime ? (
                    <CheckOutlined />
                  ) : (
                    <ClockCircleOutlined />
                  )}
                </span>
                <div className={styles.milestoneBody}>
                  <span className={styles.milestoneTitle}>
                    {item.label}
                    {item.warning ? (
                      <Tag
                        color="warning"
                        style={{ marginLeft: 8, fontSize: 11 }}
                      >
                        {t("trips.fields.inconsistent", {
                          defaultValue: "Không nhất quán",
                        })}
                      </Tag>
                    ) : null}
                  </span>
                  {hasTime ? (
                    <span className={styles.milestoneTime}>
                      {formatDateTime(item.time)}
                    </span>
                  ) : (
                    <span className={styles.milestonePending}>
                      {t("trips.detail.milestones.pending", {
                        defaultValue: "Chưa ghi nhận",
                      })}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
};
