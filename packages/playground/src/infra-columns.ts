/** The columns of the Infra tab's two tables: which there are, which are switched on, and the order of rows under them. */

export type TableName = "nodes" | "links";

export interface Column {
  /** A field's name, or a metric's after `metric:`, so that a metric called `label` is no field. */
  readonly key: string;
  readonly title: string;
}

/** What a cell holds, to sort by; `undefined` is a blank. */
export type Cell = string | number | boolean | undefined;

export interface Sort {
  readonly key: string;
  readonly down: boolean;
}

export const METRIC = "metric:";

const FIELDS: Readonly<Record<TableName, readonly Column[]>> = {
  nodes: [
    { key: "id", title: "ID" },
    { key: "label", title: "Label" },
    { key: "inside", title: "Inside" },
  ],
  links: [
    { key: "id", title: "ID" },
    { key: "label", title: "Label" },
    { key: "from", title: "From" },
    { key: "to", title: "To" },
  ],
};

/** The metrics that lead, in this order; the rest follow by name. */
const FIRST: Readonly<Record<TableName, readonly string[]>> = {
  nodes: ["up", "uptime", "cpu", "ram"],
  links: ["↑", "↓", "bw-up", "bw-down"],
};

/** Off until switched on: the percentages say again what the speeds say. */
const OFF = [`${METRIC}bw-up`, `${METRIC}bw-down`];

/** How long ago a row's data was checked and updated, once any row has a metric. */
const AGES: readonly Column[] = [
  { key: "checked", title: "Checked" },
  { key: "updated", title: "Updated" },
];

/** The latest of `times`, or nothing if there are none. */
export const latest = (times: readonly number[]): number | undefined => (times.length ? Math.max(...times) : undefined);

/** Every column of a table: its fields, the ages once there are metrics, then a column for each of `metrics`, the names any of its rows has. */
export const columnsOf = (table: TableName, metrics: Iterable<string>): Column[] => {
  const rank = (name: string) => {
    const at = FIRST[table].indexOf(name);
    return at < 0 ? FIRST[table].length : at;
  };
  const names = [...new Set(metrics)].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  return [
    ...FIELDS[table],
    ...(names.length ? AGES : []),
    ...names.map((name) => ({ key: `${METRIC}${name}`, title: name })),
  ];
};

/** Whether a column is on, given what has been chosen by hand. The ID always is. */
export const isOn = (key: string, chosen: Readonly<Record<string, boolean>>): boolean =>
  key === "id" || (chosen[key] ?? !OFF.includes(key));

const textOf = (cell: string | number | boolean) => (typeof cell === "boolean" ? (cell ? "yes" : "no") : `${cell}`);

/** `rows` in the order of the cells `cellOf` gives them, blanks last either way; equal ones stay as they were. */
export const sorted = <T>(rows: readonly T[], cellOf: (row: T) => Cell, down: boolean): T[] =>
  rows
    .map((row) => ({ row, cell: cellOf(row) }))
    .sort((a, b) => {
      const [x, y] = [a.cell, b.cell];
      if (x === undefined || x === "") return y === undefined || y === "" ? 0 : 1;
      if (y === undefined || y === "") return -1;
      const order =
        typeof x === "number" && typeof y === "number"
          ? x - y
          : textOf(x).localeCompare(textOf(y), undefined, { numeric: true, sensitivity: "base" });
      return down ? -order : order;
    })
    .map(({ row }) => row);

/** What a click on a column's header makes of the sort: ascending, then descending, then none. */
export const nextSort = (sort: Sort | undefined, key: string): Sort | undefined =>
  sort?.key !== key ? { key, down: false } : sort.down ? undefined : { key, down: true };
