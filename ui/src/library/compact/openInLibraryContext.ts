import { createContext } from "react";
import type { LibrarySection } from "../libraryContext";

/** Show `section` in a temporary window (on the entry `key`, if given). */
export type OpenInLibrary = (section: LibrarySection, key?: string) => void;

export const OpenInLibraryContext = createContext<OpenInLibrary>(() => {});
