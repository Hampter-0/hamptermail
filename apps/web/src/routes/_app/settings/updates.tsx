import { createFileRoute } from "@tanstack/react-router";
import { redirectUnlessAdmin } from "../../../features/auth/require-admin.js";
import { UpdatesPage } from "../../../features/updates/components/UpdatesPage.js";

export const Route = createFileRoute("/_app/settings/updates")({
  staticData: { title: "Updates" },
  beforeLoad: redirectUnlessAdmin,
  component: UpdatesPage,
});
