import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TruckCreateModal } from "@/components/trucks/TruckCreateModal";
import { ApiHttpError } from "@/lib/httpError";
import { fillField, openButton, openPopup, renderWithRefine, submitPopup } from "@/tests/fixtures/renderWithRefine";

describe("TruckCreateModal", () => {
  it("tự bật phần ADR khi backend trả lỗi 400 ở trường ADR", async () => {
    const { create } = await renderWithRefine(<TruckCreateModal trigger={openButton} />);
    create.mockRejectedValueOnce(
      new ApiHttpError({
        statusCode: 400,
        code: "VALIDATION_FAILED",
        message: "Validation failed",
        requestId: "req-truck-400",
        fieldErrors: { adrEquipmentOrangePlateNumber: ["Biển cam ADR không đúng định dạng"] },
      }),
    );

    await openPopup();
    fillField(/Số hiệu xe/i, "TRK-500");
    fillField(/Tải trọng/i, "8000");
    submitPopup();

    expect(await screen.findByText("Biển cam ADR không đúng định dạng")).toBeInTheDocument();
  });
});
