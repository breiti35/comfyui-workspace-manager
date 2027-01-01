import {
  Button,
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverCloseButton,
  PopoverBody,
  Portal,
  Text,
  IconButton,
  Tooltip,
  Box,
} from "@chakra-ui/react";
import { IconTrash } from "@tabler/icons-react";
import { useT } from "../i18n/LanguageContext";

type Props = {
  promptMessage: string;
  isDisabled?: boolean;
  variant?: string;
  tooltipText?: string;
  onDelete: () => void;
};

export default function DeleteConfirm(props: Props) {
  const { t } = useT();
  const {
    promptMessage,
    variant = "ghost",
    onDelete,
    isDisabled = false,
    tooltipText,
  } = props;

  return (
    <Popover isLazy={true} placement="auto" gutter={0} strategy="fixed">
      {({ onClose }) => (
        <>
          <PopoverTrigger>
            <Box>
              <Tooltip hasArrow label={tooltipText} placement="bottom">
                <IconButton
                  aria-label={tooltipText ?? t("common.deleteAria")}
                  size={"sm"}
                  icon={<IconTrash color="#F56565" size={"20px"} />}
                  isDisabled={isDisabled}
                  variant={variant}
                />
              </Tooltip>
            </Box>
          </PopoverTrigger>
          <Portal>
            <PopoverContent>
              <PopoverCloseButton onClick={onClose} />
              <PopoverBody>
                <Text mb={4} pr={4} fontWeight={600}>
                  {promptMessage}
                </Text>
                <Button
                  colorScheme="red"
                  size={"sm"}
                  onClick={() => {
                    onDelete();
                    onClose();
                  }}
                >
                  {t("common.yesDelete")}
                </Button>
              </PopoverBody>
            </PopoverContent>
          </Portal>
        </>
      )}
    </Popover>
  );
}
