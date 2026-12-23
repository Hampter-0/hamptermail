import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { StatusPage } from "./StatusPage.js";

afterEach(cleanup);

describe("StatusPage", () => {
  it("says when everything is running", () => {
    render(<StatusPage health={{ status: "ok", database: "up" }} />);

    expect(screen.getByText("Everything is running")).toBeTruthy();
  });

  it("says when the database is down", () => {
    render(<StatusPage health={{ status: "degraded", database: "down" }} />);

    expect(screen.getByText(/database is down/)).toBeTruthy();
  });

  it("says when the API can't be reached", () => {
    render(<StatusPage health={null} />);

    expect(screen.getByText(/not reachable/)).toBeTruthy();
  });
});
