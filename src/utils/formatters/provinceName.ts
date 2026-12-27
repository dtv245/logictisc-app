/** Báo cáo của backend ghi tên tỉnh toàn chữ in hoa ("BÌNH DƯƠNG"), đổi lại thành cách viết thường ngày. */
const VOWEL = /[aeiouy]/;

/** Chữ viết tắt như "TP.HCM" không có nguyên âm nên giữ nguyên. */
const isAcronym = (word: string): boolean => !VOWEL.test(word.toLowerCase().normalize("NFD"));

const capitalize = (word: string): string =>
  isAcronym(word) ? word : word.charAt(0).toLocaleUpperCase("vi") + word.slice(1).toLocaleLowerCase("vi");

export const provinceName = (value?: string | null): string | null => {
  const text = value?.trim();
  if (!text || text === "UNKNOWN") return null;
  const isAllCaps = text === text.toLocaleUpperCase("vi");
  return isAllCaps && text.length > 3 ? text.split(" ").map(capitalize).join(" ") : text;
};
