import type { Filter, FilterAction, FilterCondition } from "@hamptermail/shared";
import { sieveList, sieveString } from "./sieve-string.js";

const headers = { from: ["from"], to: ["to", "cc"], subject: ["subject"] };

function wholeText({ field, operator, value }: FilterCondition) {
  let test = "address :all";
  if (field === "subject") {
    test = "header";
  }
  if (operator === "is") {
    return { test, match: ":is", key: value };
  }
  const literal = value.replace(/[*?\\]/g, "\\$&");
  if (operator === "starts") {
    return { test, match: ":matches", key: `${literal}*` };
  }
  return { test, match: ":matches", key: `*${literal}` };
}

function containsTest({ field, value }: FilterCondition) {
  if (field === "body") {
    return `body :text :contains ${sieveString(value)}`;
  }
  // The whole header, so it finds names too.
  return `header :contains ${sieveList(headers[field])} ${sieveString(value)}`;
}

function conditionTest(condition: FilterCondition) {
  const { field, operator } = condition;
  if (operator === "excludes") {
    return `not ${containsTest(condition)}`;
  }
  if (operator === "contains" || field === "body") {
    return containsTest(condition);
  }
  const { test, match, key } = wholeText(condition);
  return `${test} ${match} ${sieveList(headers[field])} ${sieveString(key)}`;
}

function filterTest({ match, conditions }: Filter) {
  if (match === "every") {
    return "true";
  }
  const tests = conditions.map(conditionTest).join(",\n  ");
  if (match === "any") {
    return `anyof (${tests})`;
  }
  return `allof (${tests})`;
}

function actionCommand(action: FilterAction) {
  switch (action.type) {
    case "move":
      return `fileinto ${sieveString(action.folder)};`;
    case "copy":
      return `fileinto :copy ${sieveString(action.folder)};`;
    case "forward":
      return `redirect :copy ${sieveString(action.address)};`;
    case "markRead":
      return `addflag ${sieveString("\\Seen")};`;
    case "flag":
      return `addflag ${sieveString("\\Flagged")};`;
    case "delete":
      return "discard;";
  }
}

// Flags only end up on copies that are made after them.
function flagsFirst(actions: FilterAction[]) {
  const isFlag = ({ type }: FilterAction) => type === "markRead" || type === "flag";
  return [...actions.filter(isFlag), ...actions.filter((action) => !isFlag(action))];
}

export function filterRule(filter: Filter) {
  const commands = flagsFirst(filter.actions).map(actionCommand);
  if (filter.stop) {
    commands.push("stop;");
  }
  const body = commands.map((command) => `  ${command}`).join("\n");
  return `# ${filter.name}\nif ${filterTest(filter)} {\n${body}\n}`;
}
