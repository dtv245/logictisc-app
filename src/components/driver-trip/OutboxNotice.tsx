/** Báo những việc đã bấm mà văn phòng chưa nhận. */
import { Alert, Button } from "antd";
import { useTranslation } from "react-i18next";

import type { DriverTripView } from "@/hooks/driver-trip/useDriverTrip";
import { apiErrorText } from "@/utils/http/apiErrorText";

export const OutboxNotice = ({ count, error, mustStayOpen, retry, skip }: DriverTripView["outbox"]) => {
  const { t } = useTranslation();
  if (count === 0) return null;
  const reason = error ? apiErrorText(error, t, t("driverTrip.outbox.refused")) : t("driverTrip.outbox.waiting");
  return (
    <Alert
      action={
        <div className="driver-stack">
          <Button onClick={retry}>{t("driverTrip.outbox.retry")}</Button>
          {error ? <Button danger onClick={skip}>{t("driverTrip.outbox.skip")}</Button> : null}
        </div>
      }
      description={mustStayOpen ? t("driverTrip.outbox.stayOpen") : undefined}
      message={`${t("driverTrip.outbox.title", { count })}. ${reason}`}
      showIcon
      type={error ? "error" : "warning"}
    />
  );
};
