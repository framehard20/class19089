"use client";

import { useEffect } from "react";
import { track } from "@/lib/client-funnel";

export function TrackVisit() {
  useEffect(() => track("visit"), []);
  return null;
}
