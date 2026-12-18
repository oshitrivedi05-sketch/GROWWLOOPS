import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EngineRotator } from "./engine-rotator";
import { engines } from "@/lib/engines";
import { ProductTour } from "./product-tour";

describe("EngineRotator", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia;
  });
  afterEach(() => vi.useRealTimers());

  it("cycles through engine names", () => {
    render(<EngineRotator interval={1000} />);
    expect(screen.getByTestId("engine-name")).toHaveTextContent(engines[0].name);
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByTestId("engine-name")).toHaveTextContent(engines[1].name);
  });

  it("stays still when the user prefers reduced motion", () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia;
    render(<EngineRotator interval={1000} />);
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.getByTestId("engine-name")).toHaveTextContent(engines[0].name);
  });
});

describe("ProductTour", () => {
  it("switches panels when a tab is clicked", () => {
    render(<ProductTour />);
    expect(screen.getByRole("tab", { name: /blog content/i })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText(/30-day content plan/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /technical seo/i }));
    expect(screen.getByRole("tab", { name: /technical seo/i })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText(/health score/i)).toBeInTheDocument();
  });
});
