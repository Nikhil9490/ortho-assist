"use client";

import dynamic from "next/dynamic";

// The app reads localStorage and today's date, so it renders in the browser only.
const App = dynamic(() => import("./App"), {
  ssr: false,
  loading: () => <p className="p-6 text-sm text-slate-500">Loading…</p>,
});

export default function ClientOnly() {
  return <App />;
}
