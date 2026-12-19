import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import UserHeader from "./UserHeader";
import { getMyProfile } from "../Services/authService";

jest.mock("../Services/authService", () => ({
  getMyProfile: jest.fn(),
  logoutUser: jest.fn(),
}));

test("groups profile settings and logout in the account menu", () => {
  localStorage.setItem("role", "user");
  localStorage.setItem("userName", "Jamie Client");
  getMyProfile.mockResolvedValue({ avatarData: null });

  render(
    <MemoryRouter>
      <UserHeader />
    </MemoryRouter>,
  );

  fireEvent.click(screen.getByRole("button", { name: "Open profile menu" }));

  expect(screen.getByRole("button", { name: /profile settings/i })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /logout/i })).toBeInTheDocument();
});
