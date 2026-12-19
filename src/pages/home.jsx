import React from "react";

export default function Home() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-r from-blue-500 to-purple-600">
      <div className="text-center text-white">
        <h1 className="text-3xl md:text-4xl font-bold mb-4">AI Diet & Nutrition Planner</h1>
        <p className="text-base md:text-lg mb-8">
          Meal-plan suggestions, calorie tracking, and a nutrition chatbot.
        </p>
      </div>
    </div>
  );
}
