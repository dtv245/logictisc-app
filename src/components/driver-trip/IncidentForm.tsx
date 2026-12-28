/** Báo sự cố trong 30 giây: loại, hai câu có hoặc không, một câu mô tả, ảnh và vị trí. */
import { Alert, Button, Card, Form, Input, Radio } from "antd";

import { CallButton } from "@/components/driver-trip/CallButton";
import { DriverMap } from "@/components/driver-trip/DriverMap";
import { DriverScreen } from "@/components/driver-trip/DriverScreen";
import { IncidentTypes } from "@/components/driver-trip/IncidentTypes";
import { OutboxNotice } from "@/components/driver-trip/OutboxNotice";
import { PhotoTiles } from "@/components/driver-trip/PhotoTiles";
import { useDevicePosition } from "@/hooks/driver-trip/useDevicePosition";
import type { DriverTripView } from "@/hooks/driver-trip/useDriverTrip";
import { useDriverTripText } from "@/hooks/driver-trip/useDriverTripText";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import type { DriverIncidentType, DriverTrip } from "@/types/driver-trip/driverTrip.types";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";

const EMERGENCY_PHONE = "115";
const NEEDS_PHOTO: ReadonlySet<DriverIncidentType> = new Set(["ACCIDENT", "DAMAGE"]);

/** Câu hỏi bên trái, Có hoặc Không bên phải; phải khai cỡ `xs` thì antd mới không xếp chồng trên điện thoại. */
const QUESTION = {
  className: "driver-question", labelCol: { xs: { flex: "auto" } }, layout: "horizontal", wrapperCol: { xs: { flex: "none" } },
} as const;

interface IncidentValues {
  canDrive: boolean;
  description?: string;
  hasInjury: boolean;
  incidentType: DriverIncidentType;
  photos?: File[];
}

interface IncidentFormProps {
  back: string;
  outbox: DriverTripView["outbox"];
  record: DriverTripView["record"];
  trip: DriverTrip;
}

export const IncidentForm = ({ back, outbox, record, trip }: IncidentFormProps) => {
  const { join, text, time } = useDriverTripText();
  const guard = useSubmitGuard();
  const [form] = Form.useForm<IncidentValues>();
  const hasInjury = Form.useWatch("hasInjury", form) === true;
  const { isLoading, position, readAt } = useDevicePosition();
  const { dispatcher, position: lastKnown } = trip;
  const point = position ?? lastKnown?.point;
  const place = lastKnown?.label;

  const send = ({ description, photos = [], ...rest }: IncidentValues) =>
    void guard(() =>
      record({
        ...rest,
        at: new Date().toISOString(),
        description: description?.trim() ?? "",
        photos,
        position: point ?? null,
        type: "incident",
      }),
    );
  const yesOrNo = [{ label: text("yes"), value: true }, { label: text("no"), value: false }];
  const mustAnswer = [{ message: text("incident.answer"), required: true }];

  return (
    <DriverScreen
      back={back}
      foot={
        <>
          {hasInjury ? <CallButton block danger phone={EMERGENCY_PHONE} type="primary">{text("incident.call115")}</CallButton> : null}
          <Button block onClick={() => form.submit()} size="large" type={hasInjury ? "default" : "primary"}>{text("incident.send")}</Button>
          {dispatcher ? <CallButton block danger phone={dispatcher.phone}>{text("incident.callNow")}</CallButton> : null}
        </>
      }
      sub={join(trip.number, place && text("incident.at", { place }))}
      title={text("incident.title")}
    >
      <OutboxNotice {...outbox} />
      <Form className="driver-form" form={form} layout="vertical" onFinish={send} onKeyDown={preventEnterSubmit} requiredMark={false} scrollToFirstError size="large" validateTrigger="onBlur">
        <Card size="small" title={text("incident.type")}>
          <Form.Item name="incidentType" rules={[{ message: text("incident.typeRequired"), required: true }]}>
            <IncidentTypes />
          </Form.Item>
        </Card>
        <Card size="small">
          <Form.Item {...QUESTION} label={text("incident.canDrive")} name="canDrive" rules={mustAnswer}>
            <Radio.Group aria-label={text("incident.canDrive")} options={yesOrNo} optionType="button" />
          </Form.Item>
          <Form.Item {...QUESTION} label={text("incident.hasInjury")} name="hasInjury" rules={mustAnswer}>
            <Radio.Group aria-label={text("incident.hasInjury")} options={yesOrNo} optionType="button" />
          </Form.Item>
          <Form.Item name="description">
            <Input.TextArea aria-label={text("incident.description")} maxLength={500} placeholder={text("incident.descriptionHint")} rows={2} />
          </Form.Item>
          <Form.Item
            dependencies={["incidentType"]}
            name="photos"
            rules={[
              {
                validator: async (_, photos: File[] | undefined) => {
                  const type = form.getFieldValue("incidentType") as DriverIncidentType | undefined;
                  if (type && NEEDS_PHOTO.has(type) && !photos?.length) throw new Error(text("incident.photoRequired"));
                },
              },
            ]}
          >
            <PhotoTiles label={text("incident.photos")} />
          </Form.Item>
        </Card>
      </Form>
      {point ? (
        <Card
          extra={<span className="driver-muted">{position ? text("incident.positionAt", { time: time(readAt) }) : text("incident.positionOld")}</span>}
          size="small"
          styles={{ body: { padding: 0 } }}
          title={text("incident.position")}
        >
          <DriverMap
            focusKey={point.join()}
            height={100}
            label={text("incident.position")}
            truck={{ label: (position ? null : place) ?? text("you"), point, state: "late" }}
          />
        </Card>
      ) : isLoading ? null : (
        <Alert message={text("incident.noPosition")} showIcon type="warning" />
      )}
    </DriverScreen>
  );
};
