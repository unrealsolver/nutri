import { Button, Group, NumberInput, SegmentedControl, Stack, Text } from "@mantine/core";
import { useState } from "react";
import dayjs from "dayjs";
import type { InventoryItem, Span } from "./types";

type OverrideFormProps = {
  item: InventoryItem;
  date: string;
  currentOverride: Span | null;
  onSubmit: (type: string, value: number) => void;
  onClear: () => void;
};

export function OverrideForm({
  item,
  date,
  currentOverride,
  onSubmit,
  onClear,
}: OverrideFormProps) {
  const [type, setType] = useState<string>(currentOverride?.spanType || "rate");
  const [value, setValue] = useState<number>(
    currentOverride?.spanType === "rate"
      ? (currentOverride?.rate ?? 1)
      : (currentOverride?.volume ?? 0)
  );

  return (
    <Stack gap="xs" style={{ minWidth: 200 }}>
      <Text size="sm" fw={500}>
        Override for {dayjs(date).format("MMM D")}
      </Text>
      <SegmentedControl
        size="xs"
        value={type}
        onChange={setType}
        data={[
          { label: "Rate (×)", value: "rate" },
          { label: `Volume (${item.itemInfo.unit})`, value: "value" },
        ]}
      />
      <NumberInput
        size="xs"
        value={value}
        onChange={(v) => setValue(typeof v === "number" ? v : 0)}
        min={0}
        step={type === "rate" ? 0.5 : 0.1}
        decimalScale={2}
        placeholder={type === "rate" ? "e.g., 2 for double" : "e.g., 0.1 kg"}
      />
      <Group gap="xs">
        <Button size="xs" onClick={() => onSubmit(type, value)} style={{ flex: 1 }}>
          Apply
        </Button>
        {currentOverride && (
          <Button size="xs" variant="light" color="red" onClick={onClear}>
            Clear
          </Button>
        )}
      </Group>
    </Stack>
  );
}
