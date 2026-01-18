import {
  Container,
  Title,
  Text,
  Stack,
  Paper,
  Group,
  RingProgress,
  SimpleGrid,
  Select,
} from "@mantine/core";
import { AreaChart, BarChart } from "@mantine/charts";
import { useState } from "react";
import type { Route } from "./+types/reports";
import { db } from "../lib/db.server";
import dayjs from "dayjs";

export async function loader() {
  const inventoryItems = await db.inventoryItem.findMany({
    include: {
      product: {
        include: {
          nutrients: true,
        },
      },
      spans: true,
    },
  });

  const externalEntries = await db.externalEntry.findMany();

  return { inventoryItems, externalEntries };
}

type NutrientData = {
  date: string;
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
};

function calculateDailyNutrients(
  inventoryItems: Awaited<ReturnType<typeof loader>>["inventoryItems"],
  externalEntries: Awaited<ReturnType<typeof loader>>["externalEntries"],
  days: number
): NutrientData[] {
  const result: NutrientData[] = [];
  const today = dayjs();

  for (let i = days - 1; i >= 0; i--) {
    const date = today.subtract(i, "day");
    const dateStr = date.format("YYYY-MM-DD");

    let calories = 0;
    let protein = 0;
    let fat = 0;
    let carbs = 0;

    // Process inventory items
    for (const item of inventoryItems) {
      const startDate = dayjs(item.startDate);
      const endDate = item.endDate ? dayjs(item.endDate) : today;

      if (date.isBefore(startDate) || date.isAfter(endDate)) {
        continue;
      }

      const totalDays = endDate.diff(startDate, "day") + 1;
      const volume = item.volume ?? item.product.value;
      const dailyVolume = volume / totalDays;

      // Check for overrides on this date
      const span = item.spans.find(
        (s: (typeof item.spans)[number]) => dateStr >= s.startDate && dateStr <= s.endDate
      );

      let effectiveVolume = dailyVolume;
      if (span) {
        if (span.spanType === "rate" && span.rate != null) {
          effectiveVolume = dailyVolume * span.rate;
        } else if (span.spanType === "value" && span.volume != null) {
          effectiveVolume = span.volume;
        }
      }

      // Build nutrients object from product nutrients array
      const nutrientsObj: Record<string, number> = {};
      for (const n of item.product.nutrients) {
        nutrientsObj[n.name] = n.value;
      }
      const multiplier = (effectiveVolume * 1000) / 100; // Convert to per-100 basis

      calories += (nutrientsObj.calories || 0) * multiplier;
      protein += (nutrientsObj.protein || 0) * multiplier;
      fat += (nutrientsObj.fat || 0) * multiplier;
      carbs += (nutrientsObj.carbs || 0) * multiplier;
    }

    // Process external entries
    for (const entry of externalEntries) {
      if (entry.date === dateStr) {
        const nutrients = JSON.parse(entry.nutrients || "{}");
        calories += nutrients.calories || 0;
        protein += nutrients.protein || 0;
        fat += nutrients.fat || 0;
        carbs += nutrients.carbs || 0;
      }
    }

    result.push({
      date: date.format("MMM D"),
      calories: Math.round(calories),
      protein: Math.round(protein),
      fat: Math.round(fat),
      carbs: Math.round(carbs),
    });
  }

  return result;
}

export default function ReportsPage({ loaderData }: Route.ComponentProps) {
  const { inventoryItems, externalEntries } = loaderData;
  const [period, setPeriod] = useState<string>("14");

  const data = calculateDailyNutrients(inventoryItems, externalEntries, parseInt(period));

  const totals = data.reduce(
    (acc, day) => ({
      calories: acc.calories + day.calories,
      protein: acc.protein + day.protein,
      fat: acc.fat + day.fat,
      carbs: acc.carbs + day.carbs,
    }),
    { calories: 0, protein: 0, fat: 0, carbs: 0 }
  );

  const avgCalories = Math.round(totals.calories / data.length) || 0;
  const targetCalories = 2000;
  const calorieProgress = Math.min(100, Math.round((avgCalories / targetCalories) * 100));

  return (
    <Stack gap="md">
      <Group justify="space-between">
        <div>
          <Title order={2}>Nutrition Reports</Title>
          <Text c="dimmed" size="sm">
            View your consumption patterns and nutritional insights
          </Text>
        </div>
        <Select
          value={period}
          onChange={(v) => v && setPeriod(v)}
          data={[
            { value: "7", label: "Last 7 days" },
            { value: "14", label: "Last 14 days" },
            { value: "30", label: "Last 30 days" },
          ]}
          w={150}
        />
      </Group>

      <SimpleGrid cols={{ base: 1, sm: 2, md: 4 }} spacing="md">
        <Paper shadow="sm" p="md" radius="md" withBorder>
          <Group>
            <RingProgress
              size={80}
              thickness={8}
              sections={[{ value: calorieProgress, color: "blue" }]}
              label={
                <Text ta="center" fz="xs" fw={700}>
                  {calorieProgress}%
                </Text>
              }
            />
            <div>
              <Text c="dimmed" size="xs" tt="uppercase" fw={700}>
                Avg Calories
              </Text>
              <Text fw={700} size="xl">
                {avgCalories}
              </Text>
              <Text c="dimmed" size="xs">
                / {targetCalories} target
              </Text>
            </div>
          </Group>
        </Paper>

        <Paper shadow="sm" p="md" radius="md" withBorder>
          <Text c="dimmed" size="xs" tt="uppercase" fw={700}>
            Avg Protein
          </Text>
          <Text fw={700} size="xl">
            {Math.round(totals.protein / data.length) || 0}g
          </Text>
        </Paper>

        <Paper shadow="sm" p="md" radius="md" withBorder>
          <Text c="dimmed" size="xs" tt="uppercase" fw={700}>
            Avg Fat
          </Text>
          <Text fw={700} size="xl">
            {Math.round(totals.fat / data.length) || 0}g
          </Text>
        </Paper>

        <Paper shadow="sm" p="md" radius="md" withBorder>
          <Text c="dimmed" size="xs" tt="uppercase" fw={700}>
            Avg Carbs
          </Text>
          <Text fw={700} size="xl">
            {Math.round(totals.carbs / data.length) || 0}g
          </Text>
        </Paper>
      </SimpleGrid>

      <Paper shadow="sm" p="md" radius="md" withBorder>
        <Title order={4} mb="md">
          Calorie Intake
        </Title>
        <AreaChart
          h={300}
          data={data}
          dataKey="date"
          series={[{ name: "calories", color: "blue.6" }]}
          curveType="monotone"
        />
      </Paper>

      <Paper shadow="sm" p="md" radius="md" withBorder>
        <Title order={4} mb="md">
          Macronutrients
        </Title>
        <BarChart
          h={300}
          data={data}
          dataKey="date"
          series={[
            { name: "protein", color: "teal.6" },
            { name: "fat", color: "yellow.6" },
            { name: "carbs", color: "grape.6" },
          ]}
        />
      </Paper>
    </Stack>
  );
}
