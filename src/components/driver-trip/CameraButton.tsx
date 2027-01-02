import { Button, type ButtonProps } from "antd";
import { Camera } from "lucide-react";
import { useRef } from "react";

import { CameraInput } from "@/components/driver-trip/CameraInput";

interface CameraButtonProps extends Omit<ButtonProps, "icon" | "onClick"> {
  onTake: (photo: File) => void;
}

export const CameraButton = ({ onTake, ...props }: CameraButtonProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <CameraInput onTake={onTake} ref={inputRef} />
      <Button size="large" {...props} icon={<Camera />} onClick={() => inputRef.current?.click()} />
    </>
  );
};
