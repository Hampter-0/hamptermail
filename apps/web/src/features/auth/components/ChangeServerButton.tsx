import { Button } from "../../../components/ui/Button.js";
import { changeServer } from "../../../lib/phone.js";

export function ChangeServerButton() {
  return (
    <Button variant="ghost" className="w-full" onClick={() => void changeServer()}>
      Use another server
    </Button>
  );
}
