import { useRouter } from "@tanstack/react-router";
import { Button } from "../../../components/ui/Button.js";
import { CenteredPage } from "../../../components/ui/CenteredPage.js";

export function ServerErrorPage() {
  const router = useRouter();

  return (
    <CenteredPage
      title="Something went wrong"
      description="The server didn't answer the way it should. It may be starting up."
    >
      <Button size="lg" className="w-full" onClick={() => void router.invalidate()}>
        Try again
      </Button>
    </CenteredPage>
  );
}
