/* eslint-disable react-refresh/only-export-components -- exports helpers beside the component; Fast Refresh does a full reload for this file */
/**
 * CommandPalette — Modal tìm kiếm và điều hướng nhanh toàn hệ thống (Ctrl + K).
 *
 * Tính năng:
 * - Hỗ trợ gõ tiếng Việt có dấu, không dấu và tiếng Anh.
 * - Phân nhóm kết quả theo 4 khối nghiệp vụ (Vận hành, Đội xe, Tài chính, Hệ thống).
 * - Hiển thị Live Badge trực tiếp trên kết quả tìm kiếm (ví dụ đơn chờ duyệt, tài xế hết hạn).
 * - Điều hướng bằng phím mũi tên (↑ ↓), Enter để chọn, Escape để đóng.
 */

import { Modal, Input, type InputRef } from "antd";
import type { FC, KeyboardEvent } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import {
  NAV_ZONES,
  type NavZone,
  type NavZoneGroup,
  type NavZoneItem,
} from "@/components/navigation/navConfig";
import { SearchNavIcon } from "@/components/navIcons";
import type { NavBadgesMap } from "@/hooks/useNavLiveBadges";
import { routes } from "@/constants/routes";
import { SettingsNavIcon } from "@/components/navIcons";
import "./CommandPalette.scss";

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  allowedKeys?: ReadonlySet<string>;
  liveBadges?: NavBadgesMap;
}

export type CommandPaletteCategory = "tms" | "fleet" | "finance" | "system";

export interface CommandPaletteItem extends NavZoneItem {
  category: CommandPaletteCategory;
}

export const removeAccents = (str: string): string =>
  str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();

const isZoneGroup = (entry: NavZone): entry is NavZoneGroup =>
  "items" in entry;

const assignCategory = (key: string): CommandPaletteCategory => {
  if (
    key.startsWith("app:tms") ||
    key === "res:loads" ||
    key === "res:trips"
  ) {
    return "tms";
  }
  if (
    key === "res:trucks" ||
    key === "res:drivers" ||
    key === "res:terminals" ||
    key === "res:customers" ||
    key === "app:driver-expiring" ||
    key === "app:my-driver-profile"
  ) {
    return "fleet";
  }
  if (
    key.startsWith("zone:finance") ||
    key.startsWith("zone:payroll") ||
    key === "res:invoices" ||
    key === "res:payments" ||
    key === "app:settlements" ||
    key === "app:pay-policies" ||
    key === "app:payroll" ||
    key === "app:payroll-reconciliation" ||
    key === "app:my-payslips" ||
    key === "app:executive" ||
    key === "app:profitability" ||
    key === "app:fleet-report"
  ) {
    return "finance";
  }
  return "system";
};

export const CommandPalette: FC<CommandPaletteProps> = ({
  open,
  onClose,
  allowedKeys,
  liveBadges = {},
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [prevQuery, setPrevQuery] = useState(query);
  const [prevOpen, setPrevOpen] = useState(open);
  const inputRef = useRef<InputRef | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  // Điều chỉnh state khi query hoặc trạng thái open thay đổi (theo chuẩn React)
  if (query !== prevQuery) {
    setPrevQuery(query);
    setSelectedIndex(0);
  }
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setQuery("");
      setSelectedIndex(0);
    }
  }

  // Tập hợp tất cả các leaf screens có route
  const allScreens: readonly CommandPaletteItem[] = useMemo(() => {
    const list: CommandPaletteItem[] = [];

    for (const entry of NAV_ZONES) {
      if (isZoneGroup(entry)) {
        for (const item of entry.items) {
          list.push({
            ...item,
            category: assignCategory(item.key),
          });
        }
      } else {
        list.push({
          ...entry,
          category: assignCategory(entry.key),
        });
      }
    }

    // Thêm mục Cài đặt hệ thống
    list.push({
      key: "app:settings",
      labelKey: "settings.title",
      route: routes.settings,
      icon: <SettingsNavIcon size={18} />,
      category: "system",
    });

    return list;
  }, []);

  // Lọc theo quyền truy cập
  const permittedScreens = useMemo(() => {
    if (!allowedKeys || allowedKeys.size === 0) return allScreens;
    return allScreens.filter(
      (item) => item.key === "app:settings" || allowedKeys.has(item.key),
    );
  }, [allScreens, allowedKeys]);

  // Lọc theo từ khóa tìm kiếm (tiếng Việt có dấu, không dấu, path)
  const filteredScreens = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return permittedScreens;

    const normalizedQuery = removeAccents(trimmed);

    return permittedScreens.filter((item) => {
      const label = t(item.labelKey);
      const normalizedLabel = removeAccents(label);
      const normalizedRoute = item.route.toLowerCase();
      const normalizedKey = item.key.toLowerCase();

      return (
        normalizedLabel.includes(normalizedQuery) ||
        normalizedRoute.includes(normalizedQuery) ||
        normalizedKey.includes(normalizedQuery)
      );
    });
  }, [permittedScreens, query, t]);

  // Tự động focus ô input khi mở modal
  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [open]);

  // Cuộn item đang chọn vào tầm nhìn
  useEffect(() => {
    const listEl = listRef.current;
    if (!listEl) return;
    const activeItem = listEl.querySelector<HTMLElement>(
      `[data-index="${selectedIndex}"]`,
    );
    if (activeItem && typeof activeItem.scrollIntoView === "function") {
      activeItem.scrollIntoView({ block: "nearest" });
    }
  }, [selectedIndex]);

  const handleSelect = (item: CommandPaletteItem) => {
    onClose();
    navigate(item.route);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (filteredScreens.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % filteredScreens.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex(
        (prev) => (prev - 1 + filteredScreens.length) % filteredScreens.length,
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = filteredScreens[selectedIndex];
      if (target) {
        handleSelect(target);
      }
    }
  };

  const categoryLabels: Record<CommandPaletteCategory, string> = {
    tms: t("navigation.commandPalette.categories.tms", "Vận hành TMS"),
    fleet: t("navigation.commandPalette.categories.fleet", "Đội xe & Tài xế"),
    finance: t("navigation.commandPalette.categories.finance", "Tài chính & Lương"),
    system: t("navigation.commandPalette.categories.system", "Hệ thống & Tiện ích"),
  };

  return (
    <Modal
      className="command-palette-modal"
      open={open}
      onCancel={onClose}
      footer={null}
      closable={false}
      width={580}
      centered={false}
      destroyOnHidden
      maskClosable
    >
      <div className="command-palette">
        {/* Header tìm kiếm */}
        <div className="command-palette__search">
          <Input
            ref={inputRef}
            className="command-palette__input"
            prefix={<SearchNavIcon size={18} />}
            placeholder={t(
              "navigation.commandPalette.placeholder",
              "Tìm kiếm màn hình, chức năng... (↑↓ để chọn, Enter để mở)",
            )}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            allowClear
            variant="borderless"
          />
          <span className="command-palette__badge-key">ESC</span>
        </div>

        {/* Danh sách kết quả */}
        <div ref={listRef} className="command-palette__list" role="listbox">
          {filteredScreens.length === 0 ? (
            <div className="command-palette__empty">
              {t(
                "navigation.commandPalette.empty",
                "Không tìm thấy chức năng phù hợp",
              )}
            </div>
          ) : (
            filteredScreens.map((item, index) => {
              const isSelected = index === selectedIndex;
              const title = t(item.labelKey);
              const badge = liveBadges[item.key];

              return (
                <div
                  key={item.key}
                  data-index={index}
                  role="option"
                  aria-selected={isSelected}
                  className={`command-palette__item ${
                    isSelected ? "command-palette__item--selected" : ""
                  }`}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setSelectedIndex(index)}
                >
                  <span className="command-palette__item-icon">{item.icon}</span>
                  <div className="command-palette__item-content">
                    <span className="command-palette__item-title">{title}</span>
                    <span className="command-palette__item-category">
                      {categoryLabels[item.category]} • {item.route}
                    </span>
                  </div>

                  {badge && badge.count !== undefined && badge.count > 0 && (
                    <span
                      className={`command-palette__live-badge command-palette__live-badge--${
                        badge.status || "warning"
                      }`}
                    >
                      {badge.count}
                    </span>
                  )}

                  {isSelected && (
                    <span className="command-palette__enter-hint">
                      {t("navigation.commandPalette.navigate", "Mở")} ↵
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer phím tắt */}
        <div className="command-palette__footer">
          <div className="command-palette__hints">
            <span className="command-palette__hint">
              <kbd className="command-palette__kbd">↑↓</kbd>{" "}
              {t("navigation.commandPalette.hintNavigate", "Di chuyển")}
            </span>
            <span className="command-palette__hint">
              <kbd className="command-palette__kbd">↵</kbd>{" "}
              {t("navigation.commandPalette.hintSelect", "Chọn")}
            </span>
            <span className="command-palette__hint">
              <kbd className="command-palette__kbd">ESC</kbd>{" "}
              {t("navigation.commandPalette.hintClose", "Đóng")}
            </span>
          </div>
          <span className="command-palette__count">
            {filteredScreens.length}{" "}
            {t("navigation.commandPalette.results", "kết quả")}
          </span>
        </div>
      </div>
    </Modal>
  );
};
