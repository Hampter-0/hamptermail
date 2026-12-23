import { APP_NAME } from "@hamptermail/shared";
import { Link } from "@tanstack/react-router";

export function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2.5 h-8 px-2 font-semibold">
      <img src="/favicon.svg" alt="" className="size-6" />
      {APP_NAME}
    </Link>
  );
}
