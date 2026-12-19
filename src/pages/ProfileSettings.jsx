import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getMyProfile,
  updateProfileAvatar,
} from "../Services/authService";

const MAX_IMAGE_BYTES = 1024 * 1024;
const SUPPORTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export default function ProfileSettings() {
  const navigate = useNavigate();
  const fileInput = useRef(null);
  const [profile, setProfile] = useState(null);
  const [pendingAvatar, setPendingAvatar] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const loadProfile = async () => {
      try {
        setProfile(await getMyProfile());
      } catch (requestError) {
        console.error("Failed to load profile settings:", requestError);
        setError(
          requestError.response?.data?.message ||
            "Unable to load your profile settings.",
        );
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  const handleImageChange = (event) => {
    const image = event.target.files?.[0];
    setMessage("");
    setError("");
    if (!image) return;
    if (!SUPPORTED_IMAGE_TYPES.includes(image.type)) {
      setError("Choose a JPEG, PNG, or WebP image.");
      event.target.value = "";
      return;
    }
    if (image.size > MAX_IMAGE_BYTES) {
      setError("Choose an image smaller than 1 MB.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPendingAvatar(reader.result);
      } else {
        setError("Unable to read the selected image.");
      }
    };
    reader.onerror = () => setError("Unable to read the selected image.");
    reader.readAsDataURL(image);
  };

  const saveAvatar = async (avatarData) => {
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const updatedProfile = await updateProfileAvatar(avatarData);
      setProfile(updatedProfile);
      setPendingAvatar(null);
      if (fileInput.current) fileInput.current.value = "";
      setMessage(avatarData ? "Your profile photo is saved." : "Your profile photo was removed.");
    } catch (requestError) {
      console.error("Failed to save profile photo:", requestError);
      setError(
        requestError.response?.data?.message ||
          "Unable to save your profile photo.",
      );
    } finally {
      setSaving(false);
    }
  };

  const displayedAvatar = pendingAvatar || profile?.avatarData;
  const displayName = profile?.name || "Your profile";

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-green-50 p-4">
      <div className="mx-auto max-w-3xl">
        <section className="rounded-3xl border border-gray-200 bg-white p-6 shadow-lg sm:p-10">
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="mb-6 text-sm font-semibold text-blue-700 hover:underline"
          >
            ← Back to dashboard
          </button>
          <h1 className="text-3xl font-bold text-gray-900">Profile Settings</h1>
          <p className="mt-2 text-gray-600">
            Review your account details and choose a profile photo.
          </p>

          {loading ? (
            <p className="mt-8 text-gray-600">Loading your profile...</p>
          ) : profile ? (
            <>
              <div className="mt-8 flex flex-col items-center gap-6 sm:flex-row">
                <div className="flex h-32 w-32 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-green-500 to-emerald-700 text-5xl font-bold text-white">
                  {displayedAvatar ? (
                    <img
                      src={displayedAvatar}
                      alt={`${displayName}'s profile`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    displayName.charAt(0).toUpperCase()
                  )}
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">
                    {profile.name}
                  </h2>
                  <p className="text-gray-600">{profile.email}</p>
                  <p className="mt-1 text-sm capitalize text-gray-500">
                    {profile.role}
                  </p>
                </div>
              </div>

              <div className="mt-8 border-t border-gray-200 pt-6">
                <label
                  htmlFor="profile-photo"
                  className="block font-semibold text-gray-900"
                >
                  Profile photo
                </label>
                <p className="mt-1 text-sm text-gray-600">
                  Select a JPEG, PNG, or WebP image under 1 MB.
                </p>
                <input
                  ref={fileInput}
                  id="profile-photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                  className="sr-only"
                />
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  className="mt-4 rounded-lg border border-blue-200 bg-blue-50 px-5 py-2 font-semibold text-blue-700 hover:bg-blue-100"
                >
                  Upload Image
                </button>
                {pendingAvatar && (
                  <div className="mt-4 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => saveAvatar(pendingAvatar)}
                      disabled={saving}
                      className="rounded-lg bg-blue-600 px-5 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                    >
                      {saving ? "Saving..." : "Save photo"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPendingAvatar(null);
                        if (fileInput.current) fileInput.current.value = "";
                      }}
                      disabled={saving}
                      className="rounded-lg border border-gray-300 px-5 py-2 font-semibold text-gray-700 hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                  </div>
                )}
                {!pendingAvatar && profile.avatarData && (
                  <button
                    type="button"
                    onClick={() => saveAvatar(null)}
                    disabled={saving}
                    className="mt-4 rounded-lg border border-red-200 px-5 py-2 font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
                  >
                    {saving ? "Removing..." : "Remove photo"}
                  </button>
                )}
                {message && (
                  <p role="status" className="mt-4 text-sm text-green-700">
                    {message}
                  </p>
                )}
                {error && (
                  <p role="alert" className="mt-4 text-sm text-red-700">
                    {error}
                  </p>
                )}
              </div>
            </>
          ) : (
            error && (
              <p role="alert" className="mt-8 text-red-700">
                {error}
              </p>
            )
          )}
        </section>
      </div>
    </main>
  );
}
