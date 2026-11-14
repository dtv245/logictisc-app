import { describe, expect, it, vi } from "vitest";

import { NotificationHeaderIcon } from "@/features/notifications/components/NotificationHeaderIcon";
import { playNotificationSound } from "@/features/notifications/utils/notificationSound";

describe("NotificationHeaderIcon & Audio Sound", () => {
  it("exports NotificationHeaderIcon component and playNotificationSound helper", () => {
    expect(NotificationHeaderIcon).toBeDefined();
    expect(typeof NotificationHeaderIcon).toBe("function");
    expect(typeof playNotificationSound).toBe("function");
  });

  it("safely handles playNotificationSound when AudioContext is missing or restricted", () => {
    expect(() => playNotificationSound()).not.toThrow();
  });

  it("waits for a user gesture before creating AudioContext and playing later sounds", () => {
    const createContext = vi.fn();
    const resumeMock = vi.fn(async () => undefined);
    const startMock = vi.fn();
    const stopMock = vi.fn();
    const connectMock = vi.fn();
    const setValueAtTimeMock = vi.fn();
    const exponentialRampToValueAtTimeMock = vi.fn();

    class FakeAudioContext {
      state = "suspended";
      currentTime = 0;
      destination = {};
      constructor() { createContext(); }
      resume() { this.state = "running"; return resumeMock(); }
      createOscillator() {
        return {
          type: "sine",
          frequency: { setValueAtTime: setValueAtTimeMock },
          connect: connectMock,
          start: startMock,
          stop: stopMock,
        };
      }
      createGain() {
        return {
          gain: {
            setValueAtTime: setValueAtTimeMock,
            exponentialRampToValueAtTime: exponentialRampToValueAtTimeMock,
          },
          connect: connectMock,
        };
      }
    }

    vi.stubGlobal("AudioContext", FakeAudioContext);

    playNotificationSound();

    expect(createContext).not.toHaveBeenCalled();
    expect(startMock).not.toHaveBeenCalled();

    window.dispatchEvent(new Event("pointerdown"));
    expect(createContext).toHaveBeenCalledOnce();
    expect(resumeMock).toHaveBeenCalledOnce();

    playNotificationSound();

    expect(startMock).toHaveBeenCalledTimes(2);
    expect(stopMock).toHaveBeenCalledTimes(2);

    vi.unstubAllGlobals();
  });
});
