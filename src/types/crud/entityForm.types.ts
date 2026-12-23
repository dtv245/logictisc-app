import type { ButtonProps, FormInstance } from "antd";

type FormValues = Record<string, unknown>;

/** Props chung của các `*Form.tsx` dùng ở cả popup tạo mới, trang tạo và trang sửa. */
export interface EntityFormProps {
  form: FormInstance;
  /** Để nút của popup nằm ngoài form vẫn gửi được form. */
  formId?: string;
  /** Bản ghi backend trả về khi sửa. */
  initialValues?: FormValues;
  onFinish?: (values: FormValues) => void;
  /** Nối tới Refine để hỏi lại khi đóng form còn thay đổi chưa lưu. */
  onValuesChange?: (changedValues: FormValues, allValues: FormValues) => void;
  saveButtonProps?: ButtonProps;
  disabled?: boolean;
  isEdit?: boolean;
  /** Popup có nút riêng nên form không vẽ thanh Hủy/Lưu dính đáy. */
  isModal?: boolean;
  onCancel?: () => void;
}
