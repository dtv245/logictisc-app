/**
 * Giải phóng WebGL context của một Mapbox map trước khi `map.remove()`.
 *
 * Firefox không luôn thu hồi context ngay sau `remove()`; mở/đóng nhiều màn có
 * map (dashboard → dispatch → live tracking) có thể chạm giới hạn ~16 context
 * và làm các map mới nhận "WebGL context was lost" liên tục. Ép lose context
 * là best-effort: nếu canvas/context đã biến mất thì bỏ qua và vẫn để
 * `map.remove()` dọn phần còn lại.
 */

import type { Map as MapboxMap } from "mapbox-gl";

type WebGLContext = WebGLRenderingContext | WebGL2RenderingContext;

export const releaseMapboxContext = (
  map: MapboxMap | null | undefined,
): void => {
  if (!map) return;
  try {
    const canvas = map.getCanvas();
    const context = (canvas.getContext("webgl2") ??
      canvas.getContext("webgl")) as WebGLContext | null;
    context?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    // Canvas may already be detached or the context already lost.
  }
};
