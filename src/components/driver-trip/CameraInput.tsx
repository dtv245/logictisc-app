import { forwardRef } from "react";

/** Ô chọn ảnh ẩn: bấm nút bên ngoài thì mở camera sau; máy không có camera thì mở kho ảnh. */
export const CameraInput = forwardRef<HTMLInputElement, { onTake: (photo: File) => void }>(({ onTake }, ref) => (
  <input
    accept="image/*"
    aria-hidden="true"
    capture="environment"
    onChange={(event) => {
      const photo = event.target.files?.[0];
      // Xóa giá trị để chụp lại đúng tệp cũ vẫn nhận được.
      event.target.value = "";
      if (photo) onTake(photo);
    }}
    ref={ref}
    // Kiểu của form trong antd bắt ô chọn tệp phải hiện, nên thuộc tính `hidden` không đủ.
    style={{ display: "none" }}
    tabIndex={-1}
    type="file"
  />
));
CameraInput.displayName = "CameraInput";
