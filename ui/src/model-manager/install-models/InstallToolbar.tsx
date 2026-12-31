import { MenuDivider, MenuItemOption, MenuOptionGroup } from "@chakra-ui/react";
import { LibraryToolbar } from "../../library/primitives";
import NsfwToggleButton from "../models-list-drawer/NsfwToggleButton";
import {
  LibSearch,
  ViewMenuGroup,
  type ModelsView,
} from "../components/LibToolbarParts";
import MoreMenu from "../../library/MoreMenu";
import { prettyCategory } from "../modelFolders";
import BaseModelPicker from "./BaseModelPicker";
import {
  MAIN_FILTER_TYPES,
  MODEL_TYPE_TO_FOLDER_MAPPING,
  OTHER_FILTER_TYPES,
  type MODEL_TYPE,
} from "./util/modelTypes";
import { useT } from "../../i18n/LanguageContext";
import type { TransKey } from "../../i18n/translations";

export const SORT_OPTIONS: { key: string; labelKey: TransKey }[] = [
  { key: "Most Downloaded", labelKey: "install.sort.mostDownloaded" },
  { key: "Highest Rated", labelKey: "install.sort.highestRated" },
  { key: "Newest", labelKey: "install.sort.newest" },
];

// Civitai `limit` accepts up to 100; we offer a small, sensible set. Standard 25.
export const PAGE_SIZE_OPTIONS = [10, 15, 25, 50];

interface InstallToolbarProps {
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  onSearch: () => void;
  modelType?: MODEL_TYPE;
  onSelectModelType: (t?: MODEL_TYPE) => void;
  sortBy: string;
  setSortBy: (v: string) => void;
  baseModel: string;
  setBaseModel: (v: string) => void;
  pageSize: number;
  setPageSize: (v: number) => void;
  view: ModelsView;
  setView: (v: ModelsView) => void;
}

const typeLabel = (type: MODEL_TYPE) =>
  prettyCategory(MODEL_TYPE_TO_FOLDER_MAPPING[type]);

/** Werkzeugzeile: Suche, Typ, Basismodell, Sortierung, NSFW, "Mehr". */
export default function InstallToolbar({
  searchQuery,
  setSearchQuery,
  onSearch,
  modelType,
  onSelectModelType,
  sortBy,
  setSortBy,
  baseModel,
  setBaseModel,
  pageSize,
  setPageSize,
  view,
  setView,
}: InstallToolbarProps) {
  const { t } = useT();
  const other =
    modelType && OTHER_FILTER_TYPES.includes(modelType) ? modelType : "";

  return (
    <LibraryToolbar>
      <LibSearch
        value={searchQuery}
        onChange={setSearchQuery}
        onEnter={onSearch}
        placeholder={t("install.search.placeholder")}
      />
      <div className="lib-chips">
        {[undefined, ...MAIN_FILTER_TYPES].map((type) => (
          <button
            type="button"
            key={type ?? "__all"}
            className={"lib-chip" + (modelType === type ? " on" : "")}
            aria-pressed={modelType === type}
            onClick={() => onSelectModelType(type)}
          >
            {type ? typeLabel(type) : t("install.categoryAll")}
          </button>
        ))}
        <select
          className={"lib-chip" + (other ? " on" : "")}
          aria-label={t("install.typeOther")}
          value={other}
          onChange={(e) => onSelectModelType(e.target.value as MODEL_TYPE)}
        >
          <option value="" disabled>
            {t("install.typeOther")}
          </option>
          {OTHER_FILTER_TYPES.map((type) => (
            <option key={type} value={type}>
              {typeLabel(type)}
            </option>
          ))}
        </select>
      </div>
      <span className="grow" />
      <BaseModelPicker value={baseModel} onChange={setBaseModel} />
      <select
        className="lib-input"
        aria-label={t("models.lib.sort")}
        value={sortBy}
        onChange={(e) => setSortBy(e.target.value)}
      >
        {SORT_OPTIONS.map((o) => (
          <option key={o.key} value={o.key}>
            {t("install.sort.label")} {t(o.labelKey)}
          </option>
        ))}
      </select>
      <NsfwToggleButton />
      <MoreMenu>
        <MenuOptionGroup
          type="radio"
          title={t("install.pageSize.label")}
          value={String(pageSize)}
          onChange={(v) => setPageSize(Number(v))}
        >
          {PAGE_SIZE_OPTIONS.map((n) => (
            <MenuItemOption key={n} value={String(n)}>
              {n}
            </MenuItemOption>
          ))}
        </MenuOptionGroup>
        <MenuDivider />
        <ViewMenuGroup value={view} onChange={setView} />
      </MoreMenu>
    </LibraryToolbar>
  );
}
