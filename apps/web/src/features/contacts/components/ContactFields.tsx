import type { UpdateContactInput } from "@hamptermail/shared";
import { FormField } from "../../../components/ui/FormField.js";
import type { FieldErrors } from "../../../lib/form.js";

interface ContactFieldsProps {
  start?: UpdateContactInput;
  errors: FieldErrors;
}

export function ContactFields({ start, errors }: ContactFieldsProps) {
  return (
    <>
      <FormField
        label="Name"
        name="name"
        defaultValue={start?.name}
        autoComplete="off"
        error={errors.name}
      />
      <FormField
        label="Email address"
        name="address"
        type="email"
        defaultValue={start?.address}
        autoComplete="off"
        error={errors.address}
      />
    </>
  );
}
