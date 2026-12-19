import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { fetchAvailableNutritionists } from "../Services/nutrenistService";
import { FaArrowLeft, FaStar } from "react-icons/fa";

export default function NutritionistProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [nutritionist, setNutritionist] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadNutritionist = async () => {
      try {
        const response = await fetchAvailableNutritionists();
        if (!active) return;
        const profile = response.data.find(
          (item) => String(item.id) === String(id),
        );
        if (!profile) {
          setError("This nutritionist profile could not be found.");
          return;
        }
        setNutritionist(profile);
      } catch (requestError) {
        console.error("Failed to load nutritionist profile:", requestError);
        if (active) {
          setError(
            requestError.response?.data?.message ||
              "Unable to load this nutritionist profile.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadNutritionist();
    return () => {
      active = false;
    };
  }, [id]);

  const phone = nutritionist?.phone;
  const maskedPhone =
    phone && phone.length > 6
      ? `${phone.slice(0, 3)}****${phone.slice(-3)}`
      : "Contact through the app";

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-green-50 px-4 py-10">
      <div className="mx-auto max-w-3xl">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mb-6 inline-flex items-center gap-2 font-semibold text-blue-700 hover:text-blue-900"
        >
          <FaArrowLeft /> Back
        </button>

        {loading ? (
          <div className="rounded-2xl bg-white p-8 text-gray-600 shadow-lg">
            Loading nutritionist profile...
          </div>
        ) : error ? (
          <div role="alert" className="rounded-2xl bg-white p-8 text-red-700 shadow-lg">
            {error}
          </div>
        ) : (
          <section className="rounded-3xl border border-gray-100 bg-white p-8 shadow-xl">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-green-500 text-4xl text-white">
                🩺
              </div>
              <div className="flex-1">
                <h1 className="text-3xl font-bold text-gray-900">
                  {nutritionist.name}
                </h1>
                <p className="mt-1 text-lg text-gray-600">
                  {nutritionist.degree || "Nutritionist"}
                </p>
                {nutritionist.specialization && (
                  <p className="mt-2 text-gray-700">
                    <strong>Specialization:</strong>{" "}
                    {nutritionist.specialization}
                  </p>
                )}
                <div className="mt-3 flex items-center gap-2">
                  <span className="flex text-yellow-500" aria-label={`${nutritionist.averageRating} out of 5 stars`}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <FaStar
                        key={star}
                        className={
                          star <= Math.round(nutritionist.averageRating)
                            ? "text-yellow-500"
                            : "text-gray-300"
                        }
                      />
                    ))}
                  </span>
                  <span className="text-sm text-gray-600">
                    {nutritionist.averageRating} ({nutritionist.totalRatings}{" "}
                    ratings)
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-8 grid gap-5 border-t border-gray-100 pt-6 sm:grid-cols-2">
              <div>
                <h2 className="font-semibold text-gray-900">Contact</h2>
                <p className="mt-1 text-gray-600">{maskedPhone}</p>
              </div>
              <div>
                <h2 className="font-semibold text-gray-900">
                  Preferred contact methods
                </h2>
                <p className="mt-1 capitalize text-gray-600">
                  {nutritionist.contactPreference?.join(", ") || "Not specified"}
                </p>
              </div>
              {nutritionist.joinedAt && (
                <div>
                  <h2 className="font-semibold text-gray-900">Member since</h2>
                  <p className="mt-1 text-gray-600">
                    {new Date(nutritionist.joinedAt).toLocaleDateString()}
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => navigate("/nutritionist-directory")}
              className="mt-8 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700"
            >
              Contact a Nutritionist
            </button>
          </section>
        )}
      </div>
    </main>
  );
}
