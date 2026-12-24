import { vi } from "vitest";

class FakeResizeObserver {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}

// jsdom has no layout, and the editor asks where the cursor is.
export function installFakeLayout() {
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => new DOMRect();
}
