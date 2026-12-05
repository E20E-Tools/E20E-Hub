import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { SetupChecklist } from "../ui/setup-checklist";

afterEach(cleanup);

describe("SetupChecklist", () => {
  it("shows what is left, with how to do it", () => {
    render(
      <SetupChecklist
        ar={false}
        steps={[
          { key: "mail", done: true },
          { key: "offsite", done: false },
        ]}
      />,
    );
    expect(screen.getByText("Still to set up (1 of 2)")).toBeTruthy();
    expect(
      screen.getByText(/Choose a destination under Off-server backup copies/),
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Go there" }).getAttribute("href"),
    ).toBe("#integration-OFFSITE_KIND");
  });

  it("is hidden once everything is done", () => {
    const { container } = render(
      <SetupChecklist ar steps={[{ key: "mail", done: true }]} />,
    );
    expect(container.textContent).toBe("");
  });
});
