import { expect, it } from "vitest";

import { searchableText } from "@/utils/crud/searchableText";

it("bỏ dấu và chữ hoa để tìm được khi gõ không dấu", () => {
  expect(searchableText("Đỗ Mạnh Hùng")).toBe("do manh hung");
});
