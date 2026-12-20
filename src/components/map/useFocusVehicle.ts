/**
 * One focus behaviour for Điều phối, Duyệt AI and Theo dõi xe: move the camera to
 * the selected vehicle (or vehicle + A + B) without hiding it under an open panel.
 */
import { useEffect, useRef } from "react";

import { useMap, useMapInsets } from "@/components/map/MapContext";
import { planFocusCamera, type FocusTarget } from "@/utils/tms-flow/focusCamera";

export interface UseFocusVehicleOptions extends FocusTarget {
  /**
   * The camera moves only when this changes (or the panels resize), never on a
   * plain data refresh, so polling does not pull the map away from the user.
   */
  focusKey: string;
  enabled?: boolean;
}

export function useFocusVehicle({ focusKey, enabled = true, ...target }: UseFocusVehicleOptions): void {
  const map = useMap();
  const insets = useMapInsets();
  const targetRef = useRef<FocusTarget>(target);
  useEffect(() => {
    targetRef.current = target;
  });

  useEffect(() => {
    if (!enabled) return undefined;
    // Two frames: MapShell applies its own padding easeTo after the children's
    // effects, and that would otherwise cancel this animation.
    let frame = 0;
    frame = window.requestAnimationFrame(() => {
      frame = window.requestAnimationFrame(() => {
        const plan = planFocusCamera(targetRef.current, {
          top: insets.top,
          right: insets.right,
          bottom: insets.bottom,
          left: insets.left,
        });
        if (!plan) return;
        try {
          if (!map.getStyle()) return;
          // retainPadding: false keeps this padding out of the map's global padding,
          // which otherwise grew by the panel gap on every selection.
          if (plan.kind === "fly") {
            map.flyTo({
              center: plan.center,
              zoom: plan.zoom,
              padding: plan.padding,
              duration: plan.duration,
              essential: true,
              retainPadding: false,
            });
          } else {
            map.fitBounds(plan.bounds, {
              padding: plan.padding,
              maxZoom: plan.maxZoom,
              duration: plan.duration,
              essential: true,
              retainPadding: false,
            });
          }
        } catch {
          // A selection change can race with WebGL context loss.
        }
      });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [enabled, focusKey, insets.top, insets.right, insets.bottom, insets.left, map]);
}
