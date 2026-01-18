import { Stack, Text, Paper, Button, Group, Modal, Select, NumberInput } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconPlus } from "@tabler/icons-react";
import { useFetcher } from "react-router";
import { useState } from "react";
import { DiaryItem } from "./DiaryItem";
import type { InventoryItem, Product } from "../ConsumptionGrid/types";

type DiaryListProps = {
  date: string;
  items: InventoryItem[];
  allProducts: Product[];
};

export function DiaryList({ date, items, allProducts }: DiaryListProps) {
  const [addModalOpened, { open: openAddModal, close: closeAddModal }] = useDisclosure(false);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [volume, setVolume] = useState<number | string>("");
  const fetcher = useFetcher();

  const availableProducts = allProducts.filter(
    (product) => !items.some((item) => item.productId === product.id)
  );

  function handleAddItem() {
    if (!selectedProductId) return;

    fetcher.submit(
      {
        intent: "addToInventory",
        productId: selectedProductId,
        startDate: date,
        volume: volume ? String(volume) : "",
      },
      { method: "post", action: "/api/inventory" }
    );

    setSelectedProductId(null);
    setVolume("");
    closeAddModal();
  }

  return (
    <Stack gap="sm">
      {items.length === 0 ? (
        <Paper p="xl" withBorder>
          <Text c="dimmed" ta="center">
            No items active on this day. Add items from your inventory.
          </Text>
        </Paper>
      ) : (
        items.map((item) => <DiaryItem key={item.id} item={item} date={date} />)
      )}

      <Button
        variant="light"
        leftSection={<IconPlus size={16} />}
        onClick={openAddModal}
        disabled={availableProducts.length === 0}
      >
        Add Item
      </Button>

      <Modal opened={addModalOpened} onClose={closeAddModal} title="Add Item to Diary">
        <Stack gap="md">
          <Select
            label="Product"
            placeholder="Select a product"
            data={availableProducts.map((product) => ({
              value: product.id,
              label: `${product.name} (${product.value} ${product.unit})`,
            }))}
            value={selectedProductId}
            onChange={setSelectedProductId}
            searchable
          />
          <NumberInput
            label="Volume (optional override)"
            placeholder="Leave empty for default"
            value={volume}
            onChange={setVolume}
            min={0}
            step={0.1}
            decimalScale={2}
          />
          <Group justify="flex-end" gap="xs">
            <Button variant="subtle" onClick={closeAddModal}>
              Cancel
            </Button>
            <Button onClick={handleAddItem} disabled={!selectedProductId}>
              Add
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}
