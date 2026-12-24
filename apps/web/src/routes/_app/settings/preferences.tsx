import { createFileRoute } from "@tanstack/react-router";
import { PreferencesPage } from "../../../features/preferences/components/PreferencesPage.js";

export const Route = createFileRoute("/_app/settings/preferences")({
  staticData: { title: "Preferences" },
  component: PreferencesPage,
});
