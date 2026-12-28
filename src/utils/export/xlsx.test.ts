import { afterEach, describe, expect, it, vi } from "vitest";

import { downloadXlsx } from "@/utils/export/xlsx";

const readText = (blob: Blob): Promise<string> =>
  new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.readAsText(blob);
  });

describe("downloadXlsx", () => {
  afterEach(() => vi.restoreAllMocks());

  it("ghi từng trang tính, thoát ký tự đặc biệt và để số ở dạng số", async () => {
    let saved: Blob | undefined;
    vi.stubGlobal("URL", Object.assign(URL, {
      createObjectURL: (blob: Blob) => { saved = blob; return "blob:tep"; },
      revokeObjectURL: vi.fn(),
    }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);

    downloadXlsx("cham-cong.xlsx", [{ name: "Công & lương", rows: [["Tài xế", "Giờ"], ["An <A>", 8.5]] }]);

    expect(click).toHaveBeenCalledTimes(1);
    const text = await readText(saved as Blob);
    expect(text).toContain('name="Công &amp; lương"');
    expect(text).toContain("An &lt;A&gt;");
    expect(text).toContain("<v>8.5</v>");
  });
});
