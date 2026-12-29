import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { requestPasswordReset } from "../Services/authService";
import ForgotPassword from "./ForgotPassword";

jest.mock("../Services/authService", () => ({
  requestPasswordReset: jest.fn(),
}));

test("requests a password reset email and shows the generic confirmation", async () => {
  requestPasswordReset.mockResolvedValue({
    message: "If an account with that email exists, a password reset link will be sent.",
  });

  render(
    <MemoryRouter>
      <ForgotPassword />
    </MemoryRouter>,
  );

  fireEvent.change(screen.getByPlaceholderText("Enter your email"), {
    target: { value: "client@example.com" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Send Reset Link" }));

  await waitFor(() => {
    expect(requestPasswordReset).toHaveBeenCalledWith("client@example.com");
  });
  expect(
    await screen.findByRole("status"),
  ).toHaveTextContent("If an account with that email exists");
});

test("shows a server configuration error instead of claiming an email was sent", async () => {
  requestPasswordReset.mockRejectedValue({
    response: { data: { message: "Password reset email is not configured." } },
  });

  render(
    <MemoryRouter>
      <ForgotPassword />
    </MemoryRouter>,
  );

  fireEvent.change(screen.getByPlaceholderText("Enter your email"), {
    target: { value: "client@example.com" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Send Reset Link" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Password reset email is not configured.",
  );
});
