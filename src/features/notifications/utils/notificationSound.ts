/**
 * Phát âm thanh thông báo bằng Web Audio API.
 *
 * Tách khỏi `components/NotificationHeaderIcon.tsx` để file component chỉ export
 * component — yêu cầu của `react-refresh/only-export-components`, vốn bắt buộc
 * để Fast Refresh hoạt động đúng.
 *
 * Không phụ thuộc file mp3 bên ngoài nên không cần thêm asset vào bundle.
 */

/**
 * Phát một chuỗi hai nốt ngắn (E5 rồi A5) báo hiệu có thông báo mới.
 *
 * Trình duyệt chỉ cho khởi tạo hoặc tiếp tục AudioContext sau tương tác. Giữ
 * một context cho trang và bỏ qua âm thanh đến trước cử chỉ đầu tiên.
 */
let audioContext: AudioContext | null = null;

const unlockAudio = (): void => {
  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextClass) return;
    if (!audioContext) {
      audioContext = new AudioContextClass();
    }
    if (audioContext.state === "suspended") {
      void audioContext.resume().catch(() => undefined);
    }
  } catch {
    // Audio is optional when the browser has no usable output device.
  }
};

if (typeof window !== "undefined") {
  window.addEventListener("pointerdown", unlockAudio, { passive: true });
  window.addEventListener("keydown", unlockAudio);
}

export const playNotificationSound = (): void => {
  try {
    const ctx = audioContext;
    if (!ctx || ctx.state !== "running") return;

    const now = ctx.currentTime;

    // Âm 1: E5 (659.25Hz)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(659.25, now);
    gain1.gain.setValueAtTime(0.15, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.2);

    // Âm 2: A5 (880.00Hz)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(880, now + 0.1);
    gain2.gain.setValueAtTime(0.2, now + 0.1);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.1);
    osc2.stop(now + 0.35);
  } catch {
    // A notification must never break the UI if audio output fails.
  }
};
