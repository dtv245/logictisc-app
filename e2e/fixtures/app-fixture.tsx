import "@vitejs/plugin-react/preamble";
import { createRoot } from "react-dom/client";

import "@/styles/global.scss";
import "@/styles/app.scss";
import { FixtureApp } from "./FixtureApp";

createRoot(document.getElementById("root") as HTMLElement).render(<FixtureApp />);
