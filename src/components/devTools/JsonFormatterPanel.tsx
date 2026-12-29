"use client";

import { JSON_FORMATTER_TOOL } from "@/services/devTools/jsonFormatterTool";
import { TransformToolPanel } from "./TransformToolPanel";

export function JsonFormatterPanel() {
  return <TransformToolPanel tool={JSON_FORMATTER_TOOL} />;
}
