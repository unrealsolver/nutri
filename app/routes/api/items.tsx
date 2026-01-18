import type { Route } from "./+types/items";
import { db } from "../../lib/db.server";

export async function loader() {
  const items = await db.product.findMany({
    select: {
      id: true,
      name: true,
      unit: true,
      value: true,
    },
    orderBy: { name: "asc" },
  });

  return { items };
}
