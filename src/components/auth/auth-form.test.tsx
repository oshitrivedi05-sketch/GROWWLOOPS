import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AuthForm } from "./auth-form";

const push = vi.fn();
let search = new URLSearchParams();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, refresh: vi.fn() }),
  useSearchParams: () => search,
}));

const signUpEmail = vi.fn();
const signInEmail = vi.fn();
vi.mock("@/lib/auth-client", () => ({
  authClient: {
    signUp: { email: (...a: unknown[]) => signUpEmail(...a) },
    signIn: { email: (...a: unknown[]) => signInEmail(...a), social: vi.fn() },
  },
}));

function fill(fields: Record<string, string>) {
  for (const [label, value] of Object.entries(fields)) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  }
}

describe("AuthForm", () => {
  beforeEach(() => {
    push.mockReset();
    signUpEmail.mockReset();
    signInEmail.mockReset();
    search = new URLSearchParams();
  });

  it("signs up and goes to onboarding with the site from the homepage", async () => {
    search = new URLSearchParams("site=https://acme.com");
    signUpEmail.mockResolvedValue({ data: {}, error: null });
    render(<AuthForm mode="signup" googleEnabled={false} />);
    expect(screen.getByText("acme.com")).toBeInTheDocument();
    fill({ "Your name": "Mia Chen", "Work email": "mia@acme.com", Password: "longenough" });
    fireEvent.click(screen.getByRole("button", { name: "Start 7-day trial" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/onboarding?site=https%3A%2F%2Facme.com"));
    expect(signUpEmail).toHaveBeenCalledWith({ name: "Mia Chen", email: "mia@acme.com", password: "longenough" });
  });

  it("checks the password length before calling the server", () => {
    render(<AuthForm mode="signup" googleEnabled={false} />);
    fill({ "Your name": "Mia", "Work email": "mia@acme.com", Password: "short" });
    fireEvent.click(screen.getByRole("button", { name: "Start 7-day trial" }));
    expect(screen.getByRole("alert")).toHaveTextContent("at least 8 characters");
    expect(signUpEmail).not.toHaveBeenCalled();
  });

  it("shows a clear message for a wrong password and honours ?next", async () => {
    search = new URLSearchParams("next=/app/keywords");
    signInEmail.mockResolvedValueOnce({ error: { status: 401, code: "INVALID_EMAIL_OR_PASSWORD" } });
    render(<AuthForm mode="login" googleEnabled={false} />);
    fill({ "Work email": "mia@acme.com", Password: "wrongpass" });
    fireEvent.click(screen.getByRole("button", { name: "Log in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("don't match");

    signInEmail.mockResolvedValueOnce({ data: {}, error: null });
    fireEvent.click(screen.getByRole("button", { name: "Log in" }));
    await waitFor(() => expect(push).toHaveBeenCalledWith("/app/keywords"));
  });

  it("shows the Google button only when enabled", () => {
    const { rerender } = render(<AuthForm mode="login" googleEnabled={false} />);
    expect(screen.queryByRole("button", { name: /google/i })).not.toBeInTheDocument();
    rerender(<AuthForm mode="login" googleEnabled />);
    expect(screen.getByRole("button", { name: /google/i })).toBeInTheDocument();
  });
});
