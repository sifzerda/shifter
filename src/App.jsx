
// src/App.jsx

import { useEffect, useState } from "react";
import { ShieldCheck, HardDrive } from "lucide-react";

import Sidebar from "./components/Sidebar";
import ConverterScreen from "./screens/ConverterScreen";
import { PDFToolsScreen, SettingsScreen, InfoScreen } from "./screens/lazyScreens";
import usePDFAutosave from "./hooks/usePDFAutosave";

export default function App() {
  const recoveryStatus = usePDFAutosave();
  const [screen, setScreen] = useState("converter");
  const [version, setVersion] = useState("0.1.0");

  useEffect(() => {
    window.electronAPI?.getVersion()
      .then(setVersion)
      .catch(console.error);
  }, []);

  return (
    <div className="flex h-screen flex-col bg-app">

      <div className="flex min-h-0 flex-1">

        <Sidebar
          screen={screen}
          setScreen={setScreen}
          version={version}
        />

        <main className="min-h-0 min-w-0 flex-1 overflow-hidden">

          {screen === "converter" && (
            <div className="h-full overflow-y-auto">
              <ConverterScreen />
            </div>
          )}

          {screen === "pdf-tools" && (
            <div className="h-full min-h-0 overflow-y-auto">
              <PDFToolsScreen />
            </div>
          )}

          {screen === "settings" && (
            <div className="h-full overflow-y-auto">
              <SettingsScreen />
            </div>
          )}

          {screen === "info" && (
            <div className="h-full overflow-y-auto">
              <InfoScreen version={version} />
            </div>
          )}

        </main>

      </div>

      <footer className="flex items-center justify-between border-t border-border bg-panel px-4 py-2 text-xs text-zinc-500">

        <div className="flex items-center gap-2">
          <ShieldCheck size={14} className="text-emerald-400" />
          Offline desktop application
        </div>

        <div className="flex items-center gap-2">
          <HardDrive size={14} />

          <span title={recoveryStatus}>
            {recoveryStatus || "Ready"}
          </span>
        </div>

      </footer>

    </div>
  );
}