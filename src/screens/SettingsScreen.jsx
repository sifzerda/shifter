// src/screens/SettingsScreen.jsx

import { Settings, ShieldCheck } from "lucide-react";

export default function SettingsScreen() {
  return (
    <div className="space-y-6 p-8">

      <header className="flex items-center gap-4">

        <Settings size={30} className="text-indigo-400" />

        <div>
          <h1 className="text-2xl font-bold">Settings</h1>

          <p className="mt-1 text-sm text-zinc-400">
            Manage application preferences.
          </p>
        </div>

      </header>

      <section className="rounded-xl border border-border bg-panel p-5">

        <h2 className="mb-4 font-semibold">
          Privacy
        </h2>

        <div className="flex items-start gap-3">

          <ShieldCheck
            size={22}
            className="text-emerald-400"
          />

          <div>
            <p className="text-sm font-medium">
              Local processing
            </p>

            <p className="mt-1 text-sm text-zinc-400">
              Files are processed on your computer.
              No files are uploaded to a remote server.
            </p>
          </div>

        </div>

      </section>

    </div>
  );
}