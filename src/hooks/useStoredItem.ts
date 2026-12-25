import { useEffect, useState } from "react";
import type { WxtStorageItem } from "#imports";

export function useStoredItem<T>(item: WxtStorageItem<T, any>): T | undefined {
  const [ value, setValue ] = useState<T>();

  useEffect(() => {
    let active = true;
    let changed = false;

    const unwatch = item.watch((next) => {
      changed = true;
      setValue(next);
    });

    item.getValue().then((storedInitial) => {
      if (active && !changed) {
        setValue(storedInitial);
      }
    });

    return () => {
      active = false;
      unwatch();
    };

  }, [item]);

  return value;
}
