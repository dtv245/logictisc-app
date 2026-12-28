/** Cửa sổ xem, ghi, sửa hoặc hủy một ca, dùng chung cho hồ sơ tài xế và bảng công cả đội. */
import { ShiftDetailsDrawer } from "@/components/drivers/attendance/ShiftDetails";
import { ShiftFormModal, VoidShiftModal, type ShiftDialogProps } from "@/components/drivers/attendance/ShiftDialogs";
import { useDialogSession } from "@/hooks/ui/useDialogSession";

export interface ShiftAction extends Pick<ShiftDialogProps, "driverId" | "shift" | "suggestion"> {
  driverName?: string;
  kind: "form" | "view" | "void";
}

interface ShiftActionDialogProps {
  action: ShiftAction | undefined;
  canEdit: boolean;
  onChange: (action: ShiftAction | undefined) => void;
}

export const ShiftActionDialog = ({ action, canEdit, onChange }: ShiftActionDialogProps) => {
  const { id, shown } = useDialogSession(action);
  if (!shown) return null;

  const { driverName, kind, ...shift } = shown;
  const dialog = { ...shift, onClose: () => onChange(undefined), open: action !== undefined };
  if (kind === "form") return <ShiftFormModal key={id} {...dialog} />;
  if (kind === "void") return <VoidShiftModal key={id} {...dialog} />;
  return (
    <ShiftDetailsDrawer
      {...dialog}
      driverName={driverName}
      key={id}
      onEdit={canEdit ? () => onChange({ ...shown, kind: "form" }) : undefined}
      onVoid={canEdit ? () => onChange({ ...shown, kind: "void" }) : undefined}
    />
  );
};
