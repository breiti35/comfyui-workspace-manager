import {
  Button,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalCloseButton,
  ModalBody,
  ModalFooter,
  FormControl,
  FormLabel,
  FormErrorMessage,
  Input,
} from "@chakra-ui/react";
import { useEffect, useRef, useState } from "react";
import { useT } from "../i18n/LanguageContext";
import type { TransKey } from "../i18n/translations";

type Props = {
  title: string;
  label: string;
  initialName: string;
  /** Returns the text to show when the name can't be used, null when done. */
  onSubmit: (name: string) => Promise<TransKey | null>;
  onClose: () => void;
};

/** The one dialog that asks for a name: save as, rename workflow or folder. */
export default function NameDialog({
  title,
  label,
  initialName,
  onSubmit,
  onClose,
}: Props) {
  const { t } = useT();
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<TransKey | null>(null);
  const [busy, setBusy] = useState(false);
  // The user may close the dialog while a slow request is still running.
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const submit = async () => {
    if (busy || error || !name.trim()) return;
    setBusy(true);
    try {
      const problem = await onSubmit(name.trim());
      if (!mounted.current) return;
      if (problem) setError(problem);
      else onClose();
    } catch (e) {
      console.error("NameDialog", e);
      setError("app.name.saveFailed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal isOpen={true} onClose={onClose}>
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>{title}</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <FormControl isInvalid={!!error}>
            <FormLabel>{label}</FormLabel>
            <Input
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError(null);
              }}
              autoFocus
              onFocus={(e) => e.target.select()}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.nativeEvent.isComposing) submit();
              }}
            />
            {error && <FormErrorMessage>{t(error)}</FormErrorMessage>}
          </FormControl>
        </ModalBody>
        <ModalFooter gap={3}>
          <Button onClick={onClose}>{t("topbar.newWorkflow.cancel")}</Button>
          <Button
            colorScheme="blue"
            onClick={submit}
            isLoading={busy}
            isDisabled={!name.trim() || !!error}
          >
            {t("topbar.newWorkflow.save")}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
