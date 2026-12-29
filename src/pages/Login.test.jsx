import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { loginUser } from "../Services/authService";
import Login from "./Login";

jest.mock("../Services/authService", () => ({
  loginUser: jest.fn(),
}));

test("shows the backend login error", async () => {
  loginUser.mockRejectedValue({
    response: { data: { message: "Invalid credentials" } },
  });

  render(
    <MemoryRouter>
      <Login />
    </MemoryRouter>,
  );

  fireEvent.change(screen.getByPlaceholderText("Email"), {
    target: { value: "client@example.com" },
  });
  fireEvent.change(screen.getByPlaceholderText("Password"), {
    target: { value: "wrong-password" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Login" }));

  expect(await screen.findByText("Invalid credentials")).toBeInTheDocument();
});
