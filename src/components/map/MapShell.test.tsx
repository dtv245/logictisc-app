import { act, render, screen, waitFor } from "@testing-library/react";
import { ConfigProvider, theme } from "antd";
import mapboxgl from "mapbox-gl";
import { StrictMode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MapShell } from "@/components/map/MapShell";

const state = vi.hoisted(() => ({
  supported: true,
  validation: { valid: true, token: "pk.test-token" } as {
    valid: boolean;
    token: string | null;
    reason?: "missing" | "secret_token_forbidden" | "invalid_prefix";
  },
  maps: [] as Array<{
    options: Record<string, unknown>;
    handlers: Map<string, (...args: unknown[]) => void>;
    canvas: EventTarget;
    remove: ReturnType<typeof vi.fn>;
    resize: ReturnType<typeof vi.fn>;
    easeTo: ReturnType<typeof vi.fn>;
    addControl: ReturnType<typeof vi.fn>;
    isStyleLoaded: ReturnType<typeof vi.fn>;
  }>,
}));

// jsdom never decodes images, so the icon loader is replaced by a spy.
const icons = vi.hoisted(() => {
  const uninstall = vi.fn();
  return { uninstall, install: vi.fn<(map: unknown) => () => void>(() => uninstall) };
});
vi.mock("@/lib/mapbox/registerMapIcons", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/mapbox/registerMapIcons")>()),
  installMapIcons: icons.install,
}));

vi.mock("@/utils/tms-flow/mapbox", () => ({
  validateMapboxPublicToken: () => state.validation,
}));

vi.mock("mapbox-gl", () => {
  class MockMap {
    options: Record<string, unknown>;
    handlers = new Map<string, (...args: unknown[]) => void>();
    canvas = new EventTarget();
    remove = vi.fn();
    resize = vi.fn();
    easeTo = vi.fn();
    addControl = vi.fn();
    isStyleLoaded = vi.fn(() => true);
    dragRotate = { disable: vi.fn() };
    touchZoomRotate = { disableRotation: vi.fn() };

    constructor(options: Record<string, unknown>) {
      this.options = options;
      state.maps.push(this);
    }

    on(event: string, callback: (...args: unknown[]) => void) {
      this.handlers.set(event, callback);
      return this;
    }

    getCanvas = () => this.canvas as HTMLCanvasElement;

    off = vi.fn();
  }

  class MockAttributionControl {}

  return {
    default: {
      Map: MockMap,
      AttributionControl: MockAttributionControl,
      supported: () => state.supported,
    },
  };
});

describe("MapShell", () => {
  it("renders map layers only after load and removes the map on unmount", async () => {
    const view = render(
      <MapShell mapReuseGraceMs={0}>
        <span>Map layer</span>
      </MapShell>,
    );

    expect(screen.queryByText("Map layer")).not.toBeInTheDocument();
    expect(state.maps).toHaveLength(1);
    expect(state.maps[0].options).toMatchObject({
      accessToken: "pk.test-token",
      center: [106.660172, 10.762622],
      minZoom: 4,
    });
    // Nút phóng to và thu nhỏ do MapView vẽ; Mapbox chỉ còn dòng bản quyền.
    expect(state.maps[0].addControl).toHaveBeenCalledOnce();
    expect(state.maps[0].addControl).toHaveBeenCalledWith(expect.any(mapboxgl.AttributionControl), "bottom-left");

    state.maps[0].handlers.get("load")?.();
    expect(await screen.findByText("Map layer")).toBeInTheDocument();

    view.unmount();
    // The map is parked first, then released after the grace period.
    await act(async () => { await new Promise((resolve) => window.setTimeout(resolve, 0)); });
    expect(state.maps[0].remove).toHaveBeenCalledOnce();
  });

  it("reuses its map during StrictMode effect replay and removes it after real unmount", async () => {
    const view = render(
      <StrictMode>
        <MapShell mapReuseGraceMs={0}>
          <span>Loaded layer</span>
        </MapShell>
      </StrictMode>,
    );

    await waitFor(() => expect(state.maps).toHaveLength(1));
    expect(state.maps[0].remove).not.toHaveBeenCalled();

    view.unmount();
    await act(async () => { await new Promise((resolve) => window.setTimeout(resolve, 0)); });
    expect(state.maps[0].remove).toHaveBeenCalledOnce();
  });

  it("reuses the same map instance when another map screen mounts inside the grace period", async () => {
    const first = render(
      <MapShell mapReuseGraceMs={5_000}>
        <span>Shared layer</span>
      </MapShell>,
    );
    state.maps[0].handlers.get("load")?.();
    await screen.findByText("Shared layer");

    first.unmount();
    expect(state.maps[0].remove).not.toHaveBeenCalled();

    const second = render(
      <MapShell mapReuseGraceMs={0}>
        <span>Reused layer</span>
      </MapShell>,
    );

    // No second Mapbox instance / WebGL context was created.
    expect(state.maps).toHaveLength(1);
    expect(await screen.findByText("Reused layer")).toBeInTheDocument();

    // Release the shared record so later tests start from a clean map cache.
    second.unmount();
    await act(async () => { await new Promise((resolve) => window.setTimeout(resolve, 0)); });
    expect(state.maps[0].remove).toHaveBeenCalledOnce();
  });

  it("draws the layers of a reused map that was still busy when the next screen took it", async () => {
    const first = render(<MapShell mapReuseGraceMs={5_000}><span>First layer</span></MapShell>);
    state.maps[0].handlers.get("load")?.();
    await screen.findByText("First layer");
    first.unmount();

    state.maps[0].isStyleLoaded.mockReturnValue(false);
    const second = render(<MapShell mapReuseGraceMs={0}><span>Next layer</span></MapShell>);
    expect(screen.queryByText("Next layer")).not.toBeInTheDocument();

    // Mapbox không phát lại "load" cho bản đồ đã tải, chỉ báo "idle" khi xong việc.
    state.maps[0].isStyleLoaded.mockReturnValue(true);
    state.maps[0].handlers.get("idle")?.();
    expect(await screen.findByText("Next layer")).toBeInTheDocument();

    second.unmount();
    await act(async () => { await new Promise((resolve) => window.setTimeout(resolve, 0)); });
  });

  it("shows the translated fallback when the public token is missing", () => {
    state.validation = { valid: false, token: null, reason: "missing" };

    render(<MapShell />);

    expect(screen.getByRole("status")).toHaveTextContent("Chưa có khóa bản đồ Mapbox");
    expect(state.maps).toHaveLength(0);
  });

  it("shows the fallback when WebGL is unavailable, and keeps the overlay usable", () => {
    state.supported = false;

    render(<MapShell overlay={<p>Thẻ xe</p>} />);

    expect(screen.getByRole("status")).toHaveTextContent("Chưa hiển thị được bản đồ");
    expect(screen.getByText("Thẻ xe")).toBeInTheDocument();
    expect(state.maps).toHaveLength(0);
  });

  it("switches to a dark map with the dark theme and takes the layers off the old one", async () => {
    const page = (isDark: boolean) => (
      <ConfigProvider theme={{ algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm }}>
        <MapShell mapReuseGraceMs={0}><span>Map layer</span></MapShell>
      </ConfigProvider>
    );
    const view = render(page(false));
    const light = state.maps[0];
    act(() => light.handlers.get("load")?.());
    expect(screen.getByText("Map layer")).toBeInTheDocument();

    view.rerender(page(true));
    expect(screen.queryByText("Map layer")).not.toBeInTheDocument();
    expect(light.remove).toHaveBeenCalledOnce();
    expect(state.maps[1].options.style).toBe("mapbox://styles/mapbox/dark-v11");
    act(() => state.maps[1].handlers.get("load")?.());
    expect(screen.getByText("Map layer")).toBeInTheDocument();

    view.unmount();
    await act(async () => { await new Promise((resolve) => window.setTimeout(resolve, 0)); });
  });

  it("pauses map children on WebGL loss and restores them when the context returns", async () => {
    render(
      <MapShell>
        <span>Restored map layer</span>
      </MapShell>,
    );
    state.maps[0].handlers.get("load")?.();
    expect(await screen.findByText("Restored map layer")).toBeInTheDocument();

    const lostEvent = new Event("webglcontextlost", { cancelable: true });
    act(() => state.maps[0].canvas.dispatchEvent(lostEvent));

    expect(lostEvent.defaultPrevented).toBe(true);
    expect(screen.getByRole("status")).toHaveTextContent("Chưa hiển thị được bản đồ");
    expect(screen.queryByText("Restored map layer")).not.toBeInTheDocument();

    act(() => state.maps[0].canvas.dispatchEvent(new Event("webglcontextrestored")));
    expect(await screen.findByText("Restored map layer")).toBeInTheDocument();
  });

  it("installs the shared map icons on its map and detaches them on unmount", async () => {
    icons.install.mockClear();
    icons.uninstall.mockClear();
    const view = render(
      <MapShell mapReuseGraceMs={0}>
        <span>Map layer</span>
      </MapShell>,
    );

    expect(icons.install).toHaveBeenCalledOnce();
    // The map may be new or adopted from an earlier screen; either way it gets the icons.
    expect(icons.install.mock.calls[0][0]).toEqual(expect.objectContaining({ handlers: expect.any(Map) }));

    view.unmount();
    expect(icons.uninstall).toHaveBeenCalledOnce();
    // Let the parked map be released so later tests start without one.
    await act(async () => { await new Promise((resolve) => window.setTimeout(resolve, 0)); });
  });

  beforeEach(() => {
    state.maps.length = 0;
    state.supported = true;
    state.validation = { valid: true, token: "pk.test-token" };
  });
});
