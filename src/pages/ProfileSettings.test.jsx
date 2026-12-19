import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ProfileSettings from "./ProfileSettings";
import { getMyProfile } from "../Services/authService";

jest.mock("../Services/authService", () => ({
  getMyProfile: jest.fn(),
  updateProfileAvatar: jest.fn(),
}));

test("shows the signed-in client's profile photo settings", async () => {
  getMyProfile.mockResolvedValue({
    name: "Jamie Client",
    email: "jamie@example.com",
    role: "user",
    avatarData: null,
  });

  render(
    <MemoryRouter>
      <ProfileSettings />
    </MemoryRouter>,
  );

  expect(
    await screen.findByRole("heading", { name: "Profile Settings" }),
  ).toBeInTheDocument();
  expect(await screen.findByText("Jamie Client")).toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Upload Image" }),
  ).toBeInTheDocument();
});
