import {
  Container,
  Title,
  Text,
  Stack,
  Button,
  Group,
  Card,
  Badge,
  ActionIcon,
  TextInput,
  NumberInput,
  Select,
  Modal,
  SimpleGrid,
  Accordion,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { useState } from "react";
import { useFetcher } from "react-router";
import { IconPlus, IconEdit, IconTrash } from "@tabler/icons-react";
import type { Route } from "./+types/items";
import { db } from "../lib/db.server";
import {
  NUTRIENT_KEYS,
  NUTRIENT_LABELS,
  parseNutrients,
  serializeNutrients,
  type Nutrients,
  type NutrientKey,
} from "../lib/nutrients";

export async function loader() {
  const items = await db.itemInfo.findMany({
    include: {
      inventory: {
        orderBy: { startDate: "desc" },
        take: 1,
      },
    },
    orderBy: { name: "asc" },
  });
  return { items };
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "create") {
    const name = formData.get("name") as string;
    const unit = formData.get("unit") as string;
    const volume = parseFloat(formData.get("volume") as string);
    const sku = formData.get("sku") as string | null;
    const nutrients = (formData.get("nutrients") as string) || "{}";

    await db.itemInfo.create({
      data: { name, unit, volume, sku: sku || null, nutrients },
    });
    return { success: true };
  }

  if (intent === "delete") {
    const id = formData.get("id") as string;
    await db.itemInfo.delete({ where: { id } });
    return { success: true };
  }

  if (intent === "update") {
    const id = formData.get("id") as string;
    const name = formData.get("name") as string;
    const unit = formData.get("unit") as string;
    const volume = parseFloat(formData.get("volume") as string);
    const sku = formData.get("sku") as string | null;
    const nutrients = (formData.get("nutrients") as string) || "{}";

    await db.itemInfo.update({
      where: { id },
      data: { name, unit, volume, sku: sku || null, nutrients },
    });
    return { success: true };
  }

  return { success: false };
}

type ItemFormData = {
  id?: string;
  name: string;
  unit: string;
  volume: number;
  sku: string;
  nutrients: Nutrients;
};

export default function ItemsPage({ loaderData }: Route.ComponentProps) {
  const { items } = loaderData;
  const [opened, { open, close }] = useDisclosure(false);
  const [editItem, setEditItem] = useState<ItemFormData | null>(null);
  const [nutrients, setNutrients] = useState<Nutrients>({});
  const fetcher = useFetcher();

  const handleOpenCreate = () => {
    setEditItem(null);
    setNutrients({});
    open();
  };

  const handleOpenEdit = (item: (typeof items)[0]) => {
    const parsedNutrients = parseNutrients(item.nutrients);
    setEditItem({
      id: item.id,
      name: item.name,
      unit: item.unit,
      volume: item.volume,
      sku: item.sku || "",
      nutrients: parsedNutrients,
    });
    setNutrients(parsedNutrients);
    open();
  };

  const updateNutrient = (key: NutrientKey, value: number | string) => {
    setNutrients((prev) => ({
      ...prev,
      [key]: typeof value === "string" ? (value === "" ? undefined : parseFloat(value)) : value,
    }));
  };

  const handleDelete = (id: string) => {
    if (confirm("Delete this item template? This will also delete all inventory using it.")) {
      fetcher.submit({ intent: "delete", id }, { method: "post" });
    }
  };

  return (
    <Stack gap="md">
      <Group justify="space-between">
        <div>
          <Title order={2}>Item Templates</Title>
          <Text c="dimmed" size="sm">
            Manage your item templates with nutrition facts
          </Text>
        </div>
        <Button leftSection={<IconPlus size={16} />} onClick={handleOpenCreate}>
          Add Item
        </Button>
      </Group>

      <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="md">
        {items.map((item: (typeof items)[number]) => (
          <Card key={item.id} shadow="sm" padding="md" radius="md" withBorder>
            <Group justify="space-between" mb="xs">
              <Text fw={500}>{item.name}</Text>
              <Group gap="xs">
                <ActionIcon variant="subtle" onClick={() => handleOpenEdit(item)}>
                  <IconEdit size={16} />
                </ActionIcon>
                <ActionIcon variant="subtle" color="red" onClick={() => handleDelete(item.id)}>
                  <IconTrash size={16} />
                </ActionIcon>
              </Group>
            </Group>
            <Group gap="xs">
              <Badge variant="light">
                {item.volume} {item.unit}
              </Badge>
              {item.sku && <Badge variant="outline">{item.sku}</Badge>}
            </Group>
          </Card>
        ))}
      </SimpleGrid>

      {items.length === 0 && (
        <Text c="dimmed" ta="center" py="xl">
          No items yet. Add your first item template to get started.
        </Text>
      )}

      <Modal opened={opened} onClose={close} title={editItem ? "Edit Item" : "New Item"} size="lg">
        <fetcher.Form method="post" onSubmit={() => close()}>
          <Stack gap="md">
            <input type="hidden" name="intent" value={editItem ? "update" : "create"} />
            {editItem && <input type="hidden" name="id" value={editItem.id} />}
            <input type="hidden" name="nutrients" value={serializeNutrients(nutrients)} />

            <TextInput
              label="Name"
              name="name"
              required
              defaultValue={editItem?.name || ""}
              placeholder="e.g., Oats 1kg"
            />

            <Group grow>
              <Select
                label="Unit"
                name="unit"
                required
                defaultValue={editItem?.unit || "kg"}
                data={[
                  { value: "kg", label: "Kilograms (kg)" },
                  { value: "l", label: "Liters (l)" },
                ]}
              />

              <NumberInput
                label="Volume"
                name="volume"
                required
                defaultValue={editItem?.volume || 1}
                min={0.01}
                step={0.1}
                decimalScale={2}
              />
            </Group>

            <TextInput
              label="SKU (optional)"
              name="sku"
              defaultValue={editItem?.sku || ""}
              placeholder="Product code"
            />

            <Accordion variant="contained">
              <Accordion.Item value="nutrients">
                <Accordion.Control>Nutrition Facts (per 100g/100ml)</Accordion.Control>
                <Accordion.Panel>
                  <Stack gap="sm">
                    <SimpleGrid cols={2}>
                      {NUTRIENT_KEYS.map((key) => (
                        <NumberInput
                          key={key}
                          label={NUTRIENT_LABELS[key]}
                          value={nutrients[key] ?? ""}
                          onChange={(val) => updateNutrient(key, val)}
                          min={0}
                          decimalScale={2}
                          placeholder="0"
                        />
                      ))}
                    </SimpleGrid>
                  </Stack>
                </Accordion.Panel>
              </Accordion.Item>
            </Accordion>

            <Button type="submit" loading={fetcher.state === "submitting"}>
              {editItem ? "Update" : "Create"}
            </Button>
          </Stack>
        </fetcher.Form>
      </Modal>
    </Stack>
  );
}
