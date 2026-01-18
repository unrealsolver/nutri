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
  NUTRIENT_META,
  getNutrientLabel,
  type NutrientKey,
} from "../lib/nutrients";

export async function loader() {
  const products = await db.product.findMany({
    include: {
      nutrients: true,
      inventory: {
        orderBy: { startDate: "desc" },
        take: 1,
      },
    },
    orderBy: { name: "asc" },
  });
  return { products };
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "create") {
    const name = formData.get("name") as string;
    const unit = formData.get("unit") as string;
    const value = parseFloat(formData.get("value") as string);
    const sku = formData.get("sku") as string | null;
    const nutrientsJson = formData.get("nutrients") as string;
    const nutrientsData = nutrientsJson ? JSON.parse(nutrientsJson) : {};

    await db.product.create({
      data: {
        name,
        unit,
        value,
        sku: sku || null,
        nutrients: {
          create: Object.entries(nutrientsData)
            .filter(([, v]) => v !== null && v !== undefined && v !== 0)
            .map(([nutrientName, amount]) => ({
              name: nutrientName,
              value: amount as number,
              unit: NUTRIENT_META[nutrientName]?.canonical_unit || 'g',
              basis: '100g',
            })),
        },
      },
    });
    return { success: true };
  }

  if (intent === "delete") {
    const id = formData.get("id") as string;
    await db.product.delete({ where: { id } });
    return { success: true };
  }

  if (intent === "update") {
    const id = formData.get("id") as string;
    const name = formData.get("name") as string;
    const unit = formData.get("unit") as string;
    const value = parseFloat(formData.get("value") as string);
    const sku = formData.get("sku") as string | null;
    const nutrientsJson = formData.get("nutrients") as string;
    const nutrientsData = nutrientsJson ? JSON.parse(nutrientsJson) : {};

    // Delete existing nutrients and create new ones
    await db.nutrient.deleteMany({ where: { productId: id } });

    await db.product.update({
      where: { id },
      data: {
        name,
        unit,
        value,
        sku: sku || null,
        nutrients: {
          create: Object.entries(nutrientsData)
            .filter(([, v]) => v !== null && v !== undefined && v !== 0)
            .map(([nutrientName, amount]) => ({
              name: nutrientName,
              value: amount as number,
              unit: NUTRIENT_META[nutrientName]?.canonical_unit || 'g',
              basis: '100g',
            })),
        },
      },
    });
    return { success: true };
  }

  return { success: false };
}

type Nutrients = Partial<Record<string, number>>;

type ProductFormData = {
  id?: string;
  name: string;
  unit: string;
  value: number;
  sku: string;
  nutrients: Nutrients;
};

export default function ItemsPage({ loaderData }: Route.ComponentProps) {
  const { products } = loaderData;
  const [opened, { open, close }] = useDisclosure(false);
  const [editProduct, setEditProduct] = useState<ProductFormData | null>(null);
  const [nutrients, setNutrients] = useState<Nutrients>({});
  const fetcher = useFetcher();

  const handleOpenCreate = () => {
    setEditProduct(null);
    setNutrients({});
    open();
  };

  const handleOpenEdit = (product: (typeof products)[0]) => {
    // Convert nutrient array to object
    const nutrientsObj: Nutrients = {};
    product.nutrients.forEach((n) => {
      nutrientsObj[n.name] = n.value;
    });
    setEditProduct({
      id: product.id,
      name: product.name,
      unit: product.unit,
      value: product.value,
      sku: product.sku || "",
      nutrients: nutrientsObj,
    });
    setNutrients(nutrientsObj);
    open();
  };

  const updateNutrient = (key: NutrientKey, value: number | string) => {
    setNutrients((prev) => ({
      ...prev,
      [key]: typeof value === "string" ? (value === "" ? undefined : parseFloat(value)) : value,
    }));
  };

  const handleDelete = (id: string) => {
    if (confirm("Delete this product? This will also delete all inventory using it.")) {
      fetcher.submit({ intent: "delete", id }, { method: "post" });
    }
  };

  const serializeNutrients = (n: Nutrients): string => {
    const cleaned = Object.fromEntries(
      Object.entries(n).filter(([, v]) => v !== null && v !== undefined && v !== 0)
    );
    return JSON.stringify(cleaned);
  };

  return (
    <Stack gap="md">
      <Group justify="space-between">
        <div>
          <Title order={2}>Products</Title>
          <Text c="dimmed" size="sm">
            Manage your products with nutrition facts
          </Text>
        </div>
        <Button leftSection={<IconPlus size={16} />} onClick={handleOpenCreate}>
          Add Product
        </Button>
      </Group>

      <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="md">
        {products.map((product: (typeof products)[number]) => (
          <Card key={product.id} shadow="sm" padding="md" radius="md" withBorder>
            <Group justify="space-between" mb="xs">
              <Text fw={500}>{product.name}</Text>
              <Group gap="xs">
                <ActionIcon variant="subtle" onClick={() => handleOpenEdit(product)}>
                  <IconEdit size={16} />
                </ActionIcon>
                <ActionIcon variant="subtle" color="red" onClick={() => handleDelete(product.id)}>
                  <IconTrash size={16} />
                </ActionIcon>
              </Group>
            </Group>
            <Group gap="xs">
              <Badge variant="light">
                {product.value} {product.unit}
              </Badge>
              {product.sku && <Badge variant="outline">{product.sku}</Badge>}
            </Group>
          </Card>
        ))}
      </SimpleGrid>

      {products.length === 0 && (
        <Text c="dimmed" ta="center" py="xl">
          No products yet. Add your first product to get started.
        </Text>
      )}

      <Modal opened={opened} onClose={close} title={editProduct ? "Edit Product" : "New Product"} size="lg">
        <fetcher.Form method="post" onSubmit={() => close()}>
          <Stack gap="md">
            <input type="hidden" name="intent" value={editProduct ? "update" : "create"} />
            {editProduct && <input type="hidden" name="id" value={editProduct.id} />}
            <input type="hidden" name="nutrients" value={serializeNutrients(nutrients)} />

            <TextInput
              label="Name"
              name="name"
              required
              defaultValue={editProduct?.name || ""}
              placeholder="e.g., Oats 1kg"
            />

            <Group grow>
              <Select
                label="Unit"
                name="unit"
                required
                defaultValue={editProduct?.unit || "kg"}
                data={[
                  { value: "kg", label: "Kilograms (kg)" },
                  { value: "l", label: "Liters (l)" },
                  { value: "unit", label: "Unit (pcs)" },
                ]}
              />

              <NumberInput
                label="Value"
                name="value"
                required
                defaultValue={editProduct?.value || 1}
                min={0.01}
                step={0.1}
                decimalScale={2}
              />
            </Group>

            <TextInput
              label="SKU (optional)"
              name="sku"
              defaultValue={editProduct?.sku || ""}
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
                          label={getNutrientLabel(key)}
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
              {editProduct ? "Update" : "Create"}
            </Button>
          </Stack>
        </fetcher.Form>
      </Modal>
    </Stack>
  );
}
