import { APP_NAME } from "@hamptermail/shared";
import { createRootRoute, Outlet } from "@tanstack/react-router";
import { CenteredPage } from "../components/ui/CenteredPage.js";
import { ServerErrorPage } from "../features/errors/components/ServerErrorPage.js";
import { useDocumentTitle } from "../lib/useDocumentTitle.js";

export const Route = createRootRoute({
  component: RootLayout,
  errorComponent: ServerErrorPage,
  notFoundComponent: () => <CenteredPage title="Page not found" />,
});

function RootLayout() {
  useDocumentTitle(APP_NAME);
  return <Outlet />;
}
