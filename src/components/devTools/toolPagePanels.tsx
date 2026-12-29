"use client";

import dynamic from "next/dynamic";
import { SkeletonText } from "@/components/ui/skeleton";

// Client only: these show the visitor's own clock and settings, which the server can't know.
// Each one is its own download, so a tool page never loads the other tools.
const loading = () => <SkeletonText lines={8} className="min-h-72" />;

export const JsonFormatterTool = dynamic(() => import("./JsonFormatterPanel").then((m) => m.JsonFormatterPanel), { ssr: false, loading });
export const RegexTesterTool = dynamic(() => import("./RegexTesterPanel").then((m) => m.RegexTesterPanel), { ssr: false, loading });
export const JwtTool = dynamic(() => import("./JwtPanel").then((m) => m.JwtPanel), { ssr: false, loading });
export const CurlConverterTool = dynamic(() => import("./CurlConverterPanel").then((m) => m.CurlConverterPanel), { ssr: false, loading });
export const CronHelperTool = dynamic(() => import("./CronHelperPanel").then((m) => m.CronHelperPanel), { ssr: false, loading });
export const DiffTool = dynamic(
  () => import("@/components/editor/ScratchDiffView").then((m) => m.ScratchDiffView),
  { ssr: false, loading },
);
