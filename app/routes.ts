import { type RouteConfig, route, layout, index } from "@react-router/dev/routes";

export default [
  layout("components/AppLayout/AppLayout.tsx", [
    index("routes/tracker.tsx"),
    route("diary", "routes/diary.tsx"),
    route("items", "routes/items.tsx"),
    route("reports", "routes/reports.tsx"),
  ]),
  route("api/inventory", "routes/api/inventory.tsx"),
  route("api/items", "routes/api/items.tsx"),
] satisfies RouteConfig;
