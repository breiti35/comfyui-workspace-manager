import { viewMediaUrl } from "../../utils";
import { Media } from "../../types/dbTypes.ts";
import { useContext, useLayoutEffect, useRef } from "react";
import { Box, Flex } from "@chakra-ui/react";
import Carousel from "../../components/Carousel/Carousel.tsx";
import MediaPreview from "../../components/MediaPreview.tsx";
import { mediaTable } from "../../db-tables/WorkspaceDB.ts";
import { GalleryContext } from "../GalleryContext.ts";
import MetadataForm from "./MetaBox/MetadataForm.tsx";
import { GalleryDetailActions } from "./GalleryDetailActions.tsx";

interface MetaDataInfoProps {
  mediaList: Media[];
}
const STRIP_IMAGE_SIZE = 72;
/** images loaded to each side of the shown one */
const STRIP_REACH = 20;

/** One row of neighbouring images, the shown one marked and kept in view. */
function NeighbourStrip({ mediaList }: MetaDataInfoProps) {
  const { curMedia, setCurMedia } = useContext(GalleryContext);
  const stripRef = useRef<HTMLDivElement>(null);
  const index = mediaList.findIndex((m) => m.id === curMedia?.id);
  const start = Math.max(0, index - STRIP_REACH);

  // Scroll the strip only: scrollIntoView would move the page as well.
  useLayoutEffect(() => {
    const strip = stripRef.current;
    const cur = strip?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!strip || !cur) return;
    strip.scrollLeft =
      cur.offsetLeft - (strip.clientWidth - cur.offsetWidth) / 2;
  }, [curMedia?.id, mediaList.length]);

  return (
    <Flex
      ref={stripRef}
      position={"relative"}
      overflowX={"auto"}
      gap={1}
      pb={1}
    >
      {mediaList.slice(start, index + STRIP_REACH + 1).map((media) => (
        <Box
          as={"button"}
          type={"button"}
          key={media.id}
          flex={"none"}
          p={"2px"}
          borderRadius={"4px"}
          border={"2px solid"}
          borderColor={
            curMedia?.id === media.id ? "var(--lib-amber)" : "transparent"
          }
          aria-current={curMedia?.id === media.id}
          aria-label={media.localPath}
          onClick={() => setCurMedia(media)}
        >
          <MediaPreview
            mediaLocalPath={media.localPath}
            size={STRIP_IMAGE_SIZE}
            objectFit="contain"
            hideBrokenImage
            onBrokenLink={() => {
              mediaTable?.delete(media.id);
            }}
          />
        </Box>
      ))}
    </Flex>
  );
}

export function GalleryCarouselImageViewer({ mediaList }: MetaDataInfoProps) {
  const { curMedia, setCurMedia } = useContext(GalleryContext);
  if (!curMedia) return null;

  return (
    <MetadataForm
      media={curMedia}
      layout={(savePrompt, params) => (
        <Flex direction={"column"} gap={3}>
          <GalleryDetailActions media={curMedia} savePrompt={savePrompt} />
          {/* side by side, one below the other in the narrow docked bar */}
          <Flex wrap={"wrap"} gap={3} align={"flex-start"}>
            <Flex direction={"column"} gap={2} flex={"1 1 360px"} minW={0}>
              <Box h={"56vh"}>
                <Carousel
                  media={mediaList.map((v) => ({
                    id: v.id,
                    imageUrl: viewMediaUrl(v.localPath),
                  }))}
                  currentNum={mediaList.findIndex((p) => p.id === curMedia.id)}
                  setMediaAct={(newMedia) =>
                    setCurMedia(
                      mediaList.find((v) => v.id === newMedia.id) ?? null,
                    )
                  }
                />
              </Box>
              <NeighbourStrip mediaList={mediaList} />
            </Flex>
            <Box flex={"1 1 280px"} minW={0}>
              {params}
            </Box>
          </Flex>
        </Flex>
      )}
    />
  );
}
