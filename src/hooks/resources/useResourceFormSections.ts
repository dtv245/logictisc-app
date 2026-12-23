import { useCallback, useMemo, useState } from "react";

import { findSectionKeyForField } from "@/lib/crud/resourceForms";
import type { ResourceFormDefinition } from "@/types/crud/resourceForm.types";

/** Which sections of a resource form are expanded, and helpers to open them. */
export function useResourceFormSections(
  definition: ResourceFormDefinition,
) {
  const initialKeys = useMemo(() => {
    if (!definition.sections) return [];
    return definition.sections
      .filter((s) => !s.defaultCollapsed)
      .map((s) => s.key);
  }, [definition.sections]);

  const [expandedKeys, setExpandedKeys] = useState<string[]>(initialKeys);

  const openSection = useCallback((sectionKey: string) => {
    setExpandedKeys((prev) => (prev.includes(sectionKey) ? prev : [...prev, sectionKey]));
  }, []);

  const closeSection = useCallback((sectionKey: string) => {
    setExpandedKeys((prev) => prev.filter((k) => k !== sectionKey));
  }, []);

  const toggleSection = useCallback((sectionKey: string) => {
    setExpandedKeys((prev) =>
      prev.includes(sectionKey)
        ? prev.filter((k) => k !== sectionKey)
        : [...prev, sectionKey],
    );
  }, []);

  const openSectionForField = useCallback(
    (fieldName: string | readonly (string | number)[]) => {
      const sectionKey = findSectionKeyForField(definition, fieldName);
      if (sectionKey) {
        openSection(sectionKey);
      }
      return sectionKey;
    },
    [definition, openSection],
  );

  return {
    expandedKeys,
    setExpandedKeys,
    openSection,
    closeSection,
    toggleSection,
    openSectionForField,
  };
}
