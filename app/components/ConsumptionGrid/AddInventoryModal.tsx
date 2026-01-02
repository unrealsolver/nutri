import { Button, Modal, NumberInput, Select, Stack } from "@mantine/core";
import { useFetcher } from "react-router";
import { useState, useEffect } from "react";
import dayjs from "dayjs";

type AddInventoryModalProps = {
  opened: boolean;
  onClose: () => void;
};

export function AddInventoryModal({ opened, onClose }: AddInventoryModalProps) {
  const fetcher = useFetcher<{
    items: { id: string; name: string; unit: string; volume: number }[];
  }>();
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [volume, setVolume] = useState<number | undefined>(undefined);

  useEffect(() => {
    if (opened && fetcher.state === "idle" && !fetcher.data) {
      fetcher.load("/api/items");
    }
  }, [opened, fetcher.state, fetcher.data]);

  const items = fetcher.data?.items || [];
  const selectedItem = items.find((i) => i.id === selectedItemId);

  const handleSubmit = () => {
    if (!selectedItemId) return;

    fetcher.submit(
      {
        intent: "addToInventory",
        itemInfoId: selectedItemId,
        volume: volume?.toString() || "",
        startDate: dayjs().format("YYYY-MM-DD"),
      },
      { method: "post", action: "/api/inventory" }
    );
    onClose();
    setSelectedItemId(null);
    setVolume(undefined);
  };

  return (
    <Modal opened={opened} onClose={onClose} title="Add to Inventory">
      <Stack gap="md">
        <Select
          label="Item Template"
          placeholder="Select an item"
          data={items.map((i) => ({ value: i.id, label: `${i.name} (${i.volume}${i.unit})` }))}
          value={selectedItemId}
          onChange={setSelectedItemId}
          searchable
        />

        {selectedItem && (
          <NumberInput
            label={`Volume (${selectedItem.unit})`}
            description="Leave empty to use default volume"
            placeholder={selectedItem.volume.toString()}
            value={volume}
            onChange={(v) => setVolume(typeof v === "number" ? v : undefined)}
            min={0.01}
            step={0.1}
            decimalScale={2}
          />
        )}

        <Button onClick={handleSubmit} disabled={!selectedItemId}>
          Add to Inventory
        </Button>
      </Stack>
    </Modal>
  );
}
