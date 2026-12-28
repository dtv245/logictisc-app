import { Link } from "react-router-dom";

import { AppLogo } from "@/components/ui/AppLogo";
import { env } from "@/config/env";

/** Logo và tên app ở góc trái đầu trang; bấm để về trang đầu. */
export const AppTitle = () => (
  <Link className="app-brand" to="/">
    <AppLogo size={28} />
    <span className="app-brand__name">{env.appName}</span>
  </Link>
);
