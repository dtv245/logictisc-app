import type { LarkLoginParams, PasswordLoginParams } from "@/types/auth.types";

/** Thu hẹp login params không tin cậy sang payload đăng nhập mật khẩu. */
export const isPasswordLoginParams = (
  value: unknown,
): value is PasswordLoginParams => {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const username = Reflect.get(value, "username");
  const password = Reflect.get(value, "password");
  return (
    typeof username === "string" &&
    username.trim().length > 0 &&
    typeof password === "string" &&
    password.length > 0
  );
};

export const isLarkLoginParams = (value: unknown): value is LarkLoginParams => {
  if (typeof value !== "object" || value === null || !("mode" in value)) {
    return false;
  }
  const mode = Reflect.get(value, "mode");
  return mode === "redirect" || mode === "callback";
};
