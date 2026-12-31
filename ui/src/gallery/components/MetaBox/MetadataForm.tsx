import { getMetadataFromUrl } from "../../utils.ts";
import { viewMediaUrl } from "../../../utils.ts";
import { Media } from "../../../types/dbTypes.ts";
import { useEffect, useState, type ComponentProps } from "react";
import {
  calcInputListRecursive,
  ImagePrompt,
  PromptNodeInputItem,
} from "./utils.ts";
import { app } from "../../../utils/comfyapp.ts";
import GalleryParams from "../GalleryParams.tsx";

// Loads an image's generation parameters (from its embedded metadata, or the
// live graph when no image is selected) and renders them read-only.
export default function MetadataForm({
  media,
  layout,
}: {
  media: Media | null;
  layout?: ComponentProps<typeof GalleryParams>["layout"];
}) {
  const [calcInputList, setCalcInputList] = useState<PromptNodeInputItem[]>([]);
  const [imagePrompt, setImagePrompt] = useState<ImagePrompt>();

  useEffect(() => {
    // Clear first: a file without readable metadata must not keep showing the
    // previous image's prompt, and a late answer must not replace a newer one.
    let cancelled = false;
    setImagePrompt(undefined);
    const load: Promise<ImagePrompt | undefined> = media
      ? getMetadataFromUrl(viewMediaUrl(media.localPath)).then((d) => d.prompt)
      : app
          .graphToPrompt(app.graph)
          .then((d: { output: any; workflow: any }) => d.output);
    load
      .then((prompt) => {
        if (!cancelled) setImagePrompt(prompt);
      })
      .catch((e) => console.warn("No readable generation data:", e));
    return () => {
      cancelled = true;
    };
  }, [media]);

  useEffect(() => {
    if (!imagePrompt) {
      setCalcInputList([]);
      return;
    }
    setCalcInputList(calcInputListRecursive(imagePrompt));
  }, [imagePrompt]);

  return (
    <GalleryParams inputList={calcInputList} media={media} layout={layout} />
  );
}
