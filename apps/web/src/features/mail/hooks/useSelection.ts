import { useState } from "react";

// Which messages are ticked. A row can stand for several of them, the first is the one you see.
// Shift takes everything between this row and the last.
export function useSelection(uids: number[]) {
  const [ticked, setTicked] = useState<number[]>([]);
  const [last, setLast] = useState<number>();
  // Messages can disappear while they're ticked, for example when a colleague moves them.
  const selected = uids.filter((uid) => ticked.includes(uid));

  function range(row: number[]) {
    const from = uids.indexOf(last ?? -1);
    if (from === -1) {
      return row;
    }
    const positions = [from, ...row.map((uid) => uids.indexOf(uid))];
    return uids.slice(Math.min(...positions), Math.max(...positions) + 1);
  }

  return {
    selected,
    toggle: (row: number[], withShift: boolean) => {
      setLast(row[0]);
      if (row.every((uid) => selected.includes(uid))) {
        setTicked(selected.filter((uid) => !row.includes(uid)));
        return;
      }
      if (withShift) {
        setTicked([...selected, ...range(row)]);
        return;
      }
      setTicked([...selected, ...row]);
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
