import { variableNames } from "../variables.js";

export function VariablesHint() {
  return (
    <>
      Filled in while writing:{" "}
      {variableNames.map((name) => (
        <code key={name} className="mr-2 text-xs whitespace-nowrap text-text">
          {name}
        </code>
      ))}
    </>
  );
}
