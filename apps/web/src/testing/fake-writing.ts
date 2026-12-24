import type { AddTemplateInput, UpdateTemplateInput } from "@hamptermail/shared";
import type { FakeApiState } from "./fake-api.js";

const noContent = () => new Response(null, { status: 204 });

export function respondToWriting(state: FakeApiState, route: string, body: unknown) {
  const routes: Record<string, (() => Response) | undefined> = {
    "PUT /api/my-mailboxes/support/signature": () => {
      state.signature = (body as { html: string }).html;
      return noContent();
    },
    "GET /api/templates": () => Response.json(state.templates),
    "POST /api/templates": () => {
      state.templates.push({ ...(body as AddTemplateInput), id: "new", canEdit: true });
      return noContent();
    },
    "PUT /api/templates/new": () => {
      state.templates = state.templates.map((template) => ({
        ...template,
        ...(body as UpdateTemplateInput),
      }));
      return noContent();
    },
    "DELETE /api/templates/new": () => {
      state.templates = [];
      return noContent();
    },
  };
  return routes[route]?.();
}
