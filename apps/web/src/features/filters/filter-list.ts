import type { Filter } from "@hamptermail/shared";

export function newFilter(): Filter {
  return {
    id: crypto.randomUUID(),
    name: "",
    enabled: true,
    match: "all",
    conditions: [{ field: "from", operator: "contains", value: "" }],
    actions: [{ type: "move", folder: "" }],
    stop: true,
  };
}

// Adds it at the end when it's new.
export function withFilter(filters: Filter[], filter: Filter) {
  if (!filters.some(({ id }) => id === filter.id)) {
    return [...filters, filter];
  }
  return filters.map((current) => {
    if (current.id === filter.id) {
      return filter;
    }
    return current;
  });
}

export function moveFilter(filters: Filter[], id: string, steps: 1 | -1) {
  const from = filters.findIndex((filter) => filter.id === id);
  const moved = filters.filter((filter) => filter.id !== id);
  moved.splice(from + steps, 0, ...filters.slice(from, from + 1));
  return moved;
}
