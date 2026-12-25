import { useCanWithoutCache } from "@refinedev/core";
import { useEffect, useState } from "react";

import { ALL_NAV_ITEMS } from "@/components/layout/navVisibility";
import type { NavZoneItem } from "@/components/layout/navConfig";
import type { CurrentUser } from "@/types/auth.types";

type CanCheck = ReturnType<typeof useCanWithoutCache>["can"];

const isNavItemAllowed = async (
  item: NavZoneItem,
  can: CanCheck,
): Promise<boolean> => {
  const requiredPermissions = [
    ...(item.permission ? [item.permission] : []),
    ...(item.permissions ?? []),
  ];
  if (requiredPermissions.length > 0) {
    const results = await Promise.all(
      requiredPermissions.map((permission) =>
        can ? can(permission) : Promise.resolve({ can: true }),
      ),
    );
    return results.every((result) => Boolean(result?.can));
  }
  if (item.resource) {
    const result = can
      ? await can({ action: "list", resource: item.resource })
      : { can: true };
    return Boolean(result?.can);
  }
  return true;
};

/** Khóa các mục menu người dùng được xem; kiểm tra lại khi đổi người dùng. */
export const useAllowedNavKeys = (
  currentUser: CurrentUser | undefined,
): ReadonlySet<string> => {
  const { can } = useCanWithoutCache();
  const [allowedKeys, setAllowedKeys] = useState<ReadonlySet<string>>(
    () => new Set(),
  );

  useEffect(() => {
    let active = true;

    void Promise.allSettled(
      ALL_NAV_ITEMS.map(async (item) => ({
        key: item.key,
        allowed: await isNavItemAllowed(item, can),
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
  }, [can, currentUser]);

  return allowedKeys;
};
