import { useContext } from "react";
import { useToast } from "@chakra-ui/react";
import { useT } from "../i18n/LanguageContext";
import { LibraryContext } from "../library/libraryContext";
import { insertModel, loaderNodeType } from "./insertModel";
import type { ModelsListRespItem } from "./types";

/**
 * The "insert into workflow" action. The unsaved mark follows from the click
 * itself (AppIsDirtyEventListener), which also leaves locked workflows alone.
 */
export function useInsertModel() {
  const toast = useToast();
  const { t } = useT();
  const { docked, closeAll } = useContext(LibraryContext);
  return (model: ModelsListRespItem) => {
    const result = insertModel(
      model.model_type,
      model.model_name + model.model_extension,
    );
    if (result === "missing") {
      toast({
        title: t("models.insert.missingNode").replace(
          "{node}",
          loaderNodeType(model.model_type) ?? "",
        ),
        status: "warning",
        duration: 5000,
        isClosable: true,
      });
      return;
    }
    // The window covers the canvas; docked it is beside it. closeAll: a window
    // opened from the dock leads back there.
    if (!docked) closeAll();
  };
}
