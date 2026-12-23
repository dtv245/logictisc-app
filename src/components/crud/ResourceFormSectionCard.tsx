import { DownOutlined } from "@ant-design/icons";
import {
  Col,
  Divider,
  Form,
  Row,
  Typography,
} from "antd";
import { useEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";

import type { FormGridColumns } from "@/components/forms/FormGrid";
import { isFullWidthControl } from "@/lib/crud/resourceForms";
import type {
  ResourceFormField,
  ResourceFormSection,
} from "@/types/crud/resourceForm.types";
import { FieldRenderer } from "@/components/crud/FieldRenderer";

interface ConditionalFieldColProps {
  columns: FormGridColumns;
  field: ResourceFormField;
  dirtyFields?: Set<string>;
  isEdit?: boolean;
}

const ConditionalFieldCol = ({
  columns,
  dirtyFields,
  field,
  isEdit,
}: ConditionalFieldColProps) => {
  const form = Form.useFormInstance();
  const dependsOn = field.dependsOn;
  const watchedValue = Form.useWatch(dependsOn?.field ?? "", form);

  const isVisible = useMemo(() => {
    if (!dependsOn) return true;
    if (dependsOn.condition) return dependsOn.condition(watchedValue, form?.getFieldsValue?.());
    if (dependsOn.value !== undefined) return watchedValue === dependsOn.value;
    return Boolean(watchedValue);
  }, [dependsOn, watchedValue, form]);

  const prevVisibleRef = useRef(isVisible);
  useEffect(() => {
    if (prevVisibleRef.current && !isVisible) {
      if (dependsOn?.resetOnHide !== false) {
        form?.setFieldValue(field.name, undefined);
      }
    }
    prevVisibleRef.current = isVisible;
  }, [isVisible, field.name, dependsOn, form]);

  if (!isVisible) {
    return null;
  }

  const isFull = isFullWidthControl(field) || field.span === 2 || columns === 1;

  return (
    <Col
      key={field.name}
      lg={isFull ? 24 : 12}
      md={isFull ? 24 : 12}
      sm={24}
      span={24}
      xs={24}
    >
      <FieldRenderer dirtyFields={dirtyFields} field={field} isEdit={isEdit} />
    </Col>
  );
};

interface ResourceFormSectionCardProps {
  columns: FormGridColumns;
  isOpen: boolean;
  onToggle?: () => void;
  section: ResourceFormSection;
  dirtyFields?: Set<string>;
  isEdit?: boolean;
}

/** Collapsible section of a resource form; fields with `dependsOn` show conditionally. */
export const ResourceFormSectionCard = ({
  columns,
  dirtyFields,
  isEdit,
  isOpen,
  onToggle,
  section,
}: ResourceFormSectionCardProps) => {
  const { t } = useTranslation();
  const title = t(section.titleKey);
  const description = section.descriptionKey ? t(section.descriptionKey) : undefined;
  const isCollapsible = section.collapsible === true;

  return (
    <div
      className="resource-form-section"
      id={`section-${section.key}`}
      style={{
        marginBottom: 32,
      }}
    >
      {isCollapsible ? (
        <div
          aria-controls={`section-${section.key}-content`}
          aria-expanded={isOpen}
          className="resource-form-section-header"
          onClick={onToggle}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onToggle?.();
            }
          }}
          role="button"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            cursor: "pointer",
            userSelect: "none",
            padding: "4px 0",
            outline: "none",
          }}
          tabIndex={0}
        >
          <div>
            <Typography.Title level={5} style={{ margin: 0, fontWeight: 600 }}>
              {title}
            </Typography.Title>
            {description && (
              <Typography.Text
                style={{ fontSize: 13, display: "block", marginTop: 2 }}
                type="secondary"
              >
                {description}
              </Typography.Text>
            )}
          </div>
          <DownOutlined
            aria-hidden="true"
            style={{
              fontSize: 14,
              color: "rgba(0, 0, 0, 0.45)",
              transform: isOpen ? "rotate(0deg)" : "rotate(-90deg)",
              transition: "transform 0.2s ease",
            }}
          />
        </div>
      ) : (
        <div style={{ marginBottom: 4, padding: "4px 0" }}>
          <Typography.Title level={5} style={{ margin: 0, fontWeight: 600 }}>
            {title}
          </Typography.Title>
          {description && (
            <Typography.Text
              style={{ fontSize: 13, display: "block", marginTop: 2 }}
              type="secondary"
            >
              {description}
            </Typography.Text>
          )}
        </div>
      )}
      <Divider style={{ margin: "8px 0 16px" }} />
      {(!isCollapsible || isOpen) && (
        <div id={`section-${section.key}-content`}>
          <Row gutter={[16, 0]}>
            {section.fields.map((field) => (
              <ConditionalFieldCol
                columns={columns}
                dirtyFields={dirtyFields}
                field={field}
                isEdit={isEdit}
                key={field.name}
              />
            ))}
          </Row>
        </div>
      )}
    </div>
  );
};
