import { useState } from "react";

// Which rows are ticked. Shift takes everything between this one and the last.
export function useSelection(uids: number[]) {
  const [ticked, setTicked] = useState<number[]>([]);
  const [last, setLast] = useState<number>();
  // Messages can disappear while they're ticked, for example when a colleague moves them.
  const selected = uids.filter((uid) => ticked.includes(uid));

  function range(uid: number) {
    const from = uids.indexOf(last ?? uid);
    const to = uids.indexOf(uid);
    if (from === -1) {
      return [uid];
    }
    return uids.slice(Math.min(from, to), Math.max(from, to) + 1);
  }

  return {
    selected,
    toggle: (uid: number, withShift: boolean) => {
      setLast(uid);
      if (selected.includes(uid)) {
        setTicked(selected.filter((item) => item !== uid));
        return;
      }
      if (withShift) {
        setTicked([...selected, ...range(uid)]);
        return;
      }
      setTicked([...selected, uid]);
    },
    toggleAll: () => {
      if (selected.length === uids.length) {
        setTicked([]);
        return;
      }
      setTicked(uids);
    },
    clear: () => {
      setTicked([]);
    },
  };
}
