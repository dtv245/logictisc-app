/** Các ảnh đã chụp và ô chụp thêm; dùng làm ô nhập trong form. */
import { Camera, CircleCheck, X } from "lucide-react";
import { useRef } from "react";

import { CameraInput } from "@/components/driver-trip/CameraInput";
import { useDriverTripText } from "@/hooks/driver-trip/useDriverTripText";

interface PhotoTilesProps {
  /** `Form.Item` tự truyền. */
  id?: string;
  label: string;
  onChange?: (photos: File[]) => void;
  value?: readonly File[];
}

export const PhotoTiles = ({ id, label, onChange, value = [] }: PhotoTilesProps) => {
  const { text } = useDriverTripText();
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div aria-label={label} className="driver-photos" id={id} role="group">
      {value.map((photo, index) => (
        <button
          aria-label={text("photos.remove", { number: index + 1 })}
          className="driver-photos__tile driver-photos__tile--taken"
          key={`${photo.name}-${photo.lastModified}-${index}`}
          onClick={() => onChange?.(value.filter((item) => item !== photo))}
          type="button"
        >
          <CircleCheck aria-hidden />
          {text("photos.number", { number: index + 1 })}
          <X aria-hidden className="driver-photos__remove" />
        </button>
      ))}
      <button className="driver-photos__tile" onClick={() => inputRef.current?.click()} type="button">
        <Camera aria-hidden />
        {text(value.length > 0 ? "photos.more" : "photos.take")}
      </button>
      <CameraInput onTake={(photo) => onChange?.([...value, photo])} ref={inputRef} />
    </div>
  );
};
