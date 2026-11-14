import { expect, test } from "@playwright/test";

type AudioProbeWindow = Window & { audioContextsCreated?: number };

test("notification audio waits for a user gesture", async ({ page }) => {
  await page.addInitScript(() => {
    const probe = window as AudioProbeWindow;
    probe.audioContextsCreated = 0;
    const NativeAudioContext = window.AudioContext;
    if (!NativeAudioContext) return;
    window.AudioContext = class extends NativeAudioContext {
      constructor(...args: ConstructorParameters<typeof AudioContext>) {
        super(...args);
        probe.audioContextsCreated = (probe.audioContextsCreated ?? 0) + 1;
      }
    };
  });

  const autoplayWarnings: string[] = [];
  page.on("console", (message) => {
    if (message.text().includes("AudioContext") && message.type() === "warning") {
      autoplayWarnings.push(message.text());
    }
  });

  await page.goto("/e2e/fixtures/dashboard-panels.html?view=brief");
  await page.evaluate(async () => {
    const path = "/src/features/notifications/utils/notificationSound.ts";
    const sound = await import(/* @vite-ignore */ path);
    sound.playNotificationSound();
  });
  expect(await page.evaluate(() => (window as AudioProbeWindow).audioContextsCreated)).toBe(0);

  await page.mouse.click(100, 100);
  await expect.poll(() => page.evaluate(() => (window as AudioProbeWindow).audioContextsCreated)).toBe(1);
  await page.evaluate(async () => {
    const path = "/src/features/notifications/utils/notificationSound.ts";
    const sound = await import(/* @vite-ignore */ path);
    sound.playNotificationSound();
  });
  expect(autoplayWarnings).toEqual([]);
});
