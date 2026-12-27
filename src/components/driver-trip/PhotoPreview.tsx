import { useEffect, useRef } from "react";

/** Hiện ảnh vừa chụp; đổi ảnh hoặc rời màn thì trả lại bộ nhớ. */
export const PhotoPreview = ({ alt, file }: { alt: string; file: File }) => {
  const imageRef = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (imageRef.current) imageRef.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return <img alt={alt} ref={imageRef} />;
};
