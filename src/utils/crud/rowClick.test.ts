import type { MouseEvent } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { isPlainRowClick } from "@/utils/crud/rowClick";

const row = document.createElement("div");
row.innerHTML = "<span id='text'>DH-1</span><a id='link'><b id='inLink'>x</b></a><button id='button'>y</button>";
const click = (target: Element) =>
  isPlainRowClick({ currentTarget: row, target } as unknown as MouseEvent<HTMLElement>);

afterEach(() => vi.restoreAllMocks());

describe("isPlainRowClick", () => {
  it("nhận khi bấm vào chữ trong dòng", () => {
    expect(click(row.querySelector("#text")!)).toBe(true);
  });

  it("bỏ qua link, nút và phần tử nằm ngoài dòng (hộp xác nhận)", () => {
    expect(click(row.querySelector("#inLink")!)).toBe(false);
    expect(click(row.querySelector("#button")!)).toBe(false);
    expect(click(document.createElement("div"))).toBe(false);
  });

  it("bỏ qua khi đang bôi đen chữ để chép", () => {
    vi.spyOn(window, "getSelection").mockReturnValue({ toString: () => "DH-1" } as Selection);
    expect(click(row.querySelector("#text")!)).toBe(false);
  });
});
