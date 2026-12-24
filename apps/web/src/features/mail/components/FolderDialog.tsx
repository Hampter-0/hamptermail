import { saveFolderSchema, type MailFolder, type SaveFolderInput } from "@hamptermail/shared";
import type { ReactNode } from "react";
import { FormDialog } from "../../../components/ui/FormDialog.js";
import { FormField } from "../../../components/ui/FormField.js";
import { Select } from "../../../components/ui/Select.js";
import { formValues } from "../../../lib/form.js";
import { parentOptions } from "../folder-options.js";
import { folderProblem } from "../folder-problem.js";

interface FolderDialogProps {
  folders: MailFolder[];
  // Leave out to add a new one.
  folder?: MailFolder;
  trigger?: ReactNode;
  onClose?: () => void;
  onSave: (input: SaveFolderInput) => Promise<void>;
}

function readForm(form: HTMLFormElement) {
  const { name, parent } = formValues(form);
  // An empty choice puts it at the top.
  if (!parent) {
    return { name, parent: null };
  }
  return { name, parent };
}

export function FolderDialog({ folders, folder, trigger, onClose, onSave }: FolderDialogProps) {
  let title = "Add folder";
  if (folder) {
    title = `Edit ${folder.name}`;
  }
  return (
    <FormDialog
      title={title}
      trigger={trigger}
      onClose={onClose}
      submitLabel="Save"
      schema={saveFolderSchema}
      readForm={readForm}
      onSave={onSave}
      failureText={folderProblem}
    >
      {(errors) => (
        <>
          <FormField
            label="Name"
            name="name"
            defaultValue={folder?.name}
            autoComplete="off"
            error={errors.name}
          />
          <Select
            label="Inside"
            name="parent"
            defaultValue={folder?.parent ?? ""}
            options={[{ value: "", label: "No other folder" }, ...parentOptions(folders, folder)]}
          />
        </>
      )}
    </FormDialog>
  );
}
