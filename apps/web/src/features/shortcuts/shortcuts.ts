export interface Shortcut {
  keys: string[];
  label: string;
}

export const shortcutGroups: { title: string; shortcuts: Shortcut[] }[] = [
  {
    title: "Going around",
    shortcuts: [
      { keys: ["j"], label: "Next message" },
      { keys: ["k"], label: "Previous message" },
      { keys: ["Esc"], label: "Close the message" },
      { keys: ["/"], label: "Search" },
      { keys: ["?"], label: "Show these shortcuts" },
    ],
  },
  {
    title: "Writing",
    shortcuts: [
      { keys: ["c"], label: "New message" },
      { keys: ["r"], label: "Reply" },
      { keys: ["a"], label: "Reply to all" },
      { keys: ["f"], label: "Forward" },
    ],
  },
  {
    title: "The open or ticked messages",
    shortcuts: [
      { keys: ["e"], label: "Archive" },
      { keys: ["#", "Delete"], label: "Delete" },
      { keys: ["!"], label: "Mark as spam" },
      { keys: ["u"], label: "Mark as read or unread" },
      { keys: ["s"], label: "Star the open message" },
    ],
  },
];

// Fields where a letter is just a letter. Ticking a message shouldn't get in the way.
const TYPING = "input:not([type=checkbox]), textarea, select, [contenteditable=true]";
const ON_TOP = "[role=dialog], [role=alertdialog], [role=menu]";

export function isShortcut(event: KeyboardEvent) {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) {
    return false;
  }
  if (event.target instanceof Element && event.target.closest(TYPING)) {
    return false;
  }
  return !document.querySelector(ON_TOP);
}

// Uses the button itself, so a shortcut can never do more than what's on the screen.
export function pressButton(key: string) {
  let name = key;
  if (key === "Delete") {
    name = "#";
  }
  const buttons = document.querySelectorAll<HTMLElement>("[data-shortcut]");
  const visible = [...buttons].find(
    (button) => button.dataset.shortcut === name && button.checkVisibility(),
  );
  if (visible instanceof HTMLInputElement) {
    visible.focus();
    visible.select();
    return true;
  }
  visible?.click();
  return visible !== undefined;
}
