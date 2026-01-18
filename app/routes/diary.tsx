import { Stack, Title, Group, ActionIcon, Text, Button } from "@mantine/core";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { useNavigate, useSearchParams } from "react-router";
import dayjs from "dayjs";
import type { Route } from "./+types/diary";
import { db } from "../lib/db.server";
import { DiaryList } from "../components/DiaryList";

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const dateParam = url.searchParams.get("date");
  const date = dateParam || dayjs().format("YYYY-MM-DD");

  // Fetch inventory items active on this date
  const inventoryItems = await db.inventoryItem.findMany({
    where: {
      startDate: { lte: date },
      OR: [{ endDate: null }, { endDate: { gte: date } }],
    },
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

  // Fetch all products for the "add item" feature
  const allProducts = await db.product.findMany({
    include: {
      nutrients: true,
    },
    orderBy: { name: "asc" },
  });

  return { date, inventoryItems, allProducts };
}

export default function DiaryPage({ loaderData }: Route.ComponentProps) {
  const { date, inventoryItems, allProducts } = loaderData;
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const currentDate = dayjs(date);
  const isToday = currentDate.isSame(dayjs(), "day");

  function navigateToDate(newDate: dayjs.Dayjs) {
    const params = new URLSearchParams(searchParams);
    params.set("date", newDate.format("YYYY-MM-DD"));
    navigate(`/diary?${params.toString()}`);
  }

  return (
    <Stack gap="md">
      <Group justify="space-between" align="center">
        <Title order={2}>Diary</Title>
        {!isToday && (
          <Button variant="subtle" size="xs" onClick={() => navigateToDate(dayjs())}>
            Today
          </Button>
        )}
      </Group>

      <Group gap="xs" align="center">
        <ActionIcon variant="subtle" onClick={() => navigateToDate(currentDate.subtract(1, "day"))}>
          <IconChevronLeft size={20} />
        </ActionIcon>
        <Text fw={500} size="lg" style={{ minWidth: 180, textAlign: "center" }}>
          {currentDate.format("dddd, MMMM D, YYYY")}
        </Text>
        <ActionIcon variant="subtle" onClick={() => navigateToDate(currentDate.add(1, "day"))}>
          <IconChevronRight size={20} />
        </ActionIcon>
      </Group>

      <DiaryList date={date} items={inventoryItems} allProducts={allProducts} />
    </Stack>
  );
}
