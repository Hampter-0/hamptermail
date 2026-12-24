import type {
  ConditionField,
  ConditionOperator,
  Filter,
  FilterAction,
  FilterCondition,
} from "@hamptermail/shared";

interface Option<T extends string> {
  value: T;
  label: string;
}

export const matchOptions: Option<Filter["match"]>[] = [
  { value: "all", label: "Mail that meets all of these" },
  { value: "any", label: "Mail that meets one of these" },
  { value: "every", label: "All mail" },
];

export const fieldOptions: Option<ConditionField>[] = [
  { value: "from", label: "From" },
  { value: "to", label: "To or Cc" },
  { value: "subject", label: "Subject" },
  { value: "body", label: "Text" },
];

const operatorOptions: Option<ConditionOperator>[] = [
  { value: "contains", label: "contains" },
  { value: "excludes", label: "doesn't contain" },
  { value: "is", label: "is exactly" },
  { value: "starts", label: "starts with" },
  { value: "ends", label: "ends with" },
];

export const actionOptions: Option<FilterAction["type"]>[] = [
  { value: "move", label: "Move to" },
  { value: "copy", label: "Copy to" },
  { value: "forward", label: "Forward a copy to" },
  { value: "markRead", label: "Mark as read" },
  { value: "flag", label: "Flag" },
  { value: "delete", label: "Delete forever" },
];

export function operatorsFor(field: ConditionField) {
  if (field === "body") {
    return operatorOptions.slice(0, 2);
  }
  return operatorOptions;
}

function labelOf(options: Option<string>[], value: string) {
  return options.find((option) => option.value === value)?.label ?? value;
}

function conditionText({ field, operator, value }: FilterCondition) {
  return `${labelOf(fieldOptions, field)} ${labelOf(operatorOptions, operator)} "${value}"`;
}

export function actionTarget(action: FilterAction) {
  if ("folder" in action) {
    return action.folder;
  }
  if ("address" in action) {
    return action.address;
  }
  return "";
}

function actionText(action: FilterAction) {
  return `${labelOf(actionOptions, action.type)} ${actionTarget(action)}`.trim();
}

const joiners = { all: " and ", any: " or ", every: "" };

export function filterSummary({ match, conditions, actions }: Filter) {
  let when = "All mail";
  if (match !== "every") {
    when = conditions.map(conditionText).join(joiners[match]);
  }
  return `${when} → ${actions.map(actionText).join(", ")}`;
}
