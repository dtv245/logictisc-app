/** Trang của tài xế, mở bằng link có mã riêng: tải chuyến rồi giao cho màn con, hoặc nói rõ vì sao chưa có chuyến. */
import { Button, Result, Spin } from "antd";
import { useTranslation } from "react-i18next";
import { Outlet, useParams } from "react-router-dom";

import { DriverScreen } from "@/components/driver-trip/DriverScreen";
import { useDriverTrip, type DriverTripView } from "@/hooks/driver-trip/useDriverTrip";
import { useProofPhoto } from "@/hooks/driver-trip/useProofPhoto";
import { isClientError } from "@/utils/http/isClientError";

const TripLoader = ({ token }: { token: string }) => {
  const { t } = useTranslation();
  const { data, error, isConnected, loadedAt, outbox, record, refetch } = useDriverTrip(token);
  const { photo, takePhoto } = useProofPhoto();
  const text = (key: string) => t(`driverTrip.${key}`);

  if (data) {
    const view: DriverTripView = { loadedAt, outbox, photo, record, takePhoto, token, trip: data };
    return <Outlet context={view} />;
  }
  if (!isConnected) {
    return (
      <DriverScreen title={text("title")}>
        <Result status="info" subTitle={text("notConnected.hint")} title={text("notConnected.title")} />
      </DriverScreen>
    );
  }
  if (!error) {
    return (
      <DriverScreen title={text("title")}>
        <Spin className="driver-screen__loading" size="large" tip={text("loading")}><div /></Spin>
      </DriverScreen>
    );
  }
  // Link chỉ có một mã: máy chủ từ chối nghĩa là mã sai hoặc đã hết hạn, thử lại cũng vậy.
  const isExpired = isClientError(error);
  return (
    <DriverScreen title={text("title")}>
      <Result
        extra={isExpired ? null : <Button onClick={() => void refetch()} size="large" type="primary">{text("retry")}</Button>}
        status={isExpired ? "warning" : "error"}
        subTitle={text(isExpired ? "expired.hint" : "failed.hint")}
        title={text(isExpired ? "expired.title" : "failed.title")}
      />
    </DriverScreen>
  );
};

export const DriverTripRoot = () => {
  const { token = "" } = useParams();
  // Mỗi link có hàng chờ gửi riêng, đổi link thì bắt đầu lại từ đầu.
  return <TripLoader key={token} token={token} />;
};
