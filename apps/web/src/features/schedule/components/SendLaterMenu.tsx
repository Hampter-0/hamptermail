import { CalendarClock, Clock } from "lucide-react";
import { useState } from "react";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { IconButton } from "../../../components/ui/IconButton.js";
import { formatSendTime, sendTimes } from "../send-times.js";
import { PickTimeDialog } from "./PickTimeDialog.js";

interface SendLaterMenuProps {
  disabled: boolean;
  onPick: (time: Date) => void;
}

export function SendLaterMenu({ disabled, onPick }: SendLaterMenuProps) {
  const [isPicking, setIsPicking] = useState(false);
  const times = sendTimes(new Date()).map(({ label, time }) => ({
    label: `${label}, ${formatSendTime(time)}`,
    icon: <Clock />,
    onSelect: () => {
      onPick(time);
    },
  }));

  return (
    <>
      <DropdownMenu
        side="bottom"
        keepFocus
        trigger={<IconButton label="Send later" icon={<Clock />} disabled={disabled} />}
        items={[
          ...times,
          {
            label: "Pick a date and time",
            icon: <CalendarClock />,
            onSelect: () => {
              setIsPicking(true);
            },
          },
        ]}
      />
      {isPicking && (
        <PickTimeDialog
          onPick={onPick}
          onClose={() => {
            setIsPicking(false);
          }}
        />
      )}
    </>
  );
}
