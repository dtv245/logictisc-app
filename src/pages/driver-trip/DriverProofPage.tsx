/** Biên bản giao hàng: ảnh vừa chụp, người ký, số kiện nhận và kiện hỏng. */
import { Button, Checkbox, Form, Input } from "antd";
import { useTranslation } from "react-i18next";
import { Navigate, useParams } from "react-router-dom";

import { CallButton } from "@/components/driver-trip/CallButton";
import { CameraButton } from "@/components/driver-trip/CameraButton";
import { DriverScreen } from "@/components/driver-trip/DriverScreen";
import { OutboxNotice } from "@/components/driver-trip/OutboxNotice";
import { PhotoPreview } from "@/components/driver-trip/PhotoPreview";
import { PhotoTiles } from "@/components/driver-trip/PhotoTiles";
import { ProofChecks } from "@/components/driver-trip/ProofChecks";
import { NumberInput } from "@/components/forms/NumberInput";
import { driverTripPaths } from "@/constants/driverTripPaths";
import { useDriverTripView } from "@/hooks/driver-trip/useDriverTrip";
import { useDriverTripText } from "@/hooks/driver-trip/useDriverTripText";
import { useSubmitGuard } from "@/hooks/forms/useSubmitGuard";
import { currentStop, nextStep } from "@/utils/driver-trip/driverTrip";
import { numberRangeRule } from "@/utils/forms/fieldValidators";
import { preventEnterSubmit } from "@/utils/forms/preventEnterSubmit";

interface ProofForm {
  damaged: number;
  damagedPhotos?: File[];
  isRefused?: boolean;
  received: number;
  refusalReason?: string;
  signerName?: string;
}

export const DriverProofPage = () => {
  const { t } = useTranslation();
  const { stopId } = useParams();
  const { outbox, photo, record, takePhoto, token, trip } = useDriverTripView();
  const { join, packages, text } = useDriverTripText();
  const guard = useSubmitGuard();
  const [form] = Form.useForm<ProofForm>();
  const isRefused = Form.useWatch("isRefused", form) === true;
  const damaged = Form.useWatch("damaged", form) ?? 0;
  const paths = driverTripPaths(token);
  const stop = currentStop(trip);
  const taken = photo && photo.stopId === stopId ? photo : null;

  // Gửi xong thì bước này đã qua: quay về màn điểm dừng, xong hẳn điểm thì về chuyến.
  if (!stop || stop.id !== stopId || nextStep(stop) !== "signed") {
    return <Navigate replace to={stopId ? paths.stop(stopId) : paths.home} />;
  }
  const total = stop.packages;
  const isLastStop = trip.stops.at(-1)?.id === stop.id;

  const send = ({ damaged: broken, damagedPhotos = [], received, refusalReason, signerName }: ProofForm) =>
    void guard(() => {
      if (!taken) return;
      return record({
        at: new Date().toISOString(),
        damaged: broken,
        photos: [taken.file, ...(broken > 0 ? damagedPhotos : [])],
        position: taken.position,
        received,
        refusalReason: isRefused ? (refusalReason?.trim() ?? null) : null,
        signerName: isRefused ? null : (signerName?.trim() ?? null),
        stopId: stop.id,
        type: "proof",
      });
    });
  const sendLabel = isRefused ? "proof.sendRefused" : isLastStop ? "proof.sendLast" : "proof.send";

  return (
    <DriverScreen
      back={paths.stop(stop.id)}
      foot={
        taken ? (
          <>
            <Button block onClick={() => form.submit()} size="large" type="primary">{text(sendLabel)}</Button>
            <CameraButton block onTake={(next) => takePhoto(stop.id, next)}>{text("proof.retake")}</CameraButton>
          </>
        ) : (
          <CameraButton block onTake={(next) => takePhoto(stop.id, next)} type="primary">{text("proof.open")}</CameraButton>
        )
      }
      sub={join(stop.loadNumber, stop.place)}
      title={text("stepActions.signed")}
    >
      <OutboxNotice {...outbox} />
      <div className="driver-camera">
        {taken ? <PhotoPreview alt={text("proof.photo")} file={taken.file} /> : <p>{text("proof.empty")}</p>}
      </div>
      {taken ? (
        <>
          <ProofChecks needsSignature={!isRefused} photo={taken} stop={stop} token={token} />
          <Form
            form={form}
            initialValues={{ damaged: 0, received: total ?? undefined }}
            layout="vertical"
            onFinish={send}
            onKeyDown={preventEnterSubmit}
            scrollToFirstError
            size="large"
            validateTrigger="onBlur"
          >
            {isRefused ? (
              <Form.Item label={text("proof.reason")} name="refusalReason" rules={[{ message: text("proof.reasonRequired"), required: true, whitespace: true }]}>
                <Input.TextArea maxLength={500} rows={2} />
              </Form.Item>
            ) : (
              <Form.Item label={text("proof.signer")} name="signerName" rules={[{ message: text("proof.signerRequired"), required: true, whitespace: true }]}>
                <Input autoComplete="off" maxLength={120} />
              </Form.Item>
            )}
            <Form.Item name="isRefused" valuePropName="checked">
              <Checkbox>{text("proof.refused")}</Checkbox>
            </Form.Item>
            {isRefused && trip.dispatcher ? (
              <CallButton block className="driver-form__call" phone={trip.dispatcher.phone}>{text("call", { name: trip.dispatcher.name })}</CallButton>
            ) : null}
            <div className="driver-pair">
              <Form.Item
                dependencies={["damaged"]}
                label={text("proof.received")}
                name="received"
                rules={[
                  { message: text("proof.countRequired"), required: true },
                  numberRangeRule({ message: t("forms.validation.nonNegative"), min: 0 }),
                  {
                    validator: async (_, received: number | undefined) => {
                      const sum = (received ?? 0) + ((form.getFieldValue("damaged") as number | undefined) ?? 0);
                      if (total !== null && received !== undefined && received !== null && sum !== total) {
                        throw new Error(text("proof.countMismatch", { total: packages(total) }));
                      }
                    },
                  },
                ]}
              >
                <NumberInput inputMode="numeric" precision={0} />
              </Form.Item>
              <Form.Item
                label={text("proof.damaged")}
                name="damaged"
                normalize={(value: number | null) => value ?? 0}
                rules={[numberRangeRule({ message: t("forms.validation.nonNegative"), min: 0 })]}
              >
                <NumberInput inputMode="numeric" precision={0} />
              </Form.Item>
            </div>
            {damaged > 0 ? (
              <Form.Item label={text("proof.damagedPhotos")} name="damagedPhotos" rules={[{ message: text("proof.damagedPhotosRequired"), required: true }]}>
                <PhotoTiles label={text("proof.damagedPhotos")} />
              </Form.Item>
            ) : null}
          </Form>
        </>
      ) : null}
    </DriverScreen>
  );
};
