import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Improvement from "./Improvement";
import {
  exportPersonalData,
  getCurrentWeight,
  updateCurrentWeight,
} from "../Services/authService";
import { createPersonalDataPdf } from "../utils/createPersonalDataPdf";

jest.mock("../Services/authService", () => ({
  exportPersonalData: jest.fn(),
  getCurrentWeight: jest.fn(),
  updateCurrentWeight: jest.fn(),
}));
jest.mock("../utils/createPersonalDataPdf", () => ({
  createPersonalDataPdf: jest.fn(() => ({ save: jest.fn() })),
}));

const firstEntry = {
  weightKg: 72.5,
  loggedAt: "2026-12-10T12:00:00.000Z",
};
const secondEntry = {
  weightKg: 72,
  loggedAt: "2026-12-16T12:00:00.000Z",
};
const mockSavePdf = jest.fn();

beforeEach(() => {
  mockSavePdf.mockClear();
  createPersonalDataPdf.mockReturnValue({ save: mockSavePdf });
  getCurrentWeight.mockResolvedValue({
    currentWeightKg: firstEntry.weightKg,
    currentWeightUpdatedAt: firstEntry.loggedAt,
    weightHistory: [firstEntry],
  });
  updateCurrentWeight.mockResolvedValue({
    currentWeightKg: secondEntry.weightKg,
    currentWeightUpdatedAt: secondEntry.loggedAt,
    weightHistory: [firstEntry, secondEntry],
  });
  exportPersonalData.mockResolvedValue({
    exportedAt: "2026-12-16T12:00:00.000Z",
    account: { name: "Test User" },
  });
});

test("saves a new weight entry and shows its trend", async () => {
  render(
    <MemoryRouter>
      <Improvement />
    </MemoryRouter>,
  );

  const weightInput = await screen.findByLabelText("Update weight (kg)");
  fireEvent.change(weightInput, { target: { value: "72" } });
  fireEvent.click(screen.getByRole("button", { name: "Save" }));

  await waitFor(() => {
    expect(updateCurrentWeight).toHaveBeenCalledWith(72);
  });
  expect(
    await screen.findByRole("img", {
      name: "Chart of your recent weight entries",
    }),
  ).toBeInTheDocument();
  expect(screen.getAllByText("72 kg").length).toBeGreaterThan(0);
});

test("downloads the personal data export as a PDF", async () => {
  render(
    <MemoryRouter>
      <Improvement />
    </MemoryRouter>,
  );

  fireEvent.click(
    screen.getByRole("button", { name: "Download My Data PDF" }),
  );

  await waitFor(() => {
    expect(exportPersonalData).toHaveBeenCalled();
    expect(createPersonalDataPdf).toHaveBeenCalledWith({
      exportedAt: "2026-12-16T12:00:00.000Z",
      account: { name: "Test User" },
    });
  });
  expect(mockSavePdf).toHaveBeenCalledWith(
    expect.stringMatching(/^diet-planner-data-\d{4}-\d{2}-\d{2}\.pdf$/),
  );
});
