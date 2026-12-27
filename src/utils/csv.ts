/** Ghi bảng ra tệp CSV mà Excel mở được, kể cả tiếng Việt và tiếng Nhật. */
export type CsvCell = number | string | null | undefined;

/** Ô bắt đầu bằng các ký tự này sẽ bị Excel hiểu là công thức. */
const FORMULA_START = /^[=+\-@\t\r]/;

export const formatCsvCell = (value: CsvCell): string => {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return String(value);
  const text = FORMULA_START.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export const buildCsvContent = (headers: readonly string[], rows: readonly (readonly CsvCell[])[]): string =>
  [headers, ...rows].map((row) => row.map(formatCsvCell).join(",")).join("\r\n");

export const downloadCsvFile = (filename: string, content: string): void => {
  const url = URL.createObjectURL(new Blob([`\uFEFF${content}`], { type: "text/csv;charset=utf-8;" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};
