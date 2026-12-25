import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { I18nextProvider } from "react-i18next";
import { App as AntdApp, Button } from "antd";

import { initializeAppI18n } from "../../src/locales";
import { ThemeProvider } from "../../src/components/layout/ThemeProvider";
import { ConfirmActionModal } from "../../src/components/ui/ConfirmActionModal";
import { DocumentDropboxDrawer } from "../../src/components/documents/DocumentDropboxDrawer";
import type { Document } from "../../src/types/documents/document.types";
import "../../src/styles/global.scss";

const i18n = await initializeAppI18n({ locale: "vi", fallbackLocale: "en" });
const sampleDocument: Document = {
  id: "keyboard-document",
  ownerType: "load",
  fileName: "keyboard-bill-of-lading.pdf",
  originalFileName: "keyboard-bill-of-lading.pdf",
  contentType: "application/pdf",
  fileSizeBytes: 256,
  blobPath: "fixture/keyboard-bill-of-lading.pdf",
  blobContainer: "fixture",
  type: "bill_of_lading",
  status: "active",
  uploadedById: "fixture-user",
  createdAt: "2026-10-20T10:00:00Z",
};

export function KeyboardFocusFixture() {
  const [documentsOpen, setDocumentsOpen] = useState(false);
  const documentTrigger = useRef<HTMLButtonElement>(null);

  return (
    <I18nextProvider i18n={i18n}>
      <ThemeProvider>
        <AntdApp>
          <MemoryRouter>
            <main style={{ maxWidth: 900, margin: "24px auto", padding: 24 }}>
              <h1>Keyboard focus fixture</h1>
              <ConfirmActionModal
                triggerLabel="Open optimization confirmation"
                triggerAriaLabel="Open optimization confirmation"
                title="Optimization run confirmation"
                description="Confirm the fixture optimization run."
                onConfirm={() => undefined}
                confirmLabel="Confirm optimization"
                cancelLabel="Cancel optimization"
              />

              <Button ref={documentTrigger} onClick={() => setDocumentsOpen(true)}>
                Open documents drawer
              </Button>
              <DocumentDropboxDrawer
                open={documentsOpen}
                document={sampleDocument}
                onClose={() => setDocumentsOpen(false)}
                onDownload={() => undefined}
                onDelete={async () => false}
              />
            </main>
          </MemoryRouter>
        </AntdApp>
      </ThemeProvider>
    </I18nextProvider>
  );
}

createRoot(document.getElementById("root")!).render(<KeyboardFocusFixture />);
