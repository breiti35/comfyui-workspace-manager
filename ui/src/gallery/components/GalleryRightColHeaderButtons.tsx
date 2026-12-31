import { MetaData } from "../utils.ts";
import { Media } from "../../types/dbTypes.ts";
import {
  Button,
  Flex,
  IconButton,
  Link,
  Text,
  Tooltip,
} from "@chakra-ui/react";
import {
  IconDownload,
  IconPin,
  IconPinFilled,
  IconStar,
  IconStarFilled,
  IconTrash,
} from "@tabler/icons-react";
import {
  toggleGalleryFavorite,
  useGalleryFavorites,
} from "../galleryFavorites";
import { viewMediaUrl } from "../../utils.ts";
import { formatDate } from "../../utils/formatDate";
import { mediaTable, workflowsTable } from "../../db-tables/WorkspaceDB.ts";
import { useContext, useEffect, useState } from "react";
import { GalleryContext } from "../GalleryContext.ts";
import { WorkspaceContext } from "../../WorkspaceContext.ts";
import { useDialog } from "../../components/AlertDialogProvider.tsx";
import { useT } from "../../i18n/LanguageContext";

export type MediaWithMetaData = Media & {
  metaData?: MetaData;
};
export const GalleryRightColHeaderButtons = ({
  media,
}: {
  media?: MediaWithMetaData;
}) => {
  const { t, lang } = useT();
  const [isCover, setIsCover] = useState(false);
  const { removeMedia } = useContext(GalleryContext);
  const { loadFilePath } = useContext(WorkspaceContext);
  const { showDialog } = useDialog();
  const favorites = useGalleryFavorites();

  useEffect(() => {
    setIsCover(
      media?.localPath != null &&
        workflowsTable?.curWorkflow?.coverMediaPath === media?.localPath,
    );
  }, [media]);
  if (!media) return null;
  return (
    <Flex flexWrap={"wrap"} gap={3}>
      <Flex alignItems={"center"} gap={2}>
        {media.localPath && (
          <>
            <Text noOfLines={1}>{media?.localPath}</Text>
            <Tooltip label={t("gallery.download")}>
              <Link
                href={viewMediaUrl(media?.localPath ?? "")}
                download={media?.localPath}
              >
                <IconButton
                  size={"sm"}
                  icon={<IconDownload size={19} />}
                  aria-label={t("gallery.download")}
                />
              </Link>
            </Tooltip>
          </>
        )}
      </Flex>
      <Flex gap={1} alignItems={"center"} color={"GrayText"}>
        {!!media?.createTime && (
          <Text>{formatDate(media?.createTime, lang)}</Text>
        )}
      </Flex>

      <Tooltip
        label={
          favorites.has(media.id) ? t("gallery.favRemove") : t("gallery.favAdd")
        }
      >
        <IconButton
          size={"sm"}
          variant={"ghost"}
          icon={
            favorites.has(media.id) ? (
              <IconStarFilled size={19} />
            ) : (
              <IconStar size={19} />
            )
          }
          aria-label={t("gallery.favAria")}
          aria-pressed={favorites.has(media.id)}
          color={favorites.has(media.id) ? "var(--lib-amber)" : undefined}
          onClick={() => toggleGalleryFavorite(media.id)}
        />
      </Tooltip>
      <Tooltip label={t("gallery.removeFromGallery")}>
        <IconButton
          size={"sm"}
          variant={"ghost"}
          icon={<IconTrash size={19} />}
          aria-label={t("gallery.removeFromGallery")}
          colorScheme="red"
          onClick={() =>
            showDialog(t("gallery.removeMediaDialog.text"), [
              {
                label: t("gallery.removeMediaDialog.confirm"),
                colorScheme: "red",
                onClick: async () => {
                  await mediaTable?.delete(media.id);
                  removeMedia(media.id);
                },
              },
            ])
          }
        />
      </Tooltip>
      {workflowsTable?.curWorkflow?.id && (
        <Tooltip label={t("gallery.setCover")}>
          <IconButton
            size={"sm"}
            variant={"ghost"}
            icon={isCover ? <IconPinFilled size={19} /> : <IconPin size={19} />}
            aria-label={t("gallery.setCover")}
            onClick={async () => {
              await workflowsTable?.updateMetaInfo(
                workflowsTable!.curWorkflow!.id,
                {
                  coverMediaPath: isCover ? undefined : media.localPath,
                },
              );
              setIsCover(!isCover);
            }}
          />
        </Tooltip>
      )}
      <Button
        onClick={() =>
          showDialog(t("gallery.loadWorkflowDialog.title"), [
            {
              label: t("gallery.loadWorkflowDialog.newWorkflow"),
              onClick: () => {
                loadFilePath(media.localPath);
              },
              colorScheme: "blue",
            },
            {
              label: t("gallery.loadWorkflowDialog.overwrite"),
              onClick: () => loadFilePath(media.localPath, true),
              colorScheme: "red",
            },
          ])
        }
        size={"sm"}
      >
        {t("gallery.load")}
      </Button>
    </Flex>
  );
};
