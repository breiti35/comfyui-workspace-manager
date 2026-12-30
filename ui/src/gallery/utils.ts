import {
  getPngMetadata,
  getVideoMetadata,
  getWebpMetadata,
  isVideoName,
} from "../utils/mediaMetadataUtils.ts";
import type { FC } from "react";
import type { Media } from "../types/dbTypes.ts";

export type MetaData<T = any> = { prompt: T; workflow: T };

export type MetaBoxTypeCom = FC<{ metaData: MetaData; media: Media }>;

export function getMetadataFromUrl(url: string) {
  const extension = url.split(".").pop();
  return fetch(url)
    .then((response) => {
      if (!response.ok) {
        throw new Error("Network response was not ok");
      }
      return response.blob();
    })
    .then(async (blob) => {
      const fileName = url.split("/").pop() ?? "";
      const fileObj = new File([blob], fileName);
      const raw = (await (isVideoName(url)
        ? getVideoMetadata(fileObj)
        : extension === "webp"
          ? getWebpMetadata(fileObj)
          : getPngMetadata(fileObj))) as Partial<MetaData> | undefined;
      return {
        prompt: parseMetaJson(raw?.prompt),
        workflow: parseMetaJson(raw?.workflow),
      } as MetaData;
    });
}

/**
 * Embedded metadata is a JSON string in PNG/WebP and, depending on the node,
 * a string or an object in videos. ComfyUI writes bare NaN, which is not
 * valid JSON. Undefined when missing or unreadable.
 */
export function parseMetaJson(value: unknown): unknown {
  if (typeof value !== "string") return value ?? undefined;
  try {
    return JSON.parse(value);
  } catch {
    try {
      return JSON.parse(value.replace(/\bNaN\b/g, "null"));
    } catch {
      return undefined;
    }
  }
}

export function clipboard(text: string) {
  navigator.clipboard
    .writeText(text)
    .then(function () {})
    .catch(function (err) {
      console.error("Unable to copy to clipboard: ", err);
    });
}

export function getNodesInfo() {
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-expect-error
  return LiteGraph.registered_node_types;
}
