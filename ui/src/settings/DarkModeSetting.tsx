import { Box, Flex, Switch, Text, useColorMode } from "@chakra-ui/react";
import { useT } from "../i18n/LanguageContext";

/** Chakra keeps this choice in the browser itself. */
export default function DarkModeSetting() {
  const { t } = useT();
  const { colorMode, toggleColorMode } = useColorMode();
  return (
    <Flex align={"flex-start"} justify={"space-between"} gap={4}>
      <Box>
        <Text fontWeight={500} fontSize={"sm"}>
          {t("settings.darkMode")}
        </Text>
        <Text fontSize={"xs"} color={"gray.500"} mt={0.5}>
          {t("settings.darkMode.help")}
        </Text>
      </Box>
      <Switch
        isChecked={colorMode === "dark"}
        colorScheme={"blue"}
        onChange={toggleColorMode}
        flexShrink={0}
        mt={1}
      />
    </Flex>
  );
}
