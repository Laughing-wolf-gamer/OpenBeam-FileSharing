import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Home } from "lucide-react";

export const NotFoundPage = () => {
    const navigate = useNavigate();

    return (
        <div className="min-h-[70vh] flex items-center justify-center px-4">
            <div className="max-w-2xl w-full text-center bg-white dark:bg-gray-800 rounded-xl shadow p-8">
                <h1 className="text-6xl font-extrabold text-gray-900 dark:text-white mb-2">404</h1>
                <p className="text-xl text-gray-600 dark:text-gray-300 mb-6">Page not found</p>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
                    The page you are looking for does not exist or has been moved.
                </p>

                <div className="flex items-center justify-center gap-3">
                    <button
                        onClick={() => navigate(-1)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-700 text-sm bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        <span>Go back</span>
                    </button>

                    <Link
                        to="/"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm hover:bg-indigo-700"
                    >
                        <Home className="h-4 w-4" />
                        <span>Go home</span>
                    </Link>
                </div>
            </div>
        </div>
    );
};