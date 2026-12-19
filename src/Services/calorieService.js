import axios from "axios";

export const logCalories = async (meal, calories, status = "ate") => {
  const response = await axios.post(
    "/api/calories/log",
    { meal, calories, status },
    {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`
      }
    }
  );
  return response.data;
};

export const getCalorieLogs = async () => {
  const response = await axios.get("/api/calories/logs", {
    headers: {
      Authorization: `Bearer ${localStorage.getItem("token")}`
    }
  });
  return response.data;
};