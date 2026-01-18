import { Container, Title, Text, Stack } from "@mantine/core";
import { ConsumptionGrid } from "../components/ConsumptionGrid";
import type { Route } from "./+types/tracker";
import { db } from "../lib/db.server";

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const weekOffset = parseInt(url.searchParams.get("week") || "0", 10);

  const inventoryItems = await db.inventoryItem.findMany({
    include: {
      product: {
        include: {
          nutrients: true,
        },
      },
      spans: true,
    },
    orderBy: { startDate: "desc" },
  });

  const externalEntries = await db.externalEntry.findMany({
    orderBy: { date: "desc" },
  });

  return { inventoryItems, externalEntries, weekOffset };
}

export default function TrackerPage({ loaderData }: Route.ComponentProps) {
  const { inventoryItems, externalEntries, weekOffset } = loaderData;

  return (
    <Stack gap="md">
      <Title order={2}>Consumption Tracker</Title>
      <Text c="dimmed" size="sm">
        Track your inventory consumption over time. Drag to select spans, click to toggle days.
      </Text>
      <ConsumptionGrid
        inventoryItems={inventoryItems}
        externalEntries={externalEntries}
        weekOffset={weekOffset}
      />
    </Stack>
  );
}
