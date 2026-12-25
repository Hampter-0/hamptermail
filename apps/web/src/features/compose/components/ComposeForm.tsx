import type { MyMailbox } from "@hamptermail/shared";
import type { DragEvent, KeyboardEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { TextEditor } from "../../../components/editor/TextEditor.js";
import type { MailActions } from "../../mail/hooks/useMailActions.js";
import type { ComposeStart } from "../compose-start.js";
import { useComposer } from "../hooks/useComposer.js";
import { ComposeToolbar } from "./ComposeToolbar.js";
import { HeaderFields } from "./HeaderFields.js";
import { QuoteBlock } from "./QuoteBlock.js";
import { TemplateMenu } from "./TemplateMenu.js";
import { UploadList } from "./UploadList.js";

interface ComposeFormProps {
  mailbox: MyMailbox;
  start: ComposeStart;
  actions: MailActions;
  onClose: () => void;
}

export function ComposeForm({ mailbox, start, actions, onClose }: ComposeFormProps) {
  const composer = useComposer({ mailbox, start, actions, onClose });
  const { fields, change, uploads, problem, isSending } = composer;

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      void composer.send();
    }
  }

  function handleDrop(event: DragEvent) {
    if (event.dataTransfer.files.length > 0) {
      event.preventDefault();
      uploads.add(event.dataTransfer.files);
    }
  }

  return (
    <section
      aria-label="Compose"
      // Before the editor sees it, because there Ctrl+Enter makes a new line.
      onKeyDownCapture={handleKeyDown}
      onDropCapture={handleDrop}
      onDragOver={(event) => {
        event.preventDefault();
      }}
      className="flex min-h-full flex-col"
    >
      <ComposeToolbar
        isSending={isSending}
        canSend={!uploads.isUploading}
        status={composer.status}
        onSend={() => void composer.send()}
        onSendLater={(time) => void composer.sendLater(time)}
        onAttach={uploads.add}
        onDiscard={composer.discard}
        onClose={onClose}
      />
      <div className="flex flex-1 flex-col gap-4 px-5 py-4 md:px-8">
        {problem && <Alert>{problem}</Alert>}
        <HeaderFields from={mailbox} fields={fields} onChange={change} />
        <UploadList items={uploads.items} onRemove={uploads.remove} />
        <TextEditor
          label="Message text"
          renderTools={(editor) => <TemplateMenu editor={editor} mailbox={mailbox} />}
          startHtml={start.fields.html}
          autoFocus={start.fields.to !== ""}
          onChange={(html) => {
            change({ html });
          }}
        />
        {start.fields.quote && (
          <QuoteBlock
            quote={start.fields.quote}
            isIncluded={fields.quote !== null}
            onToggle={(quote) => {
              change({ quote });
            }}
          />
        )}
      </div>
    </section>
  );
}
