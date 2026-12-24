import { createFileRoute, useLoaderData } from "@tanstack/react-router";
import { SignaturesPage } from "../../../features/signatures/components/SignaturesPage.js";

export const Route = createFileRoute("/_app/settings/signatures")({
  staticData: { title: "Signatures" },
  component: SignaturesRoute,
});

function SignaturesRoute() {
  return <SignaturesPage mailboxes={useLoaderData({ from: "/_app" }).mailboxes} />;
}
