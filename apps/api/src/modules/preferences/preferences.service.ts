import {
  preferencesSchema,
  type ChangePreferencesInput,
  type Preferences,
} from "@hamptermail/shared";
import type { PreferencesRepository } from "./preferences.repository.js";

export interface PreferencesService {
  find: (userId: string) => Promise<Preferences>;
  change: (userId: string, input: ChangePreferencesInput) => Promise<void>;
}

export function createPreferencesService(repository: PreferencesRepository): PreferencesService {
  return {
    find: async (userId) => preferencesSchema.parse((await repository.find(userId)) ?? {}),
    change: (userId, input) => repository.change(userId, input),
  };
}
