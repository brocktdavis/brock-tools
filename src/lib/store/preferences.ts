import { storage } from '#imports';

export interface Preferences {
  defaultCardModel: string;
  defaultDeckName: string;
  defaultModelName: string;
}

const defaultPreferences: Preferences = {
  defaultCardModel: "system",
  defaultDeckName: "Korean::Brock",
  defaultModelName: "Korean Vocab",
};

const preferences = storage.defineItem<Preferences>("sync:preferences", {
  fallback: defaultPreferences,
  version: 1,
});

export const getPreferences = async () => ({
  ...defaultPreferences,
  ...(await preferences.getValue()),
});

export const updatePreferences = async (updated: Partial<Preferences>) => (
  preferences.setValue({
    ...(await preferences.getValue()),
    ...updated,
  })
);
