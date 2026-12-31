import { viewMediaUrl } from "../../utils";
import { useContext } from "react";
import { GalleryContext } from "../GalleryContext";
import {
  Box,
  Button,
  Flex,
  HStack,
  IconButton,
  Link,
  Text,
  Tooltip,
} from "@chakra-ui/react";
import {
  IconCheck,
  IconDownload,
  IconStar,
  IconStarFilled,
  IconTrash,
} from "@tabler/icons-react";
import {
  toggleGalleryFavorite,
  useGalleryFavorites,
} from "../galleryFavorites";
import { Media } from "../../types/dbTypes";
import { mediaTable } from "../../db-tables/WorkspaceDB";
import { WorkspaceContext } from "../../WorkspaceContext";
import { useDialog } from "../../components/AlertDialogProvider";
import MediaPreview from "../../components/MediaPreview";
import { useT } from "../../i18n/LanguageContext";

interface GalleryMediaItemProps {
  media: Media;
  onClickMedia: (media: Media) => void;
  onDeleted?: () => void;
}

// Rich gallery tile: image fills a rounded, house-style cell; the actions
// (Laden / Herunterladen / Entfernen) reveal on hover instead of a permanent
// button row. Click opens the detail view.
export default function GalleryMediaItem({
  media,
  onClickMedia,
  onDeleted,
}: GalleryMediaItemProps) {
  const { t } = useT();
  const { curFlowID, loadFilePath } = useContext(WorkspaceContext);
  const { showDialog } = useDialog();
  const isFav = useGalleryFavorites().has(media.id);
  const { selectMode, selectedIds, toggleSelect } = useContext(GalleryContext);
  const isSelected = selectMode && selectedIds.has(media.id);
  if (media.localPath == null || curFlowID == null) {
    return null;
  }

  const localPath = media.localPath;

  const onLoad = () =>
    showDialog(t("gallery.loadWorkflowDialog.title"), [
      {
        label: t("gallery.loadWorkflowDialog.newWorkflow"),
        onClick: () => loadFilePath(localPath),
        colorScheme: "blue",
      },
      {
        label: t("gallery.loadWorkflowDialog.overwrite"),
        onClick: () => loadFilePath(localPath, true),
        colorScheme: "red",
      },
    ]);

  const onDelete = () =>
    showDialog(t("gallery.removeMediaDialog.text"), [
      {
        label: t("gallery.removeMediaDialog.confirm"),
        colorScheme: "red",
        onClick: async () => {
          await mediaTable?.delete(media.id);
          onDeleted?.();
        },
      },
    ]);

  return (
    <Box
      role={"group"}
      position={"relative"}
      w={"100%"}
      sx={{ aspectRatio: "1 / 1" }}
      className={"lib-gal-tile"}
      cursor={"pointer"}
      outline={isSelected ? "3px solid var(--lib-amber)" : undefined}
      outlineOffset={"-3px"}
      aria-pressed={selectMode ? isSelected : undefined}
      onClick={() =>
        selectMode ? toggleSelect(media.id) : onClickMedia(media)
      }
    >
      <MediaPreview
        mediaLocalPath={localPath}
        size={0}
        fill
        objectFit={"cover"}
        hideBrokenImage
        onBrokenLink={() => {
          mediaTable?.delete(media.id);
          onDeleted?.();
        }}
      />

      {selectMode && (
        <Flex
          position={"absolute"}
          top={2}
          left={2}
          w={"22px"}
          h={"22px"}
          align={"center"}
          justify={"center"}
          borderRadius={"full"}
          border={"2px solid white"}
          bg={isSelected ? "var(--lib-amber)" : "blackAlpha.500"}
          color={"var(--lib-on-amber)"}
          pointerEvents={"none"}
        >
          {isSelected && <IconCheck size={14} stroke={3} />}
        </Flex>
      )}

      {/* Aktionen oben rechts, erscheinen beim Hover */}
      <HStack
        display={selectMode ? "none" : undefined}
        position={"absolute"}
        top={2}
        right={2}
        gap={1}
        opacity={0}
        _groupHover={{ opacity: 1 }}
        transition={"opacity 0.12s"}
        onClick={(e) => e.stopPropagation()}
      >
        <Tooltip label={isFav ? t("gallery.favRemove") : t("gallery.favAdd")}>
          <IconButton
            aria-label={t("gallery.favAria")}
            aria-pressed={isFav}
            size={"sm"}
            icon={isFav ? <IconStarFilled size={16} /> : <IconStar size={16} />}
            bg={"blackAlpha.600"}
            color={isFav ? "var(--lib-amber)" : "whiteAlpha.900"}
            _hover={{ bg: "blackAlpha.800", color: "white" }}
            onClick={() => toggleGalleryFavorite(media.id)}
          />
        </Tooltip>
        <Tooltip label={t("gallery.download")}>
          <Link
            href={viewMediaUrl(localPath)}
            download={localPath}
          >
            <IconButton
              aria-label={t("gallery.download")}
              size={"sm"}
              icon={<IconDownload size={16} />}
              bg={"blackAlpha.600"}
              color={"whiteAlpha.900"}
              _hover={{ bg: "blackAlpha.800", color: "white" }}
            />
          </Link>
        </Tooltip>
        <Tooltip label={t("gallery.removeFromGallery")}>
          <IconButton
            aria-label={t("gallery.removeFromGallery")}
            size={"sm"}
            icon={<IconTrash size={16} />}
            bg={"rgba(245, 101, 101, 0.5)"}
            color={"white"}
            _hover={{ bg: "rgba(245, 101, 101, 0.85)" }}
            onClick={onDelete}
          />
        </Tooltip>
      </HStack>

      {/* Dateiname + „Laden" unten, auf Hover */}
      <Flex
        display={selectMode ? "none" : undefined}
        position={"absolute"}
        bottom={0}
        left={0}
        right={0}
        direction={"column"}
        gap={1}
        p={2}
        bgGradient={"linear(to-t, blackAlpha.800, transparent)"}
        opacity={0}
        _groupHover={{ opacity: 1 }}
        transition={"opacity 0.12s"}
      >
        <Tooltip label={localPath}>
          <Text color={"white"} fontSize={"xs"} noOfLines={1}>
            {localPath}
          </Text>
        </Tooltip>
        <Button
          alignSelf={"flex-start"}
          size={"xs"}
          bg={"var(--lib-amber)"}
          color={"var(--lib-on-amber)"}
          _hover={{ bg: "var(--lib-amber)" }}
          onClick={(e) => {
            e.stopPropagation();
            onLoad();
          }}
        >
          {t("gallery.load")}
        </Button>
      </Flex>
    </Box>
  );
}
