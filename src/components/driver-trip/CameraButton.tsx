import { CameraOutlined } from "@ant-design/icons";
import { Button, type ButtonProps } from "antd";
import { useRef } from "react";

interface CameraButtonProps extends Omit<ButtonProps, "icon" | "onClick"> {
  onTake: (photo: File) => void;
}

/** Nút mở camera sau của điện thoại; máy không có camera thì mở kho ảnh. */
export const CameraButton = ({ onTake, ...props }: CameraButtonProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        accept="image/*"
        aria-hidden="true"
        capture="environment"
        hidden
        onChange={(event) => {
          const photo = event.target.files?.[0];
          // Xóa giá trị để chụp lại đúng tệp cũ vẫn nhận được.
          event.target.value = "";
          if (photo) onTake(photo);
        }}
        ref={inputRef}
        tabIndex={-1}
        type="file"
      />
      <Button size="large" {...props} icon={<CameraOutlined />} onClick={() => inputRef.current?.click()} />
    </>
  );
};
