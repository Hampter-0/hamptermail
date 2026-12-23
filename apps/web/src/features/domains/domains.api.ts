import { domainSchema, type SaveDomainInput } from "@hamptermail/shared";
import { z } from "zod";
import { apiFetch } from "../../lib/api.js";

export async function listDomains() {
  const response = await apiFetch("/api/domains");
  return z.array(domainSchema).parse(await response.json());
}

export async function addDomain(input: SaveDomainInput) {
  await apiFetch("/api/domains", "POST", input);
}

export async function updateDomain(id: string, input: SaveDomainInput) {
  await apiFetch(`/api/domains/${id}`, "PUT", input);
}

export async function removeDomain(id: string) {
  await apiFetch(`/api/domains/${id}`, "DELETE");
}
