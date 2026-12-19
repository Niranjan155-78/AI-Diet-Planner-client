import axios from "axios";
import { getCalorieLogs, logCalories } from "./calorieService";

jest.mock("axios", () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
  },
}));

describe("calorieService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("returns the logs payload expected by the calorie page", async () => {
    const payload = { logs: [{ meal: "Lunch", calories: 500 }], total: 500 };
    axios.get.mockResolvedValue({ data: payload });

    await expect(getCalorieLogs()).resolves.toEqual(payload);
  });

  it("returns the saved calorie-log payload", async () => {
    const payload = { message: "Calorie log added", log: { meal: "Lunch", calories: 500 } };
    axios.post.mockResolvedValue({ data: payload });

    await expect(logCalories("Lunch", 500)).resolves.toEqual(payload);
  });
});
