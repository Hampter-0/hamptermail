import type { MailFolder } from "@hamptermail/shared";
import { useState } from "react";
import { Select } from "../../../components/ui/Select.js";
import { folderLabel } from "../../mail/format.js";
import { useFolders } from "../../mail/hooks/useFolders.js";

function optionsFor(folders: MailFolder[] | undefined, chosen: string) {
  const options = (folders ?? [])
    .filter(({ selectable }) => selectable)
    .map((folder) => ({
      value: folder.path,
      label: `${"\u2003".repeat(folder.depth)}${folderLabel(folder)}`,
    }));
  if (options.some(({ value }) => value === chosen)) {
    return options;
  }
  // Also keeps a folder that has been removed, instead of quietly choosing another one.
  return [{ value: chosen, label: chosen || "Choose a folder" }, ...options];
}

export function FolderSelect({ mailboxId, start }: { mailboxId: string; start: string }) {
  const { data: folders } = useFolders(mailboxId);
  const [chosen, setChosen] = useState(start);
  return (
    <Select
      label="Folder"
      hideLabel
      name="target"
      value={chosen}
      options={optionsFor(folders, chosen)}
      onChange={(event) => {
        setChosen(event.target.value);
      }}
    />
  );
}
