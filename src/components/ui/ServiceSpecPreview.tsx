"use client";

import React from "react";
import { Clock, ShieldCheck, Layers, Sparkles } from "lucide-react";
import { formatCountLabel, formatServiceOptionLabel } from "@/lib/utils";

type ServiceSpecPreviewProps =
  | {
      serviceType: "pvc_card";
      documentType: string;
      copies: number;
    }
  | {
      serviceType: "document_print";
      paperSize: string;
      printMode: "bw" | "color";
      sides: "single" | "double";
      pageCount: number;
      copies: number;
      includeLamination: boolean;
    }
  | {
      serviceType: "photo_print";
      photoSize: string;
      photoFinish: "glossy" | "matte";
      copies: number;
    }
  | {
      serviceType: "lamination";
      laminationSize: string;
      sheets: number;
      copies: number;
    };

/**
 * Code-rendered live physical spec preview & estimated counter ready-time card
 * for custom printing and lamination configurator pages.
 */
export default function ServiceSpecPreview(props: ServiceSpecPreviewProps) {
  const readyEta =
    props.serviceType === "document_print"
      ? props.pageCount * props.copies > 50
        ? "Ready in 45–60 mins"
        : "Ready in 10–25 mins"
      : props.serviceType === "lamination"
      ? "Ready in 10–20 mins"
      : "Ready in 15–30 mins";

  return (
    <div className="surface-card p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          Live Print Spec Preview
        </span>
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60 whitespace-nowrap">
          <Clock className="w-3 h-3 shrink-0" />
          {readyEta}
        </span>
      </div>

      {/* Physical Spec Canvas */}
      <div className="rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-4 flex items-center justify-center min-h-[140px]">
        {props.serviceType === "pvc_card" && (
          <div className="w-full max-w-[230px] aspect-[1.586/1] rounded-xl bg-gradient-to-br from-slate-800 via-slate-900 to-blue-950 text-white p-3.5 shadow-md border border-slate-700 flex flex-col justify-between">
            <div className="flex items-center justify-between text-[10px]">
              <span className="font-bold tracking-wide text-blue-300 uppercase">
                ISO CR80 · 0.76mm
              </span>
              <span className="px-1.5 py-0.5 rounded bg-white/10 font-mono">
                ×{props.copies}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-9 rounded bg-white/15 border border-white/20 shrink-0 flex items-center justify-center text-[9px] text-slate-300">
                PHOTO
              </div>
              <div className="min-w-0 space-y-1 flex-1">
                <p className="text-xs font-bold truncate">
                  {formatServiceOptionLabel(props.documentType)}
                </p>
                <div className="h-1.5 w-3/4 rounded-full bg-white/20" />
                <div className="h-1.5 w-1/2 rounded-full bg-white/15" />
              </div>
            </div>
            <div className="flex items-center justify-between text-[9px] text-emerald-300 font-semibold">
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" /> Waterproof PVC
              </span>
              <span className="text-slate-300 font-mono">Thermal Gloss</span>
            </div>
          </div>
        )}

        {props.serviceType === "document_print" && (
          <div className="flex items-center gap-4 w-full justify-center">
            <div className="relative">
              {props.sides === "double" && (
                <div
                  className="absolute top-1.5 left-1.5 w-24 h-32 rounded-lg bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700"
                  aria-hidden="true"
                />
              )}
              <div
                className={`relative w-24 h-32 rounded-lg bg-white dark:bg-slate-900 p-2.5 flex flex-col justify-between shadow-sm border ${
                  props.includeLamination
                    ? "border-2 border-purple-500 ring-2 ring-purple-500/20"
                    : "border-slate-300 dark:border-slate-700"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-bold font-mono text-slate-500 dark:text-slate-400">
                    {props.paperSize}
                  </span>
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      props.printMode === "color"
                        ? "bg-gradient-to-tr from-blue-600 via-rose-500 to-amber-400"
                        : "bg-slate-800 dark:bg-slate-200"
                    }`}
                    title={props.printMode === "color" ? "Full Colour" : "Black & White"}
                  />
                </div>
                <div className="space-y-1.5">
                  <div
                    className={`h-2 w-full rounded ${
                      props.printMode === "color"
                        ? "bg-blue-500/25"
                        : "bg-slate-200 dark:bg-slate-700"
                    }`}
                  />
                  <div className="h-1.5 w-5/6 rounded bg-slate-200 dark:bg-slate-700" />
                  <div className="h-1.5 w-2/3 rounded bg-slate-200 dark:bg-slate-700" />
                  <div className="h-1.5 w-4/5 rounded bg-slate-200 dark:bg-slate-700" />
                </div>
                <div className="text-[9px] font-semibold text-slate-500 dark:text-slate-400 flex items-center justify-between">
                  <span>{props.sides === "double" ? "Duplex" : "Single"}</span>
                  {props.includeLamination && (
                    <Layers className="w-3 h-3 text-purple-600 dark:text-purple-400" />
                  )}
                </div>
              </div>
            </div>

            <div className="text-xs space-y-1 text-slate-600 dark:text-slate-300">
              <p className="font-bold text-slate-900 dark:text-white">
                {props.paperSize} · {props.printMode === "color" ? "Full Colour" : "Crisp B&W"}
              </p>
              <p>{props.sides === "double" ? "Front & Back (2-sided)" : "One Side per Sheet"}</p>
              <p className="font-mono text-[11px]">
                {formatCountLabel(props.pageCount * props.copies, "total impression")}
              </p>
              {props.includeLamination && (
                <p className="text-[11px] font-semibold text-purple-700 dark:text-purple-300">
                  + Heat-Sealed Gloss Lamination
                </p>
              )}
            </div>
          </div>
        )}

        {props.serviceType === "photo_print" && (
          <div className="flex items-center gap-4 w-full justify-center">
            <div
              className={`relative w-24 h-28 rounded-lg border p-2 flex flex-col justify-between shadow-sm ${
                props.photoFinish === "glossy"
                  ? "bg-gradient-to-tr from-white via-slate-50 to-sky-50 dark:from-slate-800 dark:via-slate-800 dark:to-slate-700 border-rose-300 dark:border-rose-700"
                  : "bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-600"
              }`}
            >
              <div className="flex-1 rounded bg-slate-200/80 dark:bg-slate-900/70 flex items-center justify-center text-[10px] font-bold text-slate-500 dark:text-slate-400 text-center px-1">
                {formatServiceOptionLabel(props.photoSize)}
              </div>
              <div className="pt-1.5 flex items-center justify-between text-[9px] font-semibold text-slate-500 dark:text-slate-400">
                <span>210 GSM</span>
                <span>{props.photoFinish === "glossy" ? "Gloss" : "Matte"}</span>
              </div>
            </div>
            <div className="text-xs space-y-1 text-slate-600 dark:text-slate-300">
              <p className="font-bold text-slate-900 dark:text-white">
                {formatServiceOptionLabel(props.photoSize)}
              </p>
              <p>{formatServiceOptionLabel(props.photoFinish)} Paper</p>
              <p className="font-mono text-[11px]">
                {formatCountLabel(props.copies, "print set")}
              </p>
            </div>
          </div>
        )}

        {props.serviceType === "lamination" && (
          <div className="flex items-center gap-4 w-full justify-center">
            <div className="w-24 h-32 rounded-xl border-2 border-purple-400/80 dark:border-purple-600/80 bg-purple-50/40 dark:bg-purple-950/30 p-2 flex flex-col justify-between shadow-inner">
              <div className="flex-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2 flex flex-col justify-between">
                <div className="h-1.5 w-2/3 rounded bg-slate-300 dark:bg-slate-700" />
                <div className="h-1.5 w-full rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-1.5 w-4/5 rounded bg-slate-200 dark:bg-slate-800" />
                <span className="text-[8px] font-bold text-purple-600 dark:text-purple-400 uppercase tracking-wider">
                  Sealed Edge
                </span>
              </div>
            </div>
            <div className="text-xs space-y-1 text-slate-600 dark:text-slate-300">
              <p className="font-bold text-slate-900 dark:text-white">
                {formatServiceOptionLabel(props.laminationSize)}
              </p>
              <p>Moisture-proof hot-roll seal</p>
              <p className="font-mono text-[11px]">
                {formatCountLabel(props.sheets * props.copies, "laminated pouch", "laminated pouches")}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
