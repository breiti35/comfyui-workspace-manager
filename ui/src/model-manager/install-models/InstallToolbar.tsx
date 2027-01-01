import { MenuDivider, MenuItemOption, MenuOptionGroup } from "@chakra-ui/react";
import { LibraryToolbar } from "../../library/primitives";
import LibSelect from "../../library/LibSelect";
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
        <LibSelect
          className={"lib-chip" + (other ? " on" : "")}
          label={t("install.typeOther")}
          placeholder={t("install.typeOther")}
          value={other}
          onChange={(v) => v && onSelectModelType(v)}
          options={OTHER_FILTER_TYPES.map((type) => ({
            value: type,
            label: typeLabel(type),
          }))}
        />
      </div>
      <span className="grow" />
      <BaseModelPicker value={baseModel} onChange={setBaseModel} />
      <LibSelect
        label={t("models.lib.sort")}
        value={sortBy}
        onChange={setSortBy}
        options={SORT_OPTIONS.map((o) => ({ value: o.key, label: t(o.labelKey) }))}
      />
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
