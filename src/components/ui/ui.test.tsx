import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Badge, Button, StatCard } from ".";
import { Logo } from "@/components/brand/logo";

describe("UI components", () => {
  it("renders button variants", () => {
    render(<Button variant="outline">Save</Button>);
    const btn = screen.getByRole("button", { name: "Save" });
    expect(btn.className).toContain("border");
  });
  it("renders a badge", () => {
    render(<Badge tone="danger">Critical</Badge>);
    expect(screen.getByText("Critical").className).toContain("bg-red-100");
  });
  it("shows positive and negative stat changes", () => {
    const { rerender } = render(<StatCard label="Clicks" value={150} previous={100} />);
    expect(screen.getByTestId("stat-change")).toHaveTextContent("50%");
    expect(screen.getByTestId("stat-change").className).toContain("text-success");
    rerender(<StatCard label="Clicks" value={50} previous={100} />);
    expect(screen.getByTestId("stat-change").className).toContain("text-danger");
  });
  it("renders the brand wordmark", () => {
    render(<Logo />);
    expect(screen.getByText("GrowLoop")).toBeInTheDocument();
  });
});
