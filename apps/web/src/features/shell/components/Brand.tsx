import { APP_NAME } from "@hamptermail/shared";
import { Link } from "@tanstack/react-router";

export function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2.5 px-2.5 font-medium">
      <img src="/favicon.svg" alt="" className="size-6" />
      {APP_NAME}
    </Link>
  );
}
