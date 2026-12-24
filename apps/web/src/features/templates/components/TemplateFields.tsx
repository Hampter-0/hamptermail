import type { UpdateTemplateInput } from "@hamptermail/shared";
import { HtmlField } from "../../../components/editor/HtmlField.js";
import { FormField } from "../../../components/ui/FormField.js";
import type { FieldErrors } from "../../../lib/form.js";
import { VariablesHint } from "./VariablesHint.js";

interface TemplateFieldsProps {
  start: UpdateTemplateInput;
  errors: FieldErrors;
}

export function TemplateFields({ start, errors }: TemplateFieldsProps) {
  return (
    <>
      <FormField
        label="Name"
        name="name"
        defaultValue={start.name}
        autoComplete="off"
        error={errors.name}
      />
      <HtmlField
        label="Text"
        name="html"
        defaultValue={start.html}
        hint={<VariablesHint />}
        error={errors.html}
      />
    </>
  );
}
