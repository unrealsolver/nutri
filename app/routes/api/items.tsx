import type { Route } from "./+types/items";
import { db } from "../../lib/db.server";

export async function loader() {
  const items = await db.itemInfo.findMany({
    select: {
      id: true,
      name: true,
      unit: true,
      volume: true,
    },
    orderBy: { name: "asc" },
  });

  return { items };
}
