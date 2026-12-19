import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SiteForm } from "./site-form";

const createSite = vi.fn();
vi.mock("@/server/actions/sites", () => ({
  createSite: (...a: unknown[]) => createSite(...a),
  updateSite: vi.fn(),
}));

describe("SiteForm", () => {
  beforeEach(() => createSite.mockReset());

  it("keeps what was typed when the website address is rejected", async () => {
    createSite.mockResolvedValue({
      error: "That doesn't look like a website address. Try something like yourbusiness.com.",
      fields: { url: "That doesn't look like a website address. Try something like yourbusiness.com." },
    });
    render(<SiteForm redirectTo="/app" />);
    fireEvent.change(screen.getByLabelText("Website address"), { target: { value: "not a website" } });
    fireEvent.change(screen.getByLabelText("Brand name"), { target: { value: "Acme Coffee" } });
    fireEvent.change(screen.getByLabelText("Main country (optional)"), { target: { value: "US" } });
    fireEvent.click(screen.getByRole("button", { name: "Add website" }));

    await waitFor(() => expect(screen.getAllByText(/doesn't look like a website address/).length).toBeGreaterThan(0));
    expect(createSite).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText("Website address")).toHaveValue("not a website");
    expect(screen.getByLabelText("Brand name")).toHaveValue("Acme Coffee");
    expect(screen.getByLabelText("Main country (optional)")).toHaveValue("US");
    expect(screen.getByLabelText("Content language")).toHaveValue("en");
  });
});
