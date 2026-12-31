import { useContext, useEffect, useState, type ReactNode } from "react";
import { Flex, IconButton, MenuItem, Text, Tooltip } from "@chakra-ui/react";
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
import type { Media } from "../../types/dbTypes.ts";
import { viewMediaUrl } from "../../utils.ts";
import { formatDate } from "../../utils/formatDate";
import { mediaTable, workflowsTable } from "../../db-tables/WorkspaceDB.ts";
import { GalleryContext } from "../GalleryContext.ts";
import { WorkspaceContext } from "../../WorkspaceContext.ts";
import { useDialog } from "../../components/AlertDialogProvider.tsx";
import MoreMenu from "../../library/MoreMenu";
import { useT } from "../../i18n/LanguageContext";
import { OpenWorkflowButton } from "./OpenWorkflowButton";

/** Top of the detail view: the two main actions, the star, the rest in "More". */
export function GalleryDetailActions({
  media,
  savePrompt,
}: {
  media: Media;
  savePrompt: ReactNode;
}) {
  const { t, lang } = useT();
  const [isCover, setIsCover] = useState(false);
  const { removeMedia } = useContext(GalleryContext);
  const { curFlowID } = useContext(WorkspaceContext);
  const { showDialog } = useDialog();
  const isFav = useGalleryFavorites().has(media.id);

  useEffect(() => {
    setIsCover(workflowsTable?.curWorkflow?.coverMediaPath === media.localPath);
  }, [media, curFlowID]);

  const toggleCover = async () => {
    const id = workflowsTable?.curWorkflow?.id;
    if (!id) return;
    await workflowsTable?.updateMetaInfo(id, {
      coverMediaPath: isCover ? undefined : media.localPath,
    });
    setIsCover(!isCover);
  };

  const remove = () =>
    showDialog(t("gallery.removeMediaDialog.text"), [
      { label: t("app.leave.cancel"), onClick: () => {} },
      {
        label: t("gallery.removeMediaDialog.confirm"),
        colorScheme: "red",
        onClick: async () => {
          await mediaTable?.delete(media.id);
          removeMedia(media.id);
        },
      },
    ]);

  return (
    <Flex direction={"column"} gap={1}>
      <Flex flexWrap={"wrap"} align={"center"} gap={2}>
        <OpenWorkflowButton path={media.localPath} />
        {savePrompt}
        <Tooltip label={isFav ? t("gallery.favRemove") : t("gallery.favAdd")}>
          <IconButton
            size={"sm"}
            variant={"ghost"}
            icon={isFav ? <IconStarFilled size={19} /> : <IconStar size={19} />}
            aria-label={t("gallery.favAria")}
            aria-pressed={isFav}
            color={isFav ? "var(--lib-amber)" : undefined}
            onClick={() => toggleGalleryFavorite(media.id)}
          />
        </Tooltip>
        <MoreMenu>
          <MenuItem
            as="a"
            href={viewMediaUrl(media.localPath)}
            download={media.localPath}
            icon={<IconDownload size={16} />}
          >
            {t("gallery.download")}
          </MenuItem>
          {curFlowID != null && (
            <MenuItem
              icon={
                isCover ? <IconPinFilled size={16} /> : <IconPin size={16} />
              }
              onClick={toggleCover}
            >
              {isCover ? t("gallery.removeCover") : t("gallery.setCover")}
            </MenuItem>
          )}
          <MenuItem icon={<IconTrash size={16} />} onClick={remove}>
            {t("gallery.removeFromGallery")}
          </MenuItem>
        </MoreMenu>
      </Flex>
      <Text fontSize={"xs"} color={"var(--lib-text-2)"} wordBreak={"break-all"}>
        {media.localPath}
        {!!media.createTime && ` · ${formatDate(media.createTime, lang)}`}
      </Text>
    </Flex>
  );
}
