import { MenuDivider, MenuItem } from "@chakra-ui/react";
import { IconRefresh, IconStar, IconStarFilled } from "@tabler/icons-react";
import { LibraryToolbar } from "../../library/primitives";
import NsfwToggleButton from "./NsfwToggleButton";
import {
  LibSearch,
  ViewMenuGroup,
  type ModelsView,
} from "../components/LibToolbarParts";
import MoreMenu from "../../library/MoreMenu";
import { prettyCategory } from "../modelFolders";
import { useT } from "../../i18n/LanguageContext";
import type { TransKey } from "../../i18n/translations";

interface Props {
  categories: string[];
  /** model count per category key */
  counts: Record<string, number>;
  total: number;
  /** "" = all categories */
  selectedModel: string;
  onSelectModel: (m: string) => void;
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  baseModels: string[];
  baseFilter: string;
  setBaseFilter: (v: string) => void;
  sortBy: string;
  setSortBy: (v: string) => void;
  favoritesOnly: boolean;
  setFavoritesOnly: (b: boolean) => void;
  view: ModelsView;
  setView: (v: ModelsView) => void;
  onRefresh: () => void;
}

function getSortOptions(
  t: (key: TransKey) => string,
): { value: string; label: string }[] {
  return [
    { value: "az", label: t("models.toolbar.sortAZ") },
    { value: "za", label: t("models.toolbar.sortZA") },
    { value: "newest", label: t("models.toolbar.sortNewest") },
    { value: "oldest", label: t("models.toolbar.sortOldest") },
  ];
}

/** Werkzeugzeile: Suche, Typ, Basismodell, Sortierung, Favoriten, NSFW, "Mehr". */
export default function ModelsPanelToolbar({
  categories,
  counts,
  total,
  selectedModel,
  onSelectModel,
  searchQuery,
  setSearchQuery,
  baseModels,
  baseFilter,
  setBaseFilter,
  sortBy,
  setSortBy,
  favoritesOnly,
  setFavoritesOnly,
  view,
  setView,
  onRefresh,
}: Props) {
  const { t } = useT();
  const sortOptions = getSortOptions(t);
  // Search hits come ordered by how well they match, not by the sort choice.
  const searching = searchQuery.trim() !== "";

  return (
    <LibraryToolbar>
      <LibSearch
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder={t("models.toolbar.searchPlaceholder")}
      />
      <div className="lib-chips">
        <button
          type="button"
          className={"lib-chip" + (selectedModel === "" ? " on" : "")}
          aria-pressed={selectedModel === ""}
          onClick={() => onSelectModel("")}
        >
          {t("models.lib.all")} {total}
        </button>
        {categories.map((c) => (
          <button
            type="button"
            key={c}
            className={"lib-chip" + (selectedModel === c ? " on" : "")}
            aria-pressed={selectedModel === c}
            onClick={() => onSelectModel(c)}
          >
            {prettyCategory(c)} {counts[c] ?? 0}
          </button>
        ))}
      </div>
      <span className="grow" />
      <select
        className="lib-input"
        aria-label={t("models.lib.baseModel")}
        value={baseFilter}
        onChange={(e) => setBaseFilter(e.target.value)}
      >
        <option value="">{t("models.lib.allBase")}</option>
        {baseModels.map((b) => (
          <option key={b} value={b}>
            {b}
          </option>
        ))}
      </select>
      <select
        className="lib-input"
        aria-label={t("models.toolbar.sortTooltip")}
        title={t("models.toolbar.sortTooltip")}
        value={searching ? "relevance" : sortBy}
        disabled={searching}
        onChange={(e) => setSortBy(e.target.value)}
      >
        {searching && (
          <option value="relevance">{t("models.toolbar.sortRelevance")}</option>
        )}
        {sortOptions.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <button
        type="button"
        className="lib-btn"
        aria-pressed={favoritesOnly}
        title={
          favoritesOnly
            ? t("models.toolbar.showAllTooltip")
            : t("models.toolbar.showFavoritesOnlyTooltip")
        }
        onClick={() => setFavoritesOnly(!favoritesOnly)}
      >
        {favoritesOnly ? <IconStarFilled size={14} /> : <IconStar size={14} />}
        {t("models.toolbar.favoritesButton")}
      </button>
      <NsfwToggleButton />
      <MoreMenu>
        <MenuItem icon={<IconRefresh size={14} />} onClick={onRefresh}>
          {t("models.toolbar.refreshButton")}
        </MenuItem>
        <MenuDivider />
        <ViewMenuGroup value={view} onChange={setView} />
      </MoreMenu>
    </LibraryToolbar>
  );
}
