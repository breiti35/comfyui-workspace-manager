import {
  Button,
  Card,
  CardBody,
  CardHeader,
  Flex,
  Heading,
  IconButton,
  Stack,
  StackDivider,
  Tag,
  Text,
} from "@chakra-ui/react";
import { IconX } from "@tabler/icons-react";
import {
  changelogsTable,
  workflowsTable,
  workflowVersionsTable,
} from "../db-tables/WorkspaceDB";
import { useContext, useEffect, useMemo, useState } from "react";
import { WorkspaceContext } from "../WorkspaceContext";
import type { Changelog, WorkflowVersion } from "../types/dbTypes";
import DeleteConfirm from "./DeleteConfirm";
import { app } from "../utils/comfyapp";
import { useT } from "../i18n/LanguageContext";
import { formatDate } from "../utils/formatDate";
import { sameWorkflow } from "../utils/sameWorkflow";

const parseJson = (json: string) => {
  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
};

/** One list: every saved state, plus named versions made by older releases. */
export function VersionHistoryDrawer({ onClose }: { onClose: () => void }) {
  const { t, lang } = useT();
  const { loadEarlierState } = useContext(WorkspaceContext);
  const [changelogs, setChangelogs] = useState<Changelog[]>();
  const [versions, setVersions] = useState<WorkflowVersion[]>([]);
  const curFlow = workflowsTable?.curWorkflow;
  // Newest first, so this is the state the file has now.
  const currentID = useMemo(
    () =>
      changelogs?.find((c) => sameWorkflow(curFlow?.json, parseJson(c.json)))
        ?.id,
    [changelogs],
  );

  const load = async () => {
    if (!curFlow) return;
    setVersions(
      (await workflowVersionsTable?.listByWorkflowID(curFlow.id)) ?? [],
    );
    setChangelogs((await changelogsTable?.listByWorkflowID(curFlow.id)) ?? []);
  };
  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    app.canvasEl.addEventListener("click", onClose);
    return () => app.canvasEl.removeEventListener("click", onClose);
  }, [onClose]);

  return (
    <Card
      width={430}
      maxWidth={"100vw"}
      height={"100vh"}
      gap={0}
      position={"fixed"}
      top={0}
      left={0}
      zIndex={1000}
    >
      <CardHeader pb={1} mb={0}>
        <Flex justifyContent={"space-between"} alignItems={"center"}>
          <Heading size="md">{t("file.history")}</Heading>
          <IconButton
            size={"sm"}
            icon={<IconX />}
            onClick={onClose}
            variant={"ghost"}
            aria-label={t("history.close")}
          />
        </Flex>
      </CardHeader>
      <CardBody overflowY={"auto"} gap={0}>
        <Text mb={4} fontSize={"sm"} color={"GrayText"}>
          {t("history.hint")}
        </Text>
        {changelogs?.length === 0 && versions.length === 0 && (
          <Text>{t("history.empty")}</Text>
        )}
        <Stack divider={<StackDivider />} spacing={2}>
          {changelogs?.map((c) => (
            <Flex key={c.id} justify={"space-between"} align={"center"}>
              <Flex align={"center"} gap={2}>
                <Text>{formatDate(c.createTime, lang)}</Text>
                {c.id === currentID && (
                  <Tag colorScheme="blue">{t("history.current")}</Tag>
                )}
              </Flex>
              <Button size={"sm"} onClick={() => loadEarlierState(c.json)}>
                {t("history.load")}
              </Button>
            </Flex>
          ))}
          {versions.map((v) => (
            <Flex key={v.id} justify={"space-between"} align={"center"}>
              <div>
                <Text fontWeight={500}>
                  {v.name || t("drawer.untitledWorkflow")}
                </Text>
                <Text color={"GrayText"} fontSize={"sm"}>
                  {formatDate(
                    v.createTime ?? v.createdAt ?? v.created_at ?? undefined,
                    lang,
                  )}
                </Text>
              </div>
              <Flex align={"center"} gap={2}>
                <Button size={"sm"} onClick={() => loadEarlierState(v.json)}>
                  {t("history.load")}
                </Button>
                <DeleteConfirm
                  promptMessage={t("history.deleteConfirm")}
                  onDelete={() => {
                    workflowVersionsTable?.delete(v.id).then(load);
                  }}
                />
              </Flex>
            </Flex>
          ))}
        </Stack>
      </CardBody>
    </Card>
  );
}
