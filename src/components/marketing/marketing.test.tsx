import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PricingTable } from "./pricing-table";
import { UrlForm } from "./url-form";
import { SiteHeader } from "./site-header";
import { plans } from "@/lib/pricing";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

describe("PricingTable", () => {
  it("defaults to yearly and switches to monthly", () => {
    render(<PricingTable />);
    const growth = plans.find((p) => p.id === "growth")!;
    expect(screen.getByTestId("price-growth")).toHaveTextContent(`$${growth.yearly}`);
    fireEvent.click(screen.getByRole("radio", { name: /monthly/i }));
    expect(screen.getByTestId("price-growth")).toHaveTextContent(`$${growth.monthly}`);
    expect(screen.getAllByRole("link", { name: "Start free trial" })[0]).toHaveAttribute(
      "href",
      "/signup?plan=starter&billing=monthly",
    );
  });
});

describe("UrlForm", () => {
  beforeEach(() => push.mockReset());

  it("shows an error for invalid input", () => {
    render(<UrlForm />);
    fireEvent.click(screen.getByRole("button", { name: /analyze/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/valid website/i);
    expect(push).not.toHaveBeenCalled();
  });

  it("routes to signup with the normalized site", () => {
    render(<UrlForm />);
    fireEvent.change(screen.getByLabelText(/your website/i), { target: { value: "acme.io" } });
    fireEvent.click(screen.getByRole("button", { name: /analyze/i }));
    expect(push).toHaveBeenCalledWith("/signup?site=https%3A%2F%2Facme.io");
  });
});

describe("SiteHeader", () => {
  it("toggles the mobile menu", () => {
    render(<SiteHeader />);
    const toggle = screen.getByRole("button", { name: "Open menu" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    expect(screen.getByRole("button", { name: "Close menu" })).toHaveAttribute("aria-expanded", "true");
  });
});
