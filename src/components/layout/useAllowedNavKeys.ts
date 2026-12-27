import { useCanWithoutCache } from "@refinedev/core";
import { useContext, useEffect, useState } from "react";

import { ALL_NAV_ITEMS } from "@/components/layout/navVisibility";
import type { NavItem } from "@/config/navigation";
import { RuntimeConfigContext } from "@/config/runtimeConfigContext";
import type { CurrentUser } from "@/types/auth.types";

type CanCheck = ReturnType<typeof useCanWithoutCache>["can"];

const isNavItemAllowed = async (
  item: NavItem,
  can: CanCheck,
): Promise<boolean> => {
  if (item.permission) {
    return !can || Boolean((await can(item.permission))?.can);
  }
  if (item.resource) {
    return !can || Boolean((await can({ action: "list", resource: item.resource }))?.can);
  }
  return true;
};

/** Khóa các mục menu người dùng được xem; kiểm tra lại khi đổi người dùng. */
export const useAllowedNavKeys = (
  currentUser: CurrentUser | undefined,
): ReadonlySet<string> => {
  const { can } = useCanWithoutCache();
  const flags = useContext(RuntimeConfigContext)?.featureFlags;
  const [allowedKeys, setAllowedKeys] = useState<ReadonlySet<string>>(
    () => new Set(),
  );

  useEffect(() => {
    let active = true;

    void Promise.allSettled(
      ALL_NAV_ITEMS.map(async (item) => ({
        key: item.key,
        allowed: (!item.flag || flags?.[item.flag] === true) && (await isNavItemAllowed(item, can)),
      })),
    ).then((results) => {
      if (!active) return;
      const nextAllowed = new Set(
        results.flatMap((result) =>
          result.status === "fulfilled" && result.value.allowed
            ? [result.value.key]
            : [],
        ),
      );
      setAllowedKeys((prev) => {
        if (
          prev.size === nextAllowed.size &&
          [...prev].every((key) => nextAllowed.has(key))
        ) {
          return prev;
        }
        return nextAllowed;
      });
    });

    return () => {
      active = false;
    };
  }, [can, currentUser, flags]);

  return allowedKeys;
};
