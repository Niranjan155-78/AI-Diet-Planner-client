import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { resetPassword } from "../Services/authService";
import ResetPassword from "./ResetPassword";

jest.mock("../Services/authService", () => ({
  resetPassword: jest.fn(),
}));

test("does not submit when the password confirmation differs", () => {
  render(
    <MemoryRouter initialEntries={["/reset-password?token=abc"]}>
      <ResetPassword />
    </MemoryRouter>,
  );

  fireEvent.change(screen.getByPlaceholderText("New password"), {
    target: { value: "StrongPass1" },
  });
  fireEvent.change(screen.getByPlaceholderText("Confirm new password"), {
    target: { value: "DifferentPass1" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Set new password" }));

  expect(screen.getByRole("alert")).toHaveTextContent("Passwords do not match.");
  expect(resetPassword).not.toHaveBeenCalled();
});
