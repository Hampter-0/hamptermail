import { APP_NAME } from "@hamptermail/shared";
import { createFileRoute, Link, Outlet, redirect } from "@tanstack/react-router";
import { ButtonLink } from "../components/ui/ButtonLink.js";
import { SignOutButton } from "../features/auth/components/SignOutButton.js";
import { getSessionUser } from "../features/auth/session.api.js";
import { redirectToSetupIfNeeded } from "../features/setup/setup.api.js";

export const Route = createFileRoute("/_app")({
  beforeLoad: async ({ location }) => {
    await redirectToSetupIfNeeded();
    const user = await getSessionUser();
    if (!user) {
      throw redirect({ to: "/login", search: { redirect: location.href } });
    }
    return { user };
  },
  component: AppLayout,
});

function AppLayout() {
  return (
    <>
      <header className="flex h-14 items-center gap-2 border-b border-border px-4">
        <Link to="/" className="mr-auto flex items-center gap-2 font-semibold">
          <img src="/favicon.svg" alt="" className="size-7" />
          {APP_NAME}
        </Link>
        <ButtonLink to="/settings" variant="ghost" size="sm">
          Settings
        </ButtonLink>
        <SignOutButton />
      </header>
      <Outlet />
    </>
  );
}
