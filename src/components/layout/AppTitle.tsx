import { Link } from "react-router-dom";

import { AppLogo } from "@/components/ui/AppLogo";
import { env } from "@/config/env";

/** Logo ở đỉnh menu trái; bấm để về trang đầu. Menu thu gọn thì chỉ còn logo. */
export const AppTitle = ({ showName }: { showName: boolean }) => (
  <Link aria-label={env.appName} className="app-brand" to="/">
    <AppLogo size={40} />
    {showName ? <span className="app-brand__name">{env.appName}</span> : null}
  </Link>
);
