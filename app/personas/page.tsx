"use client";

import PersonasStudioApp from "../components/PersonasStudioApp";
import { useIsChatGptApp } from "../hooks";

export default function PersonasPage() {
  const isChatGptApp = useIsChatGptApp();

  return (
    <div className="min-h-screen bg-[var(--chatgpt-bg-primary)]">
      {!isChatGptApp && (
        <div className="bg-blue-50 dark:bg-blue-950 border-b border-blue-200 dark:border-blue-800 px-4 py-3">
          <div className="flex items-center gap-3 max-w-4xl mx-auto">
            <svg
              className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0"
              fill="currentColor"
              viewBox="0 0 20 20"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a.75.75 0 000 1.5h.253a.25.25 0 01.244.304l-.459 2.066A1.75 1.75 0 0010.747 15H11a.75.75 0 000-1.5h-.253a.25.25 0 01-.244-.304l.459-2.066A1.75 1.75 0 009.253 9H9z"
                clipRule="evenodd"
              />
            </svg>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-blue-900 dark:text-blue-100 font-medium">
                This app is designed to run inside ChatGPT. Some features may not work properly in standalone mode.
              </p>
            </div>
          </div>
        </div>
      )}
      
      <div className="container mx-auto px-4 py-8">
        <PersonasStudioApp />
      </div>
    </div>
  );
}