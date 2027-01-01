/**
 * jsdom không có WebGL: giữ khung, dấu xe và số tuyến của bản đồ, bỏ phần Mapbox tự vẽ.
 * Dùng: `vi.mock("@/components/map/MapShell", () => import("@/tests/fixtures/mapMocks"))`, mỗi phần một dòng.
 */
import type { ReactNode } from "react";

export const MapShell = ({ children, overlay, testId }: { children?: ReactNode; overlay?: ReactNode; testId?: string }) => (
  <div data-testid={testId}>{children}{overlay}</div>
);

export const MapMarker = ({ children, label }: { children?: ReactNode; label: string }) => (
  <div aria-label={label} role="group">{children}</div>
);

export const MapView = () => null;

export const FleetRouteLayer = ({ lines }: { lines: unknown[] }) => <output data-testid="route-count">{lines.length}</output>;

export const MapTerminals = () => null;

export const ProposedRouteLayer = ({ isDrawing }: { isDrawing: boolean }) => (
  <output data-testid="proposed-route">{isDrawing ? "drawing" : "still"}</output>
);
