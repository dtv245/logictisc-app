/** Kết nối Lark: đăng nhập, bot thông báo, Lark Base và tài khoản của nhân viên ở một chỗ. */
import { SyncOutlined } from "@ant-design/icons";
import { Alert, App, Button, Card, Col, Flex, Row, Skeleton } from "antd";
import { useTranslation } from "react-i18next";

import { LarkBaseCard } from "@/components/settings/LarkBaseCard";
import { LarkBotCard } from "@/components/settings/LarkBotCard";
import { LarkCheckAlert } from "@/components/settings/LarkCheckAlert";
import { LarkEmployeesCard } from "@/components/settings/LarkEmployeesCard";
import { LarkSeverityCard } from "@/components/settings/LarkSeverityCard";
import { LarkSignInCard } from "@/components/settings/LarkSignInCard";
import { ForbiddenState, QueryErrorState } from "@/components/ui/ErrorStates";
import { PageHeader } from "@/components/ui/PageHeader";
import { useLarkSettings, type LarkRun } from "@/hooks/lark/useLarkSettings";
import { useApiError } from "@/hooks/ui/useApiError";
import { ApiHttpError } from "@/lib/httpError";
import { apiErrorText } from "@/utils/http/apiErrorText";

import "./LarkSettings.scss";

const TITLE_ID = "lark-settings-title";

export const LarkSettingsPage = () => {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const { showApiError } = useApiError();
  const { action, check, isConnected, settings } = useLarkSettings();
  const text = (key: string) => t(`larkSettings.${key}`);

  const run: LarkRun = async (task, done) => {
    try {
      await action.mutateAsync(task);
      if (done) void message.success(done);
      return true;
    } catch (error) {
      showApiError(error);
      return false;
    }
  };

  const renderBody = () => {
    if (!isConnected) {
      return <Alert description={text("notConnected.description")} message={text("notConnected.title")} showIcon type="warning" />;
    }
    if (settings.data) {
      const { base, bot, employees, signIn } = settings.data;
      const shared = { isBusy: action.isLoading, run };
      return (
        <Row gutter={[16, 16]}>
          <Col xl={12} xs={24}><LarkSignInCard signIn={signIn} {...shared} /></Col>
          <Col xl={12} xs={24}><LarkBaseCard base={base} {...shared} /></Col>
          <Col xl={12} xs={24}><LarkBotCard bot={bot} {...shared} /></Col>
          <Col xl={12} xs={24}>
            <Flex gap={16} vertical>
              <LarkEmployeesCard employees={employees} {...shared} />
              <LarkSeverityCard windows={bot.windows} />
            </Flex>
          </Col>
        </Row>
      );
    }
    if (settings.error instanceof ApiHttpError && settings.error.statusCode === 403) return <ForbiddenState />;
    if (settings.error) {
      return (
        <QueryErrorState
          description={apiErrorText(settings.error, t, text("error"))}
          onRetry={() => void settings.refetch()}
          retrying={settings.isFetching}
        />
      );
    }
    return <Card><Skeleton active paragraph={{ rows: 12 }} /></Card>;
  };

  return (
    <main aria-labelledby={TITLE_ID} className="resource-list-page lark-settings">
      <PageHeader
        extra={
          <Button
            disabled={!isConnected}
            icon={<SyncOutlined aria-hidden />}
            loading={check.isLoading}
            onClick={() => check.mutate(undefined, { onError: showApiError })}
          >
            {text("check.button")}
          </Button>
        }
        breadcrumb={[t("settings.title"), text("title")]}
        id={TITLE_ID}
        showTitle
        summary={text("summary")}
        title={text("title")}
      />
      {check.data ? <LarkCheckAlert checks={check.data} /> : null}
      {renderBody()}
    </main>
  );
};
