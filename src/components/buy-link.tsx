"use client";

import type { ReactNode } from "react";
import { track } from "@/lib/client-funnel";

export function BuyLink({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <a href="#precio" className={`button ${className}`} onClick={() => track("buy_click")}>
      {children}
    </a>
  );
}
