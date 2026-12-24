import type { Filter } from "@hamptermail/shared";

function readAction(type: FormDataEntryValue, target: FormDataEntryValue | undefined) {
  if (type === "move" || type === "copy") {
    return { type, folder: target };
  }
  if (type === "forward") {
    return { type, address: target };
  }
  return { type };
}

// Every row has the same field names, so the first field goes with the first operator and so on.
export function readFilterForm(form: HTMLFormElement, { id, enabled }: Filter) {
  const data = new FormData(form);
  const operators = data.getAll("operator");
  const values = data.getAll("value");
  const targets = data.getAll("target");
  return {
    id,
    enabled,
    name: data.get("name"),
    match: data.get("match"),
    conditions: data
      .getAll("field")
      .map((field, index) => ({ field, operator: operators[index], value: values[index] })),
    actions: data.getAll("action").map((type, index) => readAction(type, targets[index])),
    stop: data.has("stop"),
  };
}
