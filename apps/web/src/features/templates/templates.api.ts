import {
  templateSchema,
  type AddTemplateInput,
  type UpdateTemplateInput,
} from "@hamptermail/shared";
import { z } from "zod";
import { apiFetch } from "../../lib/api.js";

export async function listTemplates() {
  const response = await apiFetch("/api/templates");
  return z.array(templateSchema).parse(await response.json());
}

export async function addTemplate(input: AddTemplateInput) {
  await apiFetch("/api/templates", "POST", input);
}

export async function updateTemplate(id: string, input: UpdateTemplateInput) {
  await apiFetch(`/api/templates/${id}`, "PUT", input);
}

export async function removeTemplate(id: string) {
  await apiFetch(`/api/templates/${id}`, "DELETE");
}
