import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import Calories from "./Calories";
import { getCalorieLogs, logCalories } from "../Services/calorieService";

jest.mock("../Services/calorieService", () => ({
  getCalorieLogs: jest.fn(),
  logCalories: jest.fn(),
}));

beforeEach(() => {
  getCalorieLogs.mockResolvedValue({ logs: [], total: 0 });
  logCalories.mockResolvedValue({ message: "Calorie log added" });
});

test("saves a skipped meal without requiring a meal name or calories", async () => {
  render(<Calories />);

  await screen.findByText("No entries yet.");
  fireEvent.click(screen.getByRole("button", { name: "Did not eat" }));
  fireEvent.click(screen.getByRole("button", { name: "Save Meal Log" }));

  await waitFor(() => {
    expect(logCalories).toHaveBeenCalledWith(
      "Skipped meal",
      0,
      "skipped",
    );
  });
  expect(
    screen.queryByText("Please provide a meal name and valid calories."),
  ).not.toBeInTheDocument();
});
