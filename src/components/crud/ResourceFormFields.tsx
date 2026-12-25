/**
 * Renders backend-confirmed resource form definitions with Ant Design controls.
 * Refine owns submit/query state; this component only owns field presentation.
 */

import { FormGrid } from "@/components/forms/FormGrid";
import type { FormGridColumns } from "@/components/forms/FormGrid";
import { isFullWidthControl } from "@/lib/crud/resourceForms";
import type { ResourceFormDefinition } from "@/types/crud/resourceForm.types";
import { FieldRenderer } from "@/components/crud/FieldRenderer";
import { ResourceFormSectionCard } from "@/components/crud/ResourceFormSectionCard";
import { useResourceFormSections } from "@/hooks/resources/useResourceFormSections";

export interface ResourceFormFieldsProps {
  /**
   * Số cột ở màn rộng. Mặc định `1` — modal chỉ rộng ~520px nên hai cột ở đó sẽ bóp
   * mỗi ô còn ~230px. Trang route truyền `2`.
   */
  columns?: FormGridColumns;
  definition: ResourceFormDefinition;
  /** Danh sách key các section đang mở (khi điều khiển từ ngoài) */
  expandedKeys?: string[];
  /** Hàm callback khi người dùng bấm đóng/mở section */
  onToggleSection?: (key: string) => void;
  /** Tập hợp các field đã thay đổi so với giá trị ban đầu */
  dirtyFields?: Set<string>;
  /** Đang ở chế độ chỉnh sửa (Edit) hay tạo mới (Create) */
  isEdit?: boolean;
}

export const ResourceFormFields = ({
  columns = 1,
  definition,
  dirtyFields,
  expandedKeys: controlledExpandedKeys,
  isEdit,
  onToggleSection: controlledOnToggle,
}: ResourceFormFieldsProps) => {
  const internalSections = useResourceFormSections(definition);
  const isControlled = controlledExpandedKeys !== undefined;
  const expandedKeys = isControlled ? controlledExpandedKeys : internalSections.expandedKeys;
  const toggleSection = isControlled
    ? (controlledOnToggle ?? (() => {}))
    : internalSections.toggleSection;

  if (!definition.sections || definition.sections.length === 0) {
    return (
      <FormGrid
        columns={columns}
        items={definition.fields.map((field) => ({
          fullWidth: isFullWidthControl(field),
          key: field.name,
          node: <FieldRenderer dirtyFields={dirtyFields} field={field} isEdit={isEdit} />,
        }))}
      />
    );
  }

  return (
    <div className="resource-form-sections-container">
      {definition.sections.map((section) => (
        <ResourceFormSectionCard
          columns={columns}
          dirtyFields={dirtyFields}
          isEdit={isEdit}
          isOpen={!section.collapsible || expandedKeys.includes(section.key)}
          key={section.key}
          onToggle={() => toggleSection(section.key)}
          section={section}
        />
      ))}
    </div>
  );
};
