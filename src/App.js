import React from "react";
import { Routes, Route } from "react-router-dom";

import LandingPage from "./pages/LandingPage";
import AuthEntry from "./pages/AuthEntry";
import Home from "./pages/home";
import Login from "./pages/Login";
import AdminLogin from "./pages/AdminLogin";
import AccessDenied from "./pages/AccessDenied";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Dashboard from "./pages/Dashboard";
import DietPlan from "./pages/DietPlan";
import GeneratePlan from "./pages/GeneratePlan";
import PlanResult from "./pages/PlanResult";
import MyPlans from "./pages/MyPlans";
import Improvement from "./pages/Improvement";
import Calories from "./pages/Calories";
import Nutrenist from "./pages/Nutrenist";
import Admin from "./pages/Admin";
import AdminNutritionistProfile from "./pages/AdminNutritionistProfile";
import GuestDietPlan from "./pages/GuestDietPlan";
import NutritionistDirectory from "./pages/NutritionistDirectory";
import NutritionistProfile from "./pages/NutritionistProfile";
import Chat from "./pages/Chat";
import NutritionistInbox from "./pages/NutritionistInbox";
import ProfileSettings from "./pages/ProfileSettings";
import NotFound from "./pages/NotFound";

import ProtectedRoute from "./components/ProtectedRoute";
import UserRoute from "./components/UserRoute";
import NutrenistRoute from "./components/NutrenistRoute";
import AdminRoute from "./components/AdminRoute";
import NavBar from "./components/NavBar";

function App() {
  return (
    <>
      <NavBar />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/auth-entry" element={<AuthEntry />} />
        <Route path="/home" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/guest-diet-plan" element={<GuestDietPlan />} />

        <Route
          path="/dashboard"
          element={
            <UserRoute>
              <Dashboard />
            </UserRoute>
          }
        />

        <Route
          path="/generate-plan"
          element={
            <UserRoute>
              <GeneratePlan />
            </UserRoute>
          }
        />

        <Route
          path="/plan-result"
          element={
            <UserRoute>
              <PlanResult />
            </UserRoute>
          }
        />

        <Route
          path="/diet-plan"
          element={
            <UserRoute>
              <DietPlan />
            </UserRoute>
          }
        />
        <Route
          path="/my-plans"
          element={
            <UserRoute>
              <MyPlans />
            </UserRoute>
          }
        />
        <Route
          path="/improvement"
          element={
            <UserRoute>
              <Improvement />
            </UserRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <UserRoute>
              <ProfileSettings />
            </UserRoute>
          }
        />
        <Route
          path="/calories"
          element={
            <UserRoute>
              <Calories />
            </UserRoute>
          }
        />

        <Route
          path="/nutritionist-directory"
          element={
            <UserRoute>
              <NutritionistDirectory />
            </UserRoute>
          }
        />

        <Route
          path="/nutritionist/:id"
          element={
            <UserRoute>
              <NutritionistProfile />
            </UserRoute>
          }
        />

        <Route
          path="/chat/:partnerId"
          element={
            <ProtectedRoute>
              <Chat />
            </ProtectedRoute>
          }
        />

        <Route
          path="/nutritionist-chat"
          element={
            <NutrenistRoute>
              <NutritionistInbox />
            </NutrenistRoute>
          }
        />

        <Route
          path="/nutrenist"
          element={
            <NutrenistRoute>
              <Nutrenist />
            </NutrenistRoute>
          }
        />

        <Route path="/admin-login" element={<AdminLogin />} />
        <Route path="/access-denied" element={<AccessDenied />} />
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <Admin />
            </AdminRoute>
          }
        />
        <Route
          path="/admin/nutritionist/:id"
          element={
            <AdminRoute>
              <AdminNutritionistProfile />
            </AdminRoute>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}

export default App;
