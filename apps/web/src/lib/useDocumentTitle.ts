import { useMatches } from "@tanstack/react-router";
import { useEffect } from "react";
import { useTitleCount } from "./title-count.js";

// Uses the deepest route's staticData.title, e.g. "(3) Mail - Company".
export function useDocumentTitle(siteName: string) {
  const matches = useMatches();
  const pageTitle = matches.findLast((match) => match.staticData.title)?.staticData.title;
  const count = useTitleCount();

  useEffect(() => {
    let title = siteName;
    if (pageTitle) {
      title = `${pageTitle} - ${siteName}`;
    }
    if (count > 0) {
      title = `(${String(count)}) ${title}`;
    }
    document.title = title;
  }, [pageTitle, siteName, count]);
}
