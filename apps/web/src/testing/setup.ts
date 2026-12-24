import { vi } from "vitest";

// jsdom has no layout, so it leaves these out. Everything counts as visible.
Element.prototype.scrollIntoView = vi.fn();
Element.prototype.checkVisibility = () => true;
