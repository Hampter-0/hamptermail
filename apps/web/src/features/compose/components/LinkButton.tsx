import type { Editor } from "@tiptap/react";
import { Link } from "lucide-react";
import { z } from "zod";
import { FormDialog } from "../../../components/ui/FormDialog.js";
import { FormField } from "../../../components/ui/FormField.js";
import { IconButton } from "../../../components/ui/IconButton.js";

function withScheme(address: string) {
  if (/^(https?:|mailto:|tel:)/i.test(address)) {
    return address;
  }
  return `https://${address}`;
}

const linkSchema = z.object({
  address: z.string().trim().min(1, "Enter an address").transform(withScheme),
});

function addLink(editor: Editor, href: string) {
  if (editor.state.selection.empty) {
    const link = { type: "text", text: href, marks: [{ type: "link", attrs: { href } }] };
    editor.chain().focus().insertContent(link).run();
    return;
  }
  editor.chain().focus().setLink({ href }).run();
}

export function LinkButton({ editor }: { editor: Editor }) {
  return (
    <FormDialog
      title="Add a link"
      submitLabel="Add link"
      trigger={<IconButton label="Link" icon={<Link />} className="size-8" />}
      schema={linkSchema}
      onSave={({ address }) => {
        addLink(editor, address);
        return Promise.resolve();
      }}
      failureText={() => "Could not add the link."}
    >
      {(errors) => (
        <FormField
          label="Address"
          name="address"
          placeholder="example.com"
          error={errors.address}
        />
      )}
    </FormDialog>
  );
}
