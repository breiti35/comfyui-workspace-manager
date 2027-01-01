import { Fragment, useEffect, useRef, type RefObject } from "react";
import {
  Menu,
  MenuButton,
  MenuItemOption,
  MenuList,
  MenuOptionGroup,
  Portal,
  useMenuContext,
} from "@chakra-ui/react";
import { IconChevronDown } from "@tabler/icons-react";
import { useCanvasClosedMenu } from "./useCanvasClosedMenu";

export interface LibSelectOption<T extends string> {
  value: T;
  label: string;
  /** heading; options of one group have to follow each other */
  group?: string;
}

/**
 * Opening starts on the chosen option, for the arrow keys too (Chakra's
 * initialFocusRef moves the focus only, the keys would start at the top).
 */
function StartAtChosen({
  index,
  option,
}: {
  index: number;
  option: RefObject<HTMLElement>;
}) {
  const { isOpen, setFocusedIndex } = useMenuContext();
  useEffect(() => {
    if (!isOpen || index < 0) return;
    const id = window.setTimeout(() => {
      setFocusedIndex(index);
      option.current?.scrollIntoView({ block: "nearest" });
    }, 30); // after the list has been rendered and placed
    return () => window.clearTimeout(id);
  }, [isOpen]);
  return null;
}

/**
 * Select in the library look. A native <select> cannot be used for that: the
 * browser draws its open list itself.
 */
export default function LibSelect<T extends string>({
  value,
  options,
  onChange,
  label,
  placeholder,
  title,
  disabled,
  className = "lib-select",
  inDialog,
}: {
  value: T;
  options: LibSelectOption<T>[];
  onChange: (v: T) => void;
  /** what is chosen here, for screen readers */
  label: string;
  /** shown while `value` is none of the options */
  placeholder?: string;
  title?: string;
  disabled?: boolean;
  className?: string;
  /** a dialog keeps the focus inside, so the list must not leave it */
  inDialog?: boolean;
}) {
  const menu = useCanvasClosedMenu();
  const chosen = useRef<HTMLButtonElement>(null);
  const index = options.findIndex((o) => o.value === value);
  const text = options[index]?.label ?? placeholder ?? "";
  const groups: { title?: string; options: LibSelectOption<T>[] }[] = [];
  for (const o of options) {
    const last = groups[groups.length - 1];
    if (last && last.title === o.group) last.options.push(o);
    else groups.push({ title: o.group, options: [o] });
  }

  const list = (
    <MenuList maxH="min(360px, 60vh)" maxW="min(480px, 90vw)" overflowY="auto">
      {groups.map((g, i) => (
        <Fragment key={(g.title ?? "") + i}>
          <MenuOptionGroup
            type="radio"
            title={g.title}
            value={value}
            onChange={(v) => onChange(v as T)}
          >
            {g.options.map((o) => (
              <MenuItemOption
                key={o.value}
                value={o.value}
                ref={o.value === value ? chosen : undefined}
              >
                {o.label}
              </MenuItemOption>
            ))}
          </MenuOptionGroup>
        </Fragment>
      ))}
    </MenuList>
  );

  return (
    <Menu
      {...menu}
      isLazy
      strategy="fixed"
      placement="bottom-start"
      autoSelect={index < 0}
    >
      <StartAtChosen index={index} option={chosen} />
      <MenuButton
        type="button"
        className={className}
        disabled={disabled}
        title={title}
        aria-label={`${label}: ${text}`}
      >
        <span className="lib-select-in">
          <span className="txt">{text}</span>
          <IconChevronDown size={14} />
        </span>
      </MenuButton>
      {inDialog ? list : <Portal>{list}</Portal>}
    </Menu>
  );
}
