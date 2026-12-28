/** Ô tìm nhanh (Ctrl K): gõ để mở một màn hình, đơn hàng, chuyến xe hoặc xe. */
import {
  CarOutlined,
  FileTextOutlined,
  InboxOutlined,
  NodeIndexOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import { Alert, Badge, Button, Input, Modal, Spin, type InputRef } from "antd";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import { ALL_NAV_ITEMS } from "@/components/layout/navVisibility";
import { StatusTag } from "@/components/ui/StatusTag";
import type { NavBadgesMap } from "@/hooks/layout/useNavLiveBadges";
import { useRecordSearch, type FoundRecord } from "@/hooks/layout/useRecordSearch";
import { searchableText } from "@/utils/crud/searchableText";
import "./CommandPalette.scss";

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  allowedKeys: ReadonlySet<string>;
  liveBadges?: NavBadgesMap;
}

type Option = Omit<FoundRecord, "status"> & { icon: ReactNode; extra?: ReactNode };

const RECORD_ICONS = {
  loads: <InboxOutlined aria-hidden />,
  trips: <NodeIndexOutlined aria-hidden />,
  trucks: <CarOutlined aria-hidden />,
};

/** Nội dung nằm riêng để chỉ gọi API khi bảng đang mở, và luôn bắt đầu bằng ô trống. */
const PaletteContent = ({
  allowedKeys,
  liveBadges = {},
  onClose,
}: Omit<CommandPaletteProps, "open">) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const listId = useId();
  const [query, setQuery] = useState("");
  const [selectedKey, setSelectedKey] = useState<string>();
  const inputRef = useRef<InputRef>(null);
  const { groups, isSearching, retry } = useRecordSearch(query, allowedKeys);

  // `autoFocus` chạy khi Modal còn đang ẩn nên không ăn; chờ Modal hiện ra rồi mới đặt con trỏ.
  useEffect(() => {
    const timer = window.setTimeout(() => inputRef.current?.focus(), 50);
    return () => window.clearTimeout(timer);
  }, []);

  const needle = searchableText(query.trim());
  const screens: Option[] = ALL_NAV_ITEMS.filter(
    (item) =>
      allowedKeys.has(item.key) &&
      (searchableText(t(item.labelKey)).includes(needle) || item.route.includes(needle)),
  ).map((item) => ({
    key: item.key,
    title: t(item.labelKey),
    route: item.route,
    icon: item.icon ?? <FileTextOutlined aria-hidden />,
    extra: <Badge count={liveBadges[item.key]?.count ?? 0} size="small" />,
  }));
  // Màn hình đứng trước vì có ngay; kết quả từ API về sau không đẩy dòng đang chọn đi chỗ khác.
  const sections = [
    { key: "screens", label: t("navigation.commandPalette.screens"), options: screens },
    ...groups.map(({ records, resource }) => ({
      key: resource as string,
      label: t(`navigation.items.${resource}`),
      options: records.map(
        ({ status, ...record }): Option => ({
          ...record,
          icon: RECORD_ICONS[resource],
          extra: status ? <StatusTag label={status.label} tone={status.tone} /> : null,
        }),
      ),
    })),
  ].filter((section) => section.options.length > 0);
  const options = sections.flatMap((section) => section.options);
  const selectedIndex = Math.max(0, options.findIndex((option) => option.key === selectedKey));
  const selected: Option | undefined = options[selectedIndex];
  const optionId = (key: string) => `${listId}-${key}`;

  const openOption = (option: Option) => {
    onClose();
    navigate(option.route);
  };
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!selected) return;
    if (event.key === "Enter") {
      event.preventDefault();
      openOption(selected);
      return;
    }
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = options[(selectedIndex + step + options.length) % options.length];
    setSelectedKey(next.key);
    document.getElementById(optionId(next.key))?.scrollIntoView?.({ block: "nearest" });
  };

  return (
    <div className="command-palette">
      <Input
        allowClear
        aria-activedescendant={selected && optionId(selected.key)}
        aria-controls={listId}
        aria-expanded
        aria-label={t("navigation.commandPalette.title")}
        className="command-palette__input"
        onChange={(event) => {
          setQuery(event.target.value);
          setSelectedKey(undefined);
        }}
        onKeyDown={handleKeyDown}
        placeholder={t("navigation.commandPalette.placeholder")}
        prefix={<SearchOutlined aria-hidden />}
        ref={inputRef}
        role="combobox"
        suffix={isSearching ? <Spin size="small" /> : <span />}
        value={query}
        variant="borderless"
      />

      <div aria-busy={isSearching} className="command-palette__list" id={listId} role="listbox">
        {sections.map((section) => (
          <div aria-labelledby={`${listId}-label-${section.key}`} key={section.key} role="group">
            <div className="command-palette__group" id={`${listId}-label-${section.key}`}>
              {section.label}
            </div>
            {section.options.map((option) => (
              <div
                aria-selected={option.key === selected?.key}
                className="command-palette__item"
                id={optionId(option.key)}
                key={option.key}
                onClick={() => openOption(option)}
                onMouseMove={() => setSelectedKey(option.key)}
                role="option"
              >
                {option.icon}
                <span className="command-palette__title">{option.title}</span>
                <span className="command-palette__detail">{option.detail}</span>
                {option.extra}
              </div>
            ))}
          </div>
        ))}
      </div>

      {groups.some((group) => group.isError) ? (
        <Alert
          action={<Button onClick={retry} size="small">{t("actions.retry")}</Button>}
          banner
          message={t("navigation.commandPalette.error")}
          type="error"
        />
      ) : options.length === 0 && !isSearching ? (
        <p className="command-palette__empty" role="status">
          {t("navigation.commandPalette.empty")}
        </p>
      ) : null}
    </div>
  );
};

export const CommandPalette = ({ open, onClose, ...content }: CommandPaletteProps) => (
  <Modal
    className="command-palette-modal"
    closable={false}
    destroyOnHidden
    footer={null}
    onCancel={onClose}
    open={open}
    width={580}
  >
    <PaletteContent onClose={onClose} {...content} />
  </Modal>
);
