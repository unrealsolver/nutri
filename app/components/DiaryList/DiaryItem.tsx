import {
  Paper,
  Group,
  Text,
  Switch,
  ActionIcon,
  Badge,
  Popover,
  Menu,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconDotsVertical, IconTrash, IconCalendarOff } from "@tabler/icons-react";
import { useFetcher } from "react-router";
import type { InventoryItem, Span } from "../ConsumptionGrid/types";
import { OverrideForm } from "../ConsumptionGrid/OverrideForm";

type DiaryItemProps = {
  item: InventoryItem;
  date: string;
};

function getOverrideForDate(spans: Span[], date: string): Span | null {
  return spans.find((span) => span.startDate === date && span.endDate === date) || null;
}

export function DiaryItem({ item, date }: DiaryItemProps) {
  const [overrideOpened, { open: openOverride, close: closeOverride }] = useDisclosure(false);
  const fetcher = useFetcher();

  const override = getOverrideForDate(item.spans, date);
  const isOff = override?.spanType === "rate" && override.rate === 0;
  const hasOverride = override && !isOff;

  const volume = item.volume ?? item.itemInfo.volume;

  function handleToggle() {
    if (isOff) {
      // Turn on: clear the rate=0 override
      fetcher.submit(
        { intent: "clearOverride", itemId: item.id, date },
        { method: "post", action: "/api/inventory" }
      );
    } else {
      // Turn off: set rate=0 override
      fetcher.submit(
        { intent: "setOverride", itemId: item.id, date, overrideType: "rate", value: "0" },
        { method: "post", action: "/api/inventory" }
      );
    }
  }

  function handleOverrideSubmit(type: string, value: number) {
    fetcher.submit(
      { intent: "setOverride", itemId: item.id, date, overrideType: type, value: String(value) },
      { method: "post", action: "/api/inventory" }
    );
    closeOverride();
  }

  function handleOverrideClear() {
    fetcher.submit(
      { intent: "clearOverride", itemId: item.id, date },
      { method: "post", action: "/api/inventory" }
    );
    closeOverride();
  }

  function handleEndToday() {
    fetcher.submit(
      { intent: "setEndDate", itemId: item.id, endDate: date },
      { method: "post", action: "/api/inventory" }
    );
  }

  function handleDelete() {
    fetcher.submit(
      { intent: "deleteInventoryItem", itemId: item.id },
      { method: "post", action: "/api/inventory" }
    );
  }

  return (
    <Paper p="sm" withBorder style={{ opacity: isOff ? 0.6 : 1 }}>
      <Group justify="space-between" wrap="nowrap">
        <Group gap="sm" wrap="nowrap" style={{ flex: 1, minWidth: 0 }}>
          <Switch checked={!isOff} onChange={handleToggle} size="md" />
          <div style={{ minWidth: 0, flex: 1 }}>
            <Text fw={500} truncate>
              {item.itemInfo.name}
            </Text>
            <Text size="xs" c="dimmed">
              {volume} {item.itemInfo.unit}
            </Text>
          </div>
        </Group>

        <Group gap="xs" wrap="nowrap">
          {hasOverride && (
            <Badge
              size="sm"
              variant="light"
              color={override.spanType === "rate" ? "teal" : "grape"}
            >
              {override.spanType === "rate" ? `×${override.rate}` : `${override.volume} ${item.itemInfo.unit}`}
            </Badge>
          )}

          <Popover opened={overrideOpened} onClose={closeOverride} position="bottom-end">
            <Popover.Target>
              <Badge
                size="sm"
                variant="outline"
                style={{ cursor: "pointer" }}
                onClick={openOverride}
              >
                Override
              </Badge>
            </Popover.Target>
            <Popover.Dropdown>
              <OverrideForm
                item={item}
                date={date}
                currentOverride={override}
                onSubmit={handleOverrideSubmit}
                onClear={handleOverrideClear}
              />
            </Popover.Dropdown>
          </Popover>

          <Menu position="bottom-end">
            <Menu.Target>
              <ActionIcon variant="subtle" size="sm">
                <IconDotsVertical size={16} />
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item
                leftSection={<IconCalendarOff size={14} />}
                onClick={handleEndToday}
              >
                End item today
              </Menu.Item>
              <Menu.Item
                leftSection={<IconTrash size={14} />}
                color="red"
                onClick={handleDelete}
              >
                Delete from inventory
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        </Group>
      </Group>
    </Paper>
  );
}
