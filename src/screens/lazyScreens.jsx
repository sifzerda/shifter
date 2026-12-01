// src/screens/lazyScreens.jsx

import { lazy, Suspense } from "react";
import LoadingPanel from "../components/LoadingPanel";

const PDFTools = lazy(() => import("./PDFToolsScreen"));
const Settings = lazy(() => import("./SettingsScreen"));
const Info = lazy(() => import("./InfoScreen"));

export function PDFToolsScreen(props) {
  return (
    <Suspense fallback={<LoadingPanel />}>
      <PDFTools {...props} />
    </Suspense>
  );
}

export function SettingsScreen(props) {
  return (
    <Suspense fallback={<LoadingPanel />}>
      <Settings {...props} />
    </Suspense>
  );
}

export function InfoScreen(props) {
  return (
    <Suspense fallback={<LoadingPanel />}>
      <Info {...props} />
    </Suspense>
  );
}