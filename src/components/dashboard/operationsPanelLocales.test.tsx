import { MemoryRouter } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DispatchTimeline } from "@/components/dashboard/DispatchTimeline";
import { OperationsBrief } from "@/components/dashboard/OperationsBrief";
import { setTestLocale } from "@/tests/testLocale";

describe("Operations panel locale switching", () => {
  it.each([
    { locale: "vi" as const, brief: "Bản tin điều phối", timeline: "Chưa có lịch điều phối tài xế.", priority: "Chưa có chuyến đang vận chuyển", foreign: ["Operations brief", "No driver schedules available.", "No shipments in transit", "運行概要", "ドライバーの予定はありません。", "輸送中の貨物はありません"] },
    { locale: "en" as const, brief: "Operations brief", timeline: "No driver schedules available.", priority: "No shipments in transit", foreign: ["Bản tin điều phối", "Chưa có lịch điều phối tài xế.", "Chưa có chuyến đang vận chuyển", "運行概要", "ドライバーの予定はありません。", "輸送中の貨物はありません"] },
    { locale: "ja" as const, brief: "運行概要", timeline: "ドライバーの予定はありません。", priority: "輸送中の貨物はありません", foreign: ["Bản tin điều phối", "Chưa có lịch điều phối tài xế.", "Chưa có chuyến đang vận chuyển", "Operations brief", "No driver schedules available.", "No shipments in transit"] },
  ])("renders all Operations panels in $locale without mixed UI copy", async ({ locale, brief, timeline, foreign }) => {
    const i18n = await setTestLocale(locale);
    render(<MemoryRouter><OperationsBrief /><DispatchTimeline /></MemoryRouter>);

    expect(screen.getByRole("region", { name: brief })).toBeInTheDocument();
    expect(screen.getByText(timeline)).toBeInTheDocument();
    for (const copy of foreign) expect(screen.queryByText(copy)).not.toBeInTheDocument();
    expect(i18n.language).toBe(locale);
  });
});
