import { Box, Button, Group, Paper, Text, Popover, ActionIcon, Menu, Badge } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { useFetcher, useSearchParams } from "react-router";
import { useState, useCallback, useMemo } from "react";
import {
  IconChevronLeft,
  IconChevronRight,
  IconPlus,
  IconDots,
  IconTrash,
} from "@tabler/icons-react";
import dayjs from "dayjs";
import { OverrideForm } from "./OverrideForm";
import { AddInventoryModal } from "./AddInventoryModal";
import type { InventoryItem, ExternalEntry, Span } from "./types";
import styles from "./ConsumptionGrid.module.css";

type ConsumptionGridProps = {
  inventoryItems: InventoryItem[];
  externalEntries: ExternalEntry[];
  weekOffset: number;
};

const DAYS_TO_SHOW = 21;
const OFFSET_DAYS = 7;

export function ConsumptionGrid({
  inventoryItems,
  externalEntries,
  weekOffset,
}: ConsumptionGridProps) {
  const [, setSearchParams] = useSearchParams();
  const [selectionStart, setSelectionStart] = useState<{ itemId: string; date: string } | null>(
    null
  );
  const [selectionEnd, setSelectionEnd] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [addItemOpened, { open: openAddItem, close: closeAddItem }] = useDisclosure(false);
  const [overrideOpened, setOverrideOpened] = useState<{ itemId: string; date: string } | null>(
    null
  );
  const fetcher = useFetcher();

  const today = dayjs();
  const startDate = today.subtract(OFFSET_DAYS + weekOffset * 7, "day");

  const dates = useMemo(() => {
    const result: string[] = [];
    for (let i = 0; i < DAYS_TO_SHOW; i++) {
      result.push(startDate.add(i, "day").format("YYYY-MM-DD"));
    }
    return result;
  }, [startDate.format("YYYY-MM-DD")]);

  const navigateWeek = (direction: number) => {
    const newOffset = weekOffset + direction;
    setSearchParams({ week: newOffset.toString() });
  };

  const isDateInSpan = useCallback((item: InventoryItem, date: string): boolean => {
    if (!item.startDate) return false;
    const itemStart = dayjs(item.startDate);
    const itemEnd = item.endDate ? dayjs(item.endDate) : null;
    const checkDate = dayjs(date);

    if (checkDate.isBefore(itemStart, "day")) return false;
    if (itemEnd && checkDate.isAfter(itemEnd, "day")) return false;
    return true;
  }, []);

  const getOverrideForDate = useCallback((item: InventoryItem, date: string): Span | null => {
    return item.spans.find((s) => date >= s.startDate && date <= s.endDate) || null;
  }, []);

  const isInSelection = useCallback(
    (itemId: string, date: string): boolean => {
      if (!selectionStart || !selectionEnd) return false;
      if (selectionStart.itemId !== itemId) return false;

      const start = selectionStart.date < selectionEnd ? selectionStart.date : selectionEnd;
      const end = selectionStart.date < selectionEnd ? selectionEnd : selectionStart.date;

      return date >= start && date <= end;
    },
    [selectionStart, selectionEnd]
  );

  const handleMouseDown = (itemId: string, date: string) => {
    setSelectionStart({ itemId, date });
    setSelectionEnd(date);
    setIsDragging(true);
  };

  const handleMouseEnter = (itemId: string, date: string) => {
    if (isDragging && selectionStart?.itemId === itemId) {
      setSelectionEnd(date);
    }
  };

  const handleMouseUp = () => {
    if (selectionStart && selectionEnd) {
      const isSingleClick = selectionStart.date === selectionEnd;

      if (isSingleClick) {
        // Single click - toggle the cell
        const item = inventoryItems.find((i) => i.id === selectionStart.itemId);
        if (item) {
          const isActive = isDateInSpan(item, selectionStart.date);
          const override = getOverrideForDate(item, selectionStart.date);
          const isZeroOverride = override?.spanType === "rate" && override.rate === 0;

          if (isZeroOverride) {
            // Cell has rate=0 override, clear it to turn on
            fetcher.submit(
              { intent: "clearOverride", itemId: selectionStart.itemId, date: selectionStart.date },
              { method: "post", action: "/api/inventory" }
            );
          } else if (isActive) {
            // Cell is active, set rate=0 to turn off
            fetcher.submit(
              {
                intent: "setOverride",
                itemId: selectionStart.itemId,
                date: selectionStart.date,
                overrideType: "rate",
                value: "0",
              },
              { method: "post", action: "/api/inventory" }
            );
          } else {
            // Cell is not active, extend span to include this date
            fetcher.submit(
              {
                intent: "updateSpan",
                itemId: selectionStart.itemId,
                startDate: selectionStart.date,
                endDate: selectionStart.date,
              },
              { method: "post", action: "/api/inventory" }
            );
          }
        }
      } else {
        // Drag selection - update span range
        const start = selectionStart.date < selectionEnd ? selectionStart.date : selectionEnd;
        const end = selectionStart.date < selectionEnd ? selectionEnd : selectionStart.date;

        fetcher.submit(
          {
            intent: "updateSpan",
            itemId: selectionStart.itemId,
            startDate: start,
            endDate: end,
          },
          { method: "post", action: "/api/inventory" }
        );
      }
    }
    setSelectionStart(null);
    setSelectionEnd(null);
    setIsDragging(false);
  };

  const handleSetOverride = (itemId: string, date: string, type: string, value: number) => {
    fetcher.submit(
      {
        intent: "setOverride",
        itemId,
        date,
        overrideType: type,
        value: value.toString(),
      },
      { method: "post", action: "/api/inventory" }
    );
    setOverrideOpened(null);
  };

  const handleClearOverride = (itemId: string, date: string) => {
    fetcher.submit(
      { intent: "clearOverride", itemId, date },
      { method: "post", action: "/api/inventory" }
    );
    setOverrideOpened(null);
  };

  const handleDeleteItem = (itemId: string) => {
    if (confirm("Remove this item from inventory?")) {
      fetcher.submit(
        { intent: "deleteInventoryItem", itemId },
        { method: "post", action: "/api/inventory" }
      );
    }
  };

  return (
    <Paper shadow="sm" p="md" radius="md" withBorder>
      <Group justify="space-between" mb="md">
        <Group gap="xs">
          <ActionIcon variant="light" onClick={() => navigateWeek(-1)}>
            <IconChevronLeft size={16} />
          </ActionIcon>
          <Text size="sm" fw={500}>
            {startDate.format("MMM D")} -{" "}
            {startDate.add(DAYS_TO_SHOW - 1, "day").format("MMM D, YYYY")}
          </Text>
          <ActionIcon variant="light" onClick={() => navigateWeek(1)}>
            <IconChevronRight size={16} />
          </ActionIcon>
        </Group>
        <Button size="xs" leftSection={<IconPlus size={14} />} onClick={openAddItem}>
          Add to Inventory
        </Button>
      </Group>

      <Box
        className={styles.grid}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        style={{ gridTemplateColumns: `150px repeat(${DAYS_TO_SHOW}, 1fr)` }}
      >
        <Box className={styles.headerCell}>Item</Box>
        {dates.map((date) => {
          const d = dayjs(date);
          const isToday = d.isSame(today, "day");
          const isWeekend = d.day() === 0 || d.day() === 6;
          return (
            <Box
              key={date}
              className={styles.headerCell}
              data-today={isToday || undefined}
              data-weekend={isWeekend || undefined}
            >
              <Text size="xs" fw={isToday ? 700 : 400}>
                {d.format("D")}
              </Text>
              <Text size="xs" c="dimmed">
                {d.format("dd")}
              </Text>
            </Box>
          );
        })}

        {inventoryItems.map((item) => (
          <GridRow
            key={item.id}
            item={item}
            dates={dates}
            today={today}
            isDateInSpan={isDateInSpan}
            getOverrideForDate={getOverrideForDate}
            isInSelection={isInSelection}
            overrideOpened={overrideOpened}
            setOverrideOpened={setOverrideOpened}
            onMouseDown={handleMouseDown}
            onMouseEnter={handleMouseEnter}
            onSetOverride={handleSetOverride}
            onClearOverride={handleClearOverride}
            onDeleteItem={handleDeleteItem}
          />
        ))}

        <Box className={styles.labelCell}>
          <Text size="sm" c="dimmed">
            Other
          </Text>
        </Box>
        {dates.map((date) => {
          const entries = externalEntries.filter((e) => e.date === date);
          const d = dayjs(date);
          const isToday = d.isSame(today, "day");

          return (
            <Box
              key={`other-${date}`}
              className={styles.cell}
              data-today={isToday || undefined}
              data-other
            >
              {entries.length > 0 && (
                <Badge size="xs" variant="dot">
                  {entries.length}
                </Badge>
              )}
            </Box>
          );
        })}
      </Box>

      {inventoryItems.length === 0 && (
        <Text c="dimmed" ta="center" py="xl">
          No items in inventory. Add an item to start tracking.
        </Text>
      )}

      <AddInventoryModal opened={addItemOpened} onClose={closeAddItem} />
    </Paper>
  );
}

type GridRowProps = {
  item: InventoryItem;
  dates: string[];
  today: dayjs.Dayjs;
  isDateInSpan: (item: InventoryItem, date: string) => boolean;
  getOverrideForDate: (item: InventoryItem, date: string) => Span | null;
  isInSelection: (itemId: string, date: string) => boolean;
  overrideOpened: { itemId: string; date: string } | null;
  setOverrideOpened: (value: { itemId: string; date: string } | null) => void;
  onMouseDown: (itemId: string, date: string) => void;
  onMouseEnter: (itemId: string, date: string) => void;
  onSetOverride: (itemId: string, date: string, type: string, value: number) => void;
  onClearOverride: (itemId: string, date: string) => void;
  onDeleteItem: (itemId: string) => void;
};

function GridRow({
  item,
  dates,
  today,
  isDateInSpan,
  getOverrideForDate,
  isInSelection,
  overrideOpened,
  setOverrideOpened,
  onMouseDown,
  onMouseEnter,
  onSetOverride,
  onClearOverride,
  onDeleteItem,
}: GridRowProps) {
  return (
    <>
      <Box className={styles.labelCell}>
        <Group gap="xs" justify="space-between" wrap="nowrap" style={{ width: "100%" }}>
          <Text size="sm" truncate style={{ flex: 1 }}>
            {item.itemInfo.name}
          </Text>
          <Menu shadow="md" width={150}>
            <Menu.Target>
              <ActionIcon size="xs" variant="subtle">
                <IconDots size={14} />
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item
                leftSection={<IconTrash size={14} />}
                color="red"
                onClick={() => onDeleteItem(item.id)}
              >
                Remove
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        </Group>
      </Box>
      {dates.map((date) => {
        const isActive = isDateInSpan(item, date);
        const override = getOverrideForDate(item, date);
        const inSelection = isInSelection(item.id, date);
        const d = dayjs(date);
        const isToday = d.isSame(today, "day");
        const isOff = override?.spanType === "rate" && override.rate === 0;

        return (
          <Popover
            key={`${item.id}-${date}`}
            opened={overrideOpened?.itemId === item.id && overrideOpened?.date === date}
            onChange={(opened) => !opened && setOverrideOpened(null)}
            position="bottom"
            withArrow
          >
            <Popover.Target>
              <Box
                className={styles.cell}
                data-active={(isActive && !isOff) || undefined}
                data-selected={inSelection || undefined}
                data-today={isToday || undefined}
                data-override={override && !isOff ? override.spanType : undefined}
                data-off={isOff || undefined}
                onMouseDown={() => onMouseDown(item.id, date)}
                onMouseEnter={() => onMouseEnter(item.id, date)}
                onClick={(e) => {
                  if (e.detail === 2) {
                    setOverrideOpened({ itemId: item.id, date });
                  }
                }}
              >
                {override && !isOff && (
                  <Text size="xs" fw={500}>
                    {override.spanType === "rate" ? `×${override.rate}` : override.volume}
                  </Text>
                )}
              </Box>
            </Popover.Target>
            <Popover.Dropdown>
              <OverrideForm
                item={item}
                date={date}
                currentOverride={override}
                onSubmit={(type, value) => onSetOverride(item.id, date, type, value)}
                onClear={() => onClearOverride(item.id, date)}
              />
            </Popover.Dropdown>
          </Popover>
        );
      })}
    </>
  );
}
