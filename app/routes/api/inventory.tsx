import type { Route } from "./+types/inventory";
import { db } from "../../lib/db.server";
import { redirect } from "react-router";

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "addToInventory") {
    const itemInfoId = formData.get("itemInfoId") as string;
    const volumeStr = formData.get("volume") as string;
    const startDate = formData.get("startDate") as string;
    const volume = volumeStr ? parseFloat(volumeStr) : null;

    await db.inventoryItem.create({
      data: {
        itemInfoId,
        volume,
        startDate,
      },
    });

    return redirect("/");
  }

  if (intent === "updateSpan") {
    const itemId = formData.get("itemId") as string;
    const startDate = formData.get("startDate") as string;
    const endDate = formData.get("endDate") as string;

    await db.inventoryItem.update({
      where: { id: itemId },
      data: {
        startDate,
        endDate,
      },
    });

    return redirect("/");
  }

  if (intent === "setOverride") {
    const itemId = formData.get("itemId") as string;
    const date = formData.get("date") as string;
    const overrideType = formData.get("overrideType") as string;
    const value = parseFloat(formData.get("value") as string);

    // Delete existing override for this date
    await db.span.deleteMany({
      where: {
        inventoryItemId: itemId,
        startDate: date,
        endDate: date,
      },
    });

    // Create new override
    await db.span.create({
      data: {
        inventoryItemId: itemId,
        startDate: date,
        endDate: date,
        spanType: overrideType,
        rate: overrideType === "rate" ? value : null,
        volume: overrideType === "value" ? value : null,
      },
    });

    return redirect("/");
  }

  if (intent === "clearOverride") {
    const itemId = formData.get("itemId") as string;
    const date = formData.get("date") as string;

    await db.span.deleteMany({
      where: {
        inventoryItemId: itemId,
        startDate: date,
        endDate: date,
      },
    });

    return redirect("/");
  }

  if (intent === "deleteInventoryItem") {
    const itemId = formData.get("itemId") as string;

    await db.inventoryItem.delete({
      where: { id: itemId },
    });

    return redirect("/");
  }

  if (intent === "setEndDate") {
    const itemId = formData.get("itemId") as string;
    const endDate = formData.get("endDate") as string;

    await db.inventoryItem.update({
      where: { id: itemId },
      data: { endDate },
    });

    return redirect("/diary");
  }

  return { success: false };
}
