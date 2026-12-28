/** Khung một màn trên điện thoại tài xế: đầu trang, phần cuộn ở giữa, nút lớn ở đáy. */
import { ArrowLeftOutlined } from "@ant-design/icons";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { LinkButton } from "@/components/ui/LinkButton";

import "./DriverScreen.scss";

interface DriverScreenProps {
  /** Đường dẫn của nút quay lại. */
  back?: string;
  children: ReactNode;
  extra?: ReactNode;
  foot?: ReactNode;
  sub?: string;
  title: string;
}

export const DriverScreen = ({ back, children, extra, foot, sub, title }: DriverScreenProps) => {
  const { t } = useTranslation();
  return (
    <div className="driver-screen">
      <header className="driver-screen__head">
        {back ? <LinkButton aria-label={t("driverTrip.back")} icon={<ArrowLeftOutlined />} size="large" to={back} type="text" /> : null}
        <div className="driver-screen__title">
          <h1>{title}</h1>
          {sub ? <p>{sub}</p> : null}
        </div>
        {extra}
      </header>
      <main className="driver-screen__body">{children}</main>
      {foot ? <footer className="driver-screen__foot">{foot}</footer> : null}
    </div>
  );
};
