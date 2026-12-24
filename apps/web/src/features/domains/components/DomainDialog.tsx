import { saveDomainSchema, type Domain, type SaveDomainInput } from "@hamptermail/shared";
import type { ReactNode } from "react";
import { FormDialog } from "../../../components/ui/FormDialog.js";
import { FormField } from "../../../components/ui/FormField.js";
import { Switch } from "../../../components/ui/Switch.js";
import { ApiError } from "../../../lib/api.js";
import { formValues } from "../../../lib/form.js";
import { addDomain, updateDomain } from "../domains.api.js";

interface DomainDialogProps {
  trigger: ReactNode;
  // Leave out to add a new one.
  domain?: Domain;
  // Most people have one mail server, so a second domain starts with the same settings.
  copyFrom?: Domain;
}

const defaults = {
  host: "",
  imapPort: 993,
  smtpPort: 587,
  sievePort: 4190,
  verifyCertificate: true,
};

function readForm(form: HTMLFormElement) {
  const verifyCertificate = new FormData(form).has("verifyCertificate");
  return { ...formValues(form), verifyCertificate };
}

function failureText(error: unknown) {
  if (error instanceof ApiError && error.status === 409) {
    return "This domain is already there.";
  }
  return "Could not save the domain. Try again.";
}

export function DomainDialog({ trigger, domain, copyFrom }: DomainDialogProps) {
  const server = domain ?? copyFrom ?? defaults;
  let title = "Add a domain";
  if (domain) {
    title = `Mail server for ${domain.name}`;
  }

  async function save(input: SaveDomainInput) {
    if (domain) {
      await updateDomain(domain.id, input);
      return;
    }
    await addDomain(input);
  }

  return (
    <FormDialog
      title={title}
      trigger={trigger}
      submitLabel="Save"
      schema={saveDomainSchema}
      readForm={readForm}
      onSave={save}
      failureText={failureText}
    >
      {(errors) => (
        <>
          <FormField
            label="Domain"
            name="name"
            placeholder="example.com"
            defaultValue={domain?.name}
            readOnly={domain !== undefined}
            error={errors.name}
          />
          <FormField
            label="Mail server"
            name="host"
            placeholder="mail.example.com"
            defaultValue={server.host}
            hint="The address of your docker-mailserver."
            error={errors.host}
          />
          <div className="grid grid-cols-2 gap-4">
            <FormField
              label="IMAP port"
              name="imapPort"
              inputMode="numeric"
              defaultValue={server.imapPort}
              error={errors.imapPort}
            />
            <FormField
              label="SMTP port"
              name="smtpPort"
              inputMode="numeric"
              defaultValue={server.smtpPort}
              error={errors.smtpPort}
            />
          </div>
          <FormField
            label="Filter port"
            name="sievePort"
            inputMode="numeric"
            defaultValue={server.sievePort}
            hint="For filters and out of office. Needs ENABLE_MANAGESIEVE=1 on the mail server."
            error={errors.sievePort}
          />
          <Switch
            name="verifyCertificate"
            label="Check the certificate"
            hint="Only turn this off for a mail server on your own network."
            defaultChecked={server.verifyCertificate}
          />
        </>
      )}
    </FormDialog>
  );
}
