#!/usr/bin/env node
/**
 * Sắp xếp lại component và file test của logictics-app theo docs/restructure/CLEAN_PLAN.md.
 *
 *   node scripts/move-files.mjs --phase 1 --dry   # chỉ in ra, không đổi gì
 *   node scripts/move-files.mjs --phase 1         # di chuyển file + sửa import
 *
 * Giai đoạn: 1 = file test, 2 = component chung, 3 = component riêng từng màn,
 * 4 = file không phải UI. Phải chạy đúng thứ tự 1 -> 4; giai đoạn đã chạy rồi thì chạy lại sẽ
 * bỏ qua. Script chỉ đổi vị trí file và đường dẫn import, không sửa logic.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import process from "node:process";

const root = process.cwd();
const ts = createRequire(path.join(root, "package.json"))("typescript");
const args = process.argv.slice(2);
const phase = Number(args[args.indexOf("--phase") + 1]);
const dry = args.includes("--dry");

/** [thư mục nguồn, thư mục đích, tên file]. Test, snapshot và style cùng tên đi theo file gốc. */
const T = "src/tests";
const C = "src/components";
const phases = {
  // ---------------------------------------------------------------- 1. TEST
  1: {
    files: {
      // một chủ thể -> nằm cạnh file được test
      [`${T}/components/AppResponsiveShell.test.tsx`]: `${C}/AppLayout.test.tsx`,
      [`${T}/components/ControlStates.test.tsx`]: `${C}/dashboard/primitives/Card.test.tsx`,
      [`${T}/components/loads/LoadItemsCard.test.tsx`]: `${C}/loads/show/LoadItemsCard.test.tsx`,
      [`${T}/components/resourceEditModalAdvanced.test.tsx`]: `${C}/ResourceEditModal.test.tsx`,
      [`${T}/components/resourceFormEnums.test.ts`]: `${C}/resources/resourceForms.test.ts`,
      [`${T}/components/resourceFormFieldsLayout.test.tsx`]: `${C}/resources/ResourceFormFields.test.tsx`,
      [`${T}/components/resourceFormReadOnly.test.tsx`]: `${C}/resources/ResourceFormFields.readOnly.test.tsx`,
      [`${T}/components/resourceFormTruckSections.test.tsx`]: `${C}/resources/ResourceFormFields.truckSections.test.tsx`,
      [`${T}/features/ai/LoadAiComponents.test.tsx`]: `${C}/ai/LoadAiPanel.test.tsx`,
      [`${T}/features/load-board/dispatchBoardContract.test.ts`]: "src/api/tms-flow/tmsFlow.board.test.ts",
      [`${T}/features/notifications/NotificationHeaderIcon.integration.test.tsx`]: `${C}/notifications/NotificationHeaderIcon.integration.test.tsx`,
      [`${T}/features/trips/TripDetailLayout.test.tsx`]: `${C}/trips/redesign/TripDetailHeader.test.tsx`,
      [`${T}/contracts/paymentActivation.test.tsx`]: `${C}/payments/PaymentCommandForm.test.tsx`,
      [`${T}/pages/errors/SystemErrorPages.test.tsx`]: "src/pages/errors/errorPages.test.tsx",
      [`${T}/pages/loads/LoadEdit.test.tsx`]: "src/pages/loads/edit.test.tsx",
      [`${T}/pages/loads/LoadForm.test.tsx`]: `${C}/loads/LoadForm.route.test.tsx`,
      [`${T}/pages/loads/LoadShow.test.tsx`]: "src/pages/loads/show.test.tsx",
      [`${T}/pages/terminals/TerminalCreateAndEdit.test.tsx`]: "src/pages/terminals/createEdit.test.tsx",
      [`${T}/pages/terminals/TerminalShow.test.tsx`]: "src/pages/terminals/show.test.tsx",
      [`${T}/pages/tms-flow/LiveTrackingInvalidTruck.test.tsx`]: "src/pages/tms-flow/LiveTrackingPage.test.tsx",
      [`${T}/pages/trips/TripList.test.tsx`]: "src/pages/trips/list.test.tsx",
      [`${T}/pages/trips/TripShow.test.tsx`]: "src/pages/trips/show.tabs.test.tsx",
      [`${T}/providers/api/retryAfterContract.test.ts`]: "src/utils/retryPolicy.retryAfter.test.ts",
      [`${T}/providers/apiErrorNotification.test.ts`]: "src/lib/apiErrorNotification.messages.test.ts",
      [`${T}/providers/newApiErrorCodes.test.ts`]: "src/lib/apiErrorNotification.newCodes.test.ts",
      [`${T}/router/FinanceAccess.test.tsx`]: "src/router/AppRouter.financeAccess.test.tsx",
      [`${T}/router/ResourceAccessBoundary.test.tsx`]: "src/router/AppRouter.accessBoundary.test.tsx",
      [`${T}/router/RuntimeContractRoutes.test.tsx`]: "src/router/AppRouter.runtimeRoutes.test.tsx",
      [`${T}/router/TerminalAccess.test.tsx`]: "src/router/AppRouter.terminalAccess.test.tsx",
      [`${T}/table/paginationContract.test.tsx`]: `${C}/table/BaseTable.pagination.test.tsx`,
      [`${T}/table/shellTableLayout.test.tsx`]: `${C}/table/BaseTable.shellLayout.test.tsx`,
      [`${T}/types/driverPayPolicy.contract.test.ts`]: "src/utils/drivers/driverPayPolicy.test.ts",
      [`${T}/types/settlement.contract.test.ts`]: `${C}/settlements/settlement.columns.contract.test.ts`,
      [`${T}/utils/tmsNavigation.test.ts`]: "src/utils/tms-flow/navigation.test.ts",
      // nhiều chủ thể -> src/tests/{contracts,integration,locales}
      [`${T}/components/Batch1CreateModals.test.tsx`]: `${T}/integration/createModals.masterData.test.tsx`,
      [`${T}/components/Batch2CreateModals.test.tsx`]: `${T}/integration/createModals.operations.test.tsx`,
      [`${T}/components/Batch3CreateModalsCleanup.test.tsx`]: `${T}/integration/createModals.screens.test.tsx`,
      [`${T}/components/CrudResponsiveInfrastructure.test.tsx`]: `${T}/integration/crudResponsive.test.tsx`,
      [`${T}/components/resourceFormBackendErrors.test.tsx`]: `${T}/integration/crudBackendErrors.test.tsx`,
      [`${T}/components/resourceModalDiscardConfirm.test.tsx`]: `${T}/integration/crudDiscardConfirm.test.tsx`,
      [`${T}/components/resourceModalLayouts.test.tsx`]: `${T}/integration/crudModalLayouts.test.tsx`,
      [`${T}/components/tableColumnsUpgrade.test.tsx`]: `${T}/integration/tableColumns.test.tsx`,
      [`${T}/components/tableCrudUx.test.tsx`]: `${T}/integration/tableCrud.test.tsx`,
      [`${T}/customer/CustomerPublicRoute.test.tsx`]: `${T}/integration/customerPublicRoute.test.tsx`,
      [`${T}/pages/responsive/ResponsivePages.test.tsx`]: `${T}/integration/responsivePages.test.tsx`,
      [`${T}/features/payslips/payslip.contract.test.ts`]: `${T}/contracts/payslip.contract.test.ts`,
      [`${T}/features/payroll/payrollLocales.test.ts`]: `${T}/locales/payrollLocales.test.ts`,
      [`${T}/features/rates/ratingLocales.test.ts`]: `${T}/locales/ratingLocales.test.ts`,
      [`${T}/types/load.contract.test.ts`]: `${T}/contracts/load.contract.test.ts`,
      [`${T}/types/loadTimeline.contract.test.ts`]: `${T}/contracts/loadTimeline.contract.test.ts`,
      [`${T}/types/trip.contract.test.ts`]: `${T}/contracts/trip.contract.test.ts`,
      [`${T}/types/tripExecution.contract.test.ts`]: `${T}/contracts/tripExecution.contract.test.ts`,
    },
  },
  // ------------------------------------------------------ 2. COMPONENT CHUNG
  2: {
    groups: [
      [C, `${C}/ui`, "AccessibleAnnouncement AsyncState AutoOpen ConfirmActionModal EmptyState ErrorStates PageHeader StatusTag"],
      [`${C}/table`, `${C}/ui`, "BaseTable"],
      [`${C}/tms-flow`, `${C}/ui`, "FlowPanel"],
      [C, `${C}/layout`, "AppLayout AppSider AppTitle navIcons AntdLocaleProvider"],
      [`${C}/CommandPalette`, `${C}/layout`, "CommandPalette"],
      [`${C}/navigation`, `${C}/layout`, "navConfig"],
      [`${C}/tms-flow`, `${C}/layout`, "TmsContextBar TmsContextNav"],
      [`${C}/notifications`, `${C}/layout`, "NotificationHeaderIcon NotificationMarkAllRead"],
      ["src/config", `${C}/layout`, "AppBootstrap BootstrapStateView"],
      [C, `${C}/crud`, "ActionButtons crudColumns FilterBar SearchField ResourceActionContext ResourceCreateModal ResourceCreatePage ResourceEditModal ResourceEditPage ResourceListPage ResourceListToolbar ResourceShowPage TableDataContext"],
      [`${C}/resources`, `${C}/crud`, "ResourceDetailView ResourceFormFields ResourceModalFrame resourceCapabilities"],
      [`${C}/resources/form`, `${C}/crud`, "FieldRenderer ResourceFormSectionCard"],
      [C, `${C}/forms`, "EntityPicker"],
      [`${C}/tms-flow`, `${C}/map`, "TmsFlowMap MapboxDispatchMapCanvas"],
    ],
  },
  // --------------------------------------------- 3. COMPONENT RIÊNG TỪNG MÀN
  3: {
    groups: [
      [`${C}/loads`, `${C}/loads/form`, "LoadForm LoadFormSections LoadCreateModal LoadCreatedModal LoadReviewSummary LoadRoutePricingPanel LoadSummaryPanel LoadQuoteBreakdown AddressCoordinateAutofill CustomerRouteSuggestion TerminalAddressAutofill loadCreatePayload loadFormConfig loadQuoteMessages"],
      ["src/styles", `${C}/loads/form`, "load-summary"],
      [`${C}/loads/show`, `${C}/loads`, "LoadItemsFields"],
      [`${C}/loads`, `${C}/loads/show`, "LoadDocumentsPanel LoadExceptionsPanel LoadTimelinePanel"],
      [`${C}/lark-base`, `${C}/loads/show`, "LoadLarkSyncPanel"],
      [`${C}/documents`, `${C}/loads/show`, "DocumentUploadModal"],
      [`${C}/loads`, `${C}/loads/finance`, "LoadFinancialPanel LoadFinancialSummary"],
      [`${C}/accessorials`, `${C}/loads/finance`, "AccessorialChargesTable"],
      [`${C}/shipment-costs`, `${C}/loads/finance`, "ShipmentCostTable"],
      [`${C}/rates`, `${C}/loads/finance`, "FscPolicyFields FscPreview RatingAcceptance"],
      [`${C}/invoices`, `${C}/loads/finance`, "PrimaryInvoiceForm InvoiceIssuedModal"],
      [`${C}/ai`, `${C}/loads/ai`, "AiDispatchApproveModal AiDispatchCandidateCard AiDispatchRejectModal AiFeatureBanner AiRunHistoryDrawer LoadAiDispatchSection LoadAiGapPanel LoadAiOverviewBadge LoadAiOverviewCell LoadAiPanel"],
      ["src/styles", `${C}/loads`, "shipping-confirmation"],
      [`${C}/loads/redesign`, `${C}/drivers/profile`, "ShipmentDetail"],
      ["src/pages/drivers", `${C}/drivers/profile`, "DriverDetailPage.module"],
      [`${C}/trips/redesign`, `${C}/trips/show`, "TripDetailHeader TripOverviewPanel TripShowPage.module"],
      [`${C}/trips`, `${C}/trips/show`, "TripDriverAssignments TripMileageSummary TripRouteMapPanel TripStopActions TripStopsTimeline"],
      [`${C}/ai-dispatch`, `${C}/settings`, "AiConfigModal"],
      ["src/styles/ai-dispatch", `${C}/settings`, "ai-dispatch"],
      ["src/pages/tms-flow", "src/pages/dashboard", "OperationsDashboardPage"],
      ["src/pages/tms-flow", "src/router", "TmsFlowRoot ShipmentRedirectPage"],
    ],
  },
  // --------------------------------------------------- 4. FILE KHÔNG PHẢI UI
  4: {
    files: { "src/pages/resourceRegistry.ts": "src/resources/apiResources.ts" },
    groups: [
      [`${C}/resources`, "src/lib/crud", "resourceForms resourceFilterControls resourceMutation"],
      [`${C}/resources`, "src/hooks/resources", "useResourceEditContract"],
      ["src/features/reports/hooks", "src/hooks/dashboard", "useExecutiveReportData"],
      ["src/features/reports/types", "src/types/dashboard", "executiveReport.types"],
      ["src/features/reports/utils", "src/utils/dashboard", "executiveReportXlsx"],
      ["src/utils", "src/utils/loads", "loadPricing loadSchedule loadUnits"],
      ["src/utils", "src/utils/dashboard", "monthlyTrend calculations"],
      ["src/utils", "src/lib/mapbox", "mapboxContext"],
      ["src/api/ai", "src/types/ai", "ai.types"],
    ],
  },
};

if (!phases[phase]) {
  console.error("Thiếu --phase 1|2|3|4");
  process.exit(1);
}

function walk(dir, out = []) {
  if (!existsSync(path.join(root, dir))) return out;
  for (const entry of readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const child = `${dir}/${entry.name}`;
    if (entry.isDirectory()) walk(child, out);
    else out.push(child);
  }
  return out;
}

const files = [...walk("src"), ...walk("e2e")];
const fileSet = new Set(files);
const moves = new Map();
for (const [from, to] of Object.entries(phases[phase].files ?? {})) if (fileSet.has(from)) moves.set(from, to);
for (const [from, to, names] of phases[phase].groups ?? []) {
  for (const name of names.split(" ")) {
    // Khớp Name.tsx, Name.test.tsx, Name.x.test.tsx, Name.scss, Name.module.css…
    const found = files.filter((f) => path.posix.dirname(f) === from && path.posix.basename(f).startsWith(`${name}.`));
    if (!found.length) console.warn(`  (bỏ qua, không thấy) ${from}/${name}`);
    for (const f of found) moves.set(f, `${to}/${path.posix.basename(f)}`);
  }
}
const targets = [...moves.values()];
const clash = targets.filter((t, i) => targets.indexOf(t) !== i || (fileSet.has(t) && !moves.has(t)));
if (clash.length) {
  console.error("Dừng: file đích đã tồn tại\n" + clash.join("\n"));
  process.exit(1);
}

const EXT = ["", ".ts", ".tsx", ".d.ts", ".scss", ".css", "/index.ts", "/index.tsx"];
function resolveSpec(from, spec) {
  let base;
  if (spec.startsWith("@/")) base = `src/${spec.slice(2)}`;
  else if (spec.startsWith("/src/")) base = spec.slice(1);
  else if (spec.startsWith(".")) base = path.posix.normalize(path.posix.join(path.posix.dirname(from), spec));
  else return null;
  for (const ext of EXT) if (fileSet.has(base + ext)) return { file: base + ext, ext };
  if (/\.s?css$/.test(from)) {
    const partial = path.posix.join(path.posix.dirname(base), `_${path.posix.basename(base)}`);
    for (const ext of [".scss", ""]) if (fileSet.has(partial + ext)) return { file: partial + ext, ext, partial: true };
  }
  return null;
}
function newSpec(from, spec) {
  const hit = resolveSpec(from, spec);
  if (!hit) return spec;
  const newFrom = moves.get(from) ?? from;
  const target = moves.get(hit.file) ?? hit.file;
  if (target === hit.file && (newFrom === from || !spec.startsWith("."))) return spec;
  let out = hit.ext ? target.slice(0, -hit.ext.length) : target;
  if (hit.partial) out = path.posix.join(path.posix.dirname(out), path.posix.basename(out).slice(1));
  if (spec.startsWith("/src/")) return `/${out}`;
  const isStyle = /\.s?css$/.test(target);
  const sameDir = path.posix.dirname(newFrom) === path.posix.dirname(target);
  if (isStyle && sameDir && spec.startsWith(".")) return `./${path.posix.basename(out)}`;
  if (newFrom.startsWith("src/")) return `@/${out.slice(4)}`;
  const relative = path.posix.relative(path.posix.dirname(newFrom), out);
  return relative.startsWith(".") ? relative : `./${relative}`;
}

function rewriteTs(file, text) {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const edits = [];
  const visit = (node) => {
    let literal;
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) literal = node.moduleSpecifier;
    else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) literal = node.argument.literal;
    else if (ts.isCallExpression(node) && node.arguments[0] && ts.isStringLiteralLike(node.arguments[0])) {
      const callee = node.expression.getText(source);
      if (callee === "import" || /^vi\.(mock|doMock|unmock|importActual|importMock)$/.test(callee)) literal = node.arguments[0];
    }
    if (literal) {
      const next = newSpec(file, literal.text);
      if (next !== literal.text) edits.push([literal.getStart(source) + 1, literal.getEnd() - 1, next]);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return edits.sort((a, b) => b[0] - a[0]).reduce((acc, [start, end, next]) => acc.slice(0, start) + next + acc.slice(end), text);
}
const rewriteScss = (file, text) =>
  text.replace(/(@(?:use|forward|import)\s+)(["'])([^"']+)\2/g, (all, head, quote, spec) => `${head}${quote}${newSpec(file, spec.startsWith("@/") || spec.startsWith(".") ? spec : `./${spec}`) === `./${spec}` ? spec : newSpec(file, spec)}${quote}`);

const changed = [];
for (const file of files) {
  if (!/\.(tsx?|s?css)$/.test(file)) continue;
  const before = readFileSync(path.join(root, file), "utf8");
  const after = /\.tsx?$/.test(file) ? rewriteTs(file, before) : rewriteScss(file, before);
  if (after !== before) changed.push([file, after]);
}

console.log(`Giai đoạn ${phase}: di chuyển ${moves.size} file, sửa import ở ${changed.length} file${dry ? " (chạy thử)" : ""}`);
for (const [from, to] of moves) console.log(`  ${from}\n    -> ${to}`);

if (!dry) {
  for (const [file, text] of changed) writeFileSync(path.join(root, file), text);
  for (const [from, to] of moves) {
    mkdirSync(path.join(root, path.posix.dirname(to)), { recursive: true });
    renameSync(path.join(root, from), path.join(root, to));
  }
  // Xoá thư mục rỗng còn lại sau khi chuyển.
  const prune = (dir) => {
    if (dir === "src" || !existsSync(path.join(root, dir)) || readdirSync(path.join(root, dir)).length) return;
    rmdirSync(path.join(root, dir));
    prune(path.posix.dirname(dir));
  };
  for (const from of moves.keys()) prune(path.posix.dirname(from));
}

// Đường dẫn viết cứng (script audit, chuỗi trong test) không tự sửa được: liệt kê để sửa tay.
const hard = [];
const stale = [...moves.keys()].flatMap((f) => [f, path.posix.dirname(f)]);
const listed = [...walk("scripts"), ...(dry ? files : [...walk("src"), ...walk("e2e")])].filter((f) => /\.(tsx?|mjs|js|py|json|html)$/.test(f) && f !== "scripts/move-files.mjs");
for (const file of listed) {
  readFileSync(path.join(root, file), "utf8").split("\n").forEach((line, index) => {
    for (const match of line.matchAll(/["'`]\/?(src\/[\w./-]+)["'`]/g)) {
      if (stale.includes(match[1]) && (dry || !existsSync(path.join(root, match[1])))) hard.push(`  ${file}:${index + 1}  ${match[1]}`);
    }
  });
}
if (hard.length) console.log(`\nĐường dẫn viết cứng cần sửa tay (${hard.length}):\n${hard.join("\n")}`);
