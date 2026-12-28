/** Màn đăng nhập: bằng Lark, hoặc bằng tài khoản công ty khi Lark đang lỗi. */
import { LoginOutlined, SafetyCertificateOutlined } from "@ant-design/icons";
import { useLogin } from "@refinedev/core";
import { Alert, Button, Card, Typography } from "antd";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router-dom";

import { AppLogo } from "@/components/ui/AppLogo";
import { env } from "@/config/env";
import { useLarkLogin } from "@/hooks/auth/useLarkLogin";

export const LoginPage = () => {
  const { t } = useTranslation();
  const larkLogin = useLarkLogin();
  const oidcLogin = useLogin();
  // `createAuthProvider.check()` dựng link `/login?returnTo=<path>` khi chặn
  // deep-link hoặc phiên hết hạn; đọc lại để trả người dùng đúng trang ban đầu.
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get("returnTo") ?? undefined;

  return (
    <main className="login-page">
      <Card className="login-card">
        <div className="login-heading">
          <AppLogo size={48} />
          <Typography.Title level={2}>{env.appName}</Typography.Title>
          <Typography.Text type="secondary">{t("auth.description")}</Typography.Text>
        </div>
        <div className="login-actions">
          <Button
            block
            icon={<LoginOutlined aria-hidden="true" />}
            loading={larkLogin.isLoading}
            onClick={() => larkLogin.startLogin(returnTo)}
            size="large"
            type="primary"
          >
            {t("auth.larkSignIn")}
          </Button>
          <Button
            block
            loading={oidcLogin.isLoading}
            onClick={() => oidcLogin.mutate(returnTo ? { returnTo } : {})}
            size="large"
          >
            {t("auth.oidcSignIn")}
          </Button>
        </div>
        <Alert message={t("auth.insideLark")} showIcon type="info" />
        <Typography.Text className="login-footer" type="secondary">
          <SafetyCertificateOutlined aria-hidden="true" /> {t("auth.staffOnly")}
        </Typography.Text>
      </Card>
    </main>
  );
};
