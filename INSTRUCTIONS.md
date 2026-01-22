# Problem

Nutrition trackers are mostly event-based which resonates with wrong
emotional strings in my subjective and analytical opinion. I can't
use them for long periods as they provide false precision and play with
my emotions which I don't like. And require too much effort of active logging.

# Idea

An alternative nutrition app that treats nutrition as a pipeline, not events.
The app primary mode is inventory management: item started / item ended.
Item is any consumable good: 1kg pack of oats, loaf of bread, bag of sugar...
User reports when item entered the fridge and when it being discarded.
The app treats that as 'user was consuming item over 2 weeks'.
Time is discrete and one time unit is 1 day.
Then consumption data is being consolidated to estimated daily or weekly consumption.
As many nutrients do not care about daily fluctuations.
We want to track not just calories, but any data which is available.
Additionally and very importantly, the app should allow to adjust consumption pattern
with overriding todays consumptio of item to zero or 2x or any specific value of kg or l;
these overrides are not essential but would make model more accurate when it needed.
Event tracking is not main feature, but should also be possible to add external calories
manually that are not tied to any item(s).
Zootechnician point of view basically. Pretty coarse but functional.

# Scope

## App Layout
- Traditional navigation for routes
- User avatar and user management (as placeholder for now)

## Data entering screen

It is a compact grid. On horizontal axis there are days.
On vertical axis there are items.
Nominally, user drag-select cells to define an item span, or click on cells to toggle them
Alternatively cell could be overriden with custom consumption value: either by fraction (x2, x3, x0) or exact unit value.
Custom log events (restaraunts) does not have 'item' and collectively reside under 'Other' row and are not treated as continuous data.
The time range should be some relevant to average item life span, something like 2-3 weeks + 1 week on each side for nice offset.
User could scroll by a week.

### Diary mode
This is sub-mode of 'Data entering screen'. It should have it's own route.
The goal is the same as for 'data entering screen', but it only show one day as an editable list
similar to TODO list by UX. On the list, user should see releant items this day and should be able to:
- assign overrides (same as on Data entering screen)
- Set on/off
- Add/remove items from the inventory (hard attrs of startDate/endDate)

## Report screen

On the reports screen user should see charts and insights for it's consumption patterns.
We could use some bar or area or line charts (does not matter as all of them are technically same).
The unit of time is day again.
Very similar to the 'data entering screen' conceptually.
Here user could see gauges of it's target goal for Calories, Fats, Proteins and other
(like omegas, or anything that we could collect from Nutrient Facts reliebly)

## Retrospective and prospective item span

user could tell in advance that usually
item is consumed over 2 weeks (prospectively), that would be used in the reports until item would be really
finished and real usage data available. Retrospective prediction is similar, but uses consumption
range from the past period for the same item once data is available.

## Multitenancy

The app should be multitenant, but that's more like opt-in feature

# Not Scope

- Receipt parsing and processing service
- Nutrient collection and processing service
- Full blown Auth
- Zod validations - prefer inference by Prisma/TS

# Technical Stack

- React web app with dominant FE part
- Mantine UI for UI (v8 is current latest, please use it)
- NO TAILWIND!!!
- React-router v7 (read updated docs or ask me!) with framework mode
- Prisma ORM
- Bun runtime
- Vite
- SQLite (single file for multiple tenants)
- Prettier, lint-staged
- Responsive UI for mobile and desktop (lazy impl is fine)
- Linux is only platform I care
- No VScode bs
- No unit tests, but we would add them later

# Recommendations

- Do not use TS interfaces, use types instead.
- For the data entry grid use custom rendering with either css grid or SVG
- Do not create .DS_Store
- Default component pattern is: folder of 'ComponentName', inside folder 'ComponentName.tsx', 'index.ts', 'ComponentName.module.css' (optional), and test (optional), and extras (optional)
- I prefer localized components - which means components should only be internalized once they are truly used in more than one place. Otherwise I am happy with nested hierarchies
- define components as `export function ComponentName({propA, propB, ...other}: ComponentNameProps) { ... }`
- Rely on MantineUI heavily
- Avoid long try-catches

# Invariants

That's how I imagine data model

```typescript
// Raw item facts
type Product = {
  id: string;
  name: string;
  unit: "kg" | "l" | 'unit'; // Unit of measurement
  value: number; // of unit type
  SKU?: string;
  created_at: datetime;
  updated_at: datetime;
  // other data and metadata, taxonomy, etc
};

type Nutrient = {
  id: string;
  product: string; // FK to product
  basis: '100g' | '100ml' | 'serving';
  value: number; // amount
  unit: 'µg' | 'mg' | 'g' | 'ml' | 'IU' | 'mol' | 'none';
  name: string; // canonical name
  source?: string; // where data came from. undefined by default
  std?: number; // Standard deviation when available
  min?: number; // Absolute range, when available
  max?: number; // see min
  created_at: datetime; // metadata
  rv: string; // schema version (metadata)
};

/** EPHEMERAL config; NON DB, LIVES IN CODE ONLY */
type NutrientMeta = {
  name: string; // canonical name
  group: 'energy' | 'macro' | 'mineral' | 'vitamin' | 'other';
  canonical_unit: 'µg' | 'mg' | 'g' | 'ml' | 'IU' | 'mol' | 'none';
  conversion_rules: null; // future
}

type SpanBase = {
  start_date: string;
  end_date: string;
};

type RateSpan = SpanBase & {
  rate: number; // consumption rate override (x0.5, x10, etc)
};

type ValueSpan = SpabBase & {
  volume: number; // cunumption volume override (100g, 100ml)
};

type Span = SpanBase | RateSpan | ValueSpan;

// Item in user's fridge
type InventoryItem = {
  id: string;
  info: string; // FK - ItemInfo
  volume?: number; // override; same as volume in ItemInfo
  spans: Array<Span>; // Actual consumption data
  start_date: string;
  end_date: string; // should be consistent with spans
};
```

# Additional Components and Services
Additional services that run extract-transform-load jobs, recognition, data scrapping

## Barcode scanner
Component that scans barcode and matches it with item in your inventory.
Used for discarding an item or adding to inventory.

## Receipt parser
### Email receipts
Some marketplaces send receipt via emails, that's the simplest way of getting data.
Receipt should be parsed, read by lines and items should be emmited.

### Paper receipts
Looks at receipt photo by using Qwen3-vl:8b or similar model, reads lines, outputs items.

### In-app receipts
Many marketplaces have mobile loyalty app and purchase history. Or phisical card and internet portal.
In any case, it's required to authenticate app, find new purchases

### Item filtering
We need to filter out non-food items somewhere

### Technical stack
- Python
- Ability to deploy as Function(s)
- Ability to run/deploy locally
- Possibly Redis/Celery/NATS

## Nutrient label scanner
This component should read photo with 'nutrient facts' label, use VL model and emit nutrient facts items

### Technical stack
- Python
