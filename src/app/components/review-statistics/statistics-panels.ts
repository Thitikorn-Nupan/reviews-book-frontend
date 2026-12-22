import { EChartsCoreOption } from 'echarts/core';
import {
  CategoryStatistics,
  ReviewStatistics,
} from '../../services/review-statistics.service';
import { ChartTheme } from './chart-theme';
import { SHORT_MONTHS, WEEKDAYS, thaiDate } from './thai-date';

/** One card on the page: a chart plus the same numbers as a table. */
export interface StatisticsPanel {
  id: string;
  title: string;
  description: string;
  option: EChartsCoreOption;
  height: number;
  columns: string[];
  rows: (string | number)[][];
  /** Full-width card. */
  wide?: boolean;
  /** Narrower screens scroll the chart sideways instead of squeezing it. */
  minWidth?: number;
  /** Color key shown outside the scrolling area. */
  legend?: { label: string; color: string }[];
  /** Where the newest data is, from 0 (left) to 1 (right). */
  focus?: number;
}

const HOURS = Array.from({ length: 8 }, (_, index) => index * 3);
const pad = (hour: number) => String(hour).padStart(2, '0');
const slotName = (hour: number) => `${pad(hour)}:00–${pad(hour + 2)}:59`;
const reviews = (count: unknown) =>
  `${Number(count).toLocaleString('en-US')} รีวิว`;
const rating = (value: unknown) =>
  value == null || value === '-' ? 'ไม่มีรีวิว' : `${Number(value).toFixed(2)} / 5`;
const percent = (count: number, total: number) =>
  `${((count / total) * 100).toFixed(1)}%`;

/** Splits 1..max into at most four whole-number steps for a color scale. */
export function scaleSteps(max: number): { min: number; max: number }[] {
  const size = Math.min(4, max);
  return Array.from({ length: size }, (_, index) => ({
    min: Math.floor((max * index) / size) + 1,
    max: Math.floor((max * (index + 1)) / size),
  }));
}

/** The six largest categories stay separate; smaller ones are combined. */
export function donutSlices(
  categories: CategoryStatistics[],
  theme: ChartTheme,
): { name: string; value: number; color: string }[] {
  const slices = categories.slice(0, 6).map((category) => ({
    name: category.name,
    value: category.count,
    color: categoryColor(category, theme),
  }));
  const rest = categories.slice(6);
  if (rest.length)
    slices.push({
      name: `อื่น ๆ (${rest.length} หมวด)`,
      value: rest.reduce((sum, category) => sum + category.count, 0),
      color: theme.other,
    });
  return slices;
}
function categoryColor(category: CategoryStatistics, theme: ChartTheme) {
  return (category.id && theme.categories[category.order]) || theme.other;
}

function base(theme: ChartTheme): EChartsCoreOption {
  return {
    animationDuration: 350,
    textStyle: { fontFamily: theme.font, color: theme.text },
    tooltip: {
      confine: true,
      backgroundColor: theme.surface,
      borderColor: theme.border,
      textStyle: { color: theme.text, fontSize: 13 },
    },
  };
}
const tooltip = (theme: ChartTheme, extra: object) => ({
  ...(base(theme)['tooltip'] as object),
  ...extra,
});
const grid = { left: 4, right: 14, top: 16, bottom: 4, containLabel: true };
const labelAxis = (theme: ChartTheme, data: string[], extra: object = {}) => ({
  type: 'category',
  data,
  axisTick: { show: false },
  axisLine: { lineStyle: { color: theme.border } },
  axisLabel: { color: theme.dim, fontSize: 12, hideOverlap: true },
  ...extra,
});
/** Daily labels leave out the year: the page heading already shows it. */
const timeAxis = (theme: ChartTheme, data: ReviewStatistics, names: string[]) =>
  labelAxis(theme, names, {
    axisLabel: {
      color: theme.dim,
      fontSize: 12,
      hideOverlap: true,
      formatter: (name: string) =>
        data.timeline.unit === 'day' ? name.replace(/ \d{4}$/, '') : name,
    },
  });
const valueAxis = (theme: ChartTheme, extra: object = {}) => ({
  type: 'value',
  axisLabel: { color: theme.dim, fontSize: 12 },
  splitLine: { lineStyle: { color: theme.border } },
  ...extra,
});
const colorSteps = (theme: ChartTheme, max: number) =>
  scaleSteps(max).map((step, index) => ({
    ...step,
    label: step.min === step.max ? `${step.min}` : `${step.min}–${step.max}`,
    color: theme.scale[index],
  }));
const colorScale = (theme: ChartTheme, max: number) => ({
  type: 'piecewise',
  orient: 'horizontal',
  left: 'center',
  bottom: 0,
  itemWidth: 14,
  itemHeight: 14,
  itemGap: 12,
  textStyle: { color: theme.dim, fontSize: 12 },
  selectedMode: false,
  hoverLink: false,
  pieces: [
    { min: 0, max: 0, label: '0', color: theme.empty },
    ...colorSteps(theme, max),
  ],
});

function countPanel(data: ReviewStatistics, theme: ChartTheme): StatisticsPanel {
  const { unit, points } = data.timeline;
  const names = points.map(({ period }) => thaiDate(period));
  return {
    id: 'count',
    title: 'จำนวนรีวิวตามช่วงเวลา',
    description: `จำนวนรีวิว${{ day: 'รายวัน', month: 'รายเดือน', year: 'รายปี' }[unit]}`,
    height: 280,
    option: {
      ...base(theme),
      grid,
      tooltip: tooltip(theme, {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        valueFormatter: reviews,
      }),
      xAxis: timeAxis(theme, data, names),
      yAxis: valueAxis(theme, { minInterval: 1 }),
      series: [
        {
          type: 'bar',
          name: 'จำนวน',
          data: points.map(({ count }) => count),
          barMaxWidth: 24,
          barCategoryGap: '30%',
          itemStyle: { color: theme.main, borderRadius: [4, 4, 0, 0] },
        },
      ],
    },
    columns: ['ช่วงเวลา', 'จำนวนรีวิว'],
    rows: points.map(({ count }, index) => [names[index], count]),
  };
}

function trendPanel(data: ReviewStatistics, theme: ChartTheme): StatisticsPanel {
  const { points } = data.timeline;
  const names = points.map(({ period }) => thaiDate(period));
  return {
    id: 'trend',
    title: 'แนวโน้มคะแนนเฉลี่ย',
    description: 'คะแนนเต็ม 5 · เส้นเว้นว่างในช่วงที่ไม่มีรีวิว',
    height: 280,
    option: {
      ...base(theme),
      grid,
      tooltip: tooltip(theme, { trigger: 'axis', valueFormatter: rating }),
      xAxis: timeAxis(theme, data, names),
      yAxis: valueAxis(theme, { min: 0, max: 5, interval: 1 }),
      series: [
        {
          type: 'line',
          name: 'คะแนนเฉลี่ย',
          data: points.map(({ averageRating }) => averageRating),
          connectNulls: false,
          showAllSymbol: true,
          symbol: 'circle',
          symbolSize: 9,
          lineStyle: { width: 2, color: theme.main },
          itemStyle: {
            color: theme.main,
            borderColor: theme.surface,
            borderWidth: 2,
          },
        },
      ],
    },
    columns: ['ช่วงเวลา', 'คะแนนเฉลี่ย'],
    rows: points.map(({ averageRating }, index) => [
      names[index],
      averageRating?.toFixed(2) ?? '–',
    ]),
  };
}

function ratingPanel(data: ReviewStatistics, theme: ChartTheme): StatisticsPanel {
  const total = data.summary.totalReviews;
  return {
    id: 'ratings',
    title: 'สัดส่วนคะแนนรีวิว',
    description: 'ปัดเป็นดาวที่ใกล้ที่สุด · ต่ำกว่า 1 คะแนนนับเป็น 1 ดาว',
    height: 300,
    option: {
      ...base(theme),
      grid: { ...grid, right: 92 },
      tooltip: tooltip(theme, { trigger: 'item', valueFormatter: reviews }),
      xAxis: valueAxis(theme, { show: false }),
      yAxis: labelAxis(
        theme,
        data.ratings.map(({ stars }) => `${stars} ดาว`),
        {
          inverse: true,
          axisLabel: { color: theme.text, fontSize: 13 },
          axisLine: { show: false },
        },
      ),
      series: [
        {
          type: 'bar',
          name: 'จำนวน',
          data: data.ratings.map(({ count }) => count),
          barWidth: 22,
          itemStyle: { color: theme.main, borderRadius: [0, 4, 4, 0] },
          label: {
            show: true,
            position: 'right',
            color: theme.text,
            fontSize: 13,
            formatter: ({ value }: { value: number }) =>
              `${value} (${percent(value, total)})`,
          },
        },
      ],
    },
    columns: ['คะแนน', 'จำนวนรีวิว', 'สัดส่วน'],
    rows: data.ratings.map(({ stars, count }) => [
      `${stars} ดาว`,
      count,
      percent(count, total),
    ]),
  };
}

function activityPanel(
  data: ReviewStatistics,
  theme: ChartTheme,
): StatisticsPanel {
  const counts = new Map(
    data.activity.map((slot) => [`${slot.weekday}-${slot.startHour}`, slot.count]),
  );
  const count = (day: number, hour: number) => counts.get(`${day}-${hour}`) ?? 0;
  const max = Math.max(...counts.values());
  return {
    id: 'activity',
    title: 'วันและเวลาที่เขียนรีวิวบ่อยสุด',
    description: 'ยิ่งสีต่างจากพื้นมาก ยิ่งมีรีวิวมาก · เวลาไทย',
    height: 300,
    option: {
      ...base(theme),
      grid: { ...grid, right: 4, top: 4, bottom: 34 },
      tooltip: tooltip(theme, {
        formatter: ({ value }: { value: number[] }) =>
          `วัน${WEEKDAYS[value[1]]} ${slotName(HOURS[value[0]])}<br><b>${reviews(value[2])}</b>`,
      }),
      xAxis: labelAxis(
        theme,
        HOURS.map((hour) => `${pad(hour)}–${pad(hour + 3)}`),
        {
          axisLine: { show: false },
          axisLabel: { color: theme.dim, fontSize: 11, hideOverlap: true },
        },
      ),
      yAxis: labelAxis(theme, WEEKDAYS, {
        inverse: true,
        axisLine: { show: false },
      }),
      visualMap: colorScale(theme, max),
      series: [
        {
          type: 'heatmap',
          data: WEEKDAYS.flatMap((_, day) =>
            HOURS.map((hour, slot) => [slot, day, count(day, hour)]),
          ),
          itemStyle: {
            borderColor: theme.surface,
            borderWidth: 3,
            borderRadius: 5,
          },
          emphasis: { itemStyle: { borderColor: theme.text, borderWidth: 1 } },
        },
      ],
    },
    columns: ['วัน', ...HOURS.map((hour) => `${pad(hour)}–${pad(hour + 3)}`)],
    rows: WEEKDAYS.map((name, day) => [
      name,
      ...HOURS.map((hour) => count(day, hour)),
    ]),
  };
}

export function reviewYears(data: ReviewStatistics): string[] {
  return [...new Set(data.daily.map(({ date }) => date.slice(0, 4)))].reverse();
}

/** GitHub-style calendar: one year, or just the last 30 days. */
export function calendarPanel(
  data: ReviewStatistics,
  theme: ChartTheme,
  year: string,
): StatisticsPanel {
  const month = data.range === '30d';
  const days = month
    ? data.daily
    : data.daily.filter(({ date }) => date.startsWith(year));
  const max = Math.max(...days.map(({ count }) => count));
  const steps = colorSteps(theme, max);
  const last = days[days.length - 1].date;
  const start = Date.UTC(Number(year), 0, 1);
  return {
    id: 'calendar',
    title: 'ความสม่ำเสมอในการรีวิว',
    description: `${month ? '30 วันล่าสุด' : `ปี ${year}`} มีรีวิว ${days.length} วัน รวม ${reviews(
      days.reduce((sum, { count }) => sum + count, 0),
    )}`,
    height: 180,
    wide: true,
    legend: [{ label: '0', color: theme.empty }, ...steps],
    ...(!month && {
      minWidth: 860,
      focus: (Date.parse(last) - start) / (366 * 86400_000),
    }),
    option: {
      ...base(theme),
      tooltip: tooltip(theme, {
        formatter: ({ value }: { value: [string, number] }) =>
          `${thaiDate(value[0])}<br><b>${reviews(value[1])}</b>`,
      }),
      calendar: {
        range: month ? [data.from, data.to] : year,
        top: 26,
        ...(month
          ? { left: 'center', cellSize: [34, 20] }
          : { left: 38, right: 6, cellSize: ['auto', 20] }),
        splitLine: { show: false },
        itemStyle: {
          color: theme.empty,
          borderColor: theme.surface,
          borderWidth: 3,
        },
        yearLabel: { show: false },
        monthLabel: { nameMap: SHORT_MONTHS, color: theme.dim, fontSize: 12 },
        dayLabel: {
          firstDay: 1,
          nameMap: ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'],
          color: theme.dim,
          fontSize: 11,
        },
      },
      visualMap: { type: 'piecewise', show: false, pieces: steps },
      series: [
        {
          type: 'heatmap',
          coordinateSystem: 'calendar',
          data: days.map(({ date, count }) => [date, count]),
          itemStyle: { borderColor: theme.surface, borderWidth: 3 },
        },
      ],
    },
    columns: ['วันที่', 'จำนวนรีวิว'],
    rows: days.map(({ date, count }) => [thaiDate(date), count]),
  };
}

function sharePanel(data: ReviewStatistics, theme: ChartTheme): StatisticsPanel {
  const total = data.summary.totalReviews;
  const slices = donutSlices(data.categories, theme);
  const colorOrder = (color: string) =>
    [...theme.categories, theme.other].indexOf(color);
  const values = new Map(slices.map(({ name, value }) => [name, value]));
  return {
    id: 'share',
    title: 'หมวดที่ถูกรีวิวบ่อยสุด',
    description: 'สัดส่วนจำนวนรีวิวของแต่ละหมวดหนังสือ',
    height: 230 + slices.length * 26,
    option: {
      ...base(theme),
      tooltip: tooltip(theme, { trigger: 'item', valueFormatter: reviews }),
      title: {
        text: total.toLocaleString('en-US'),
        subtext: 'รีวิว',
        left: 'center',
        top: 76,
        itemGap: 2,
        textStyle: { color: theme.text, fontSize: 26, fontWeight: 650 },
        subtextStyle: { color: theme.dim, fontSize: 12 },
      },
      legend: {
        data: slices.map(({ name }) => name),
        orient: 'vertical',
        left: 'center',
        bottom: 0,
        itemGap: 12,
        itemWidth: 12,
        itemHeight: 12,
        icon: 'roundRect',
        selectedMode: false,
        textStyle: { color: theme.text, fontSize: 13 },
        formatter: (name: string) =>
          `${name.length > 24 ? name.slice(0, 23) + '…' : name}  ${values.get(name)} (${percent(values.get(name)!, total)})`,
      },
      series: [
        {
          type: 'pie',
          name: 'จำนวนรีวิว',
          center: ['50%', 104],
          radius: [64, 96],
          label: { show: false },
          itemStyle: { borderColor: theme.surface, borderWidth: 2 },
          // Ring order follows the palette order, whose neighbors are easy to
          // tell apart; the legend lists the largest category first.
          data: [...slices]
            .sort((a, b) => colorOrder(a.color) - colorOrder(b.color))
            .map(({ name, value, color }) => ({
              name,
              value,
              itemStyle: { color },
            })),
        },
      ],
    },
    columns: ['หมวดหนังสือ', 'จำนวนรีวิว', 'สัดส่วน'],
    rows: data.categories.map(({ name, count }) => [
      name,
      count,
      percent(count, total),
    ]),
  };
}

function categoryRatingPanel(
  data: ReviewStatistics,
  theme: ChartTheme,
): StatisticsPanel {
  const categories = [...data.categories].sort(
    (a, b) => b.averageRating - a.averageRating,
  );
  return {
    id: 'category-rating',
    title: 'คะแนนเฉลี่ยแยกตามหมวดหนังสือ',
    description: 'คะแนนเต็ม 5 · เรียงจากคะแนนสูงสุด',
    height: Math.max(230, 50 + categories.length * 62),
    option: {
      ...base(theme),
      grid: { ...grid, right: 44 },
      tooltip: tooltip(theme, { trigger: 'item', valueFormatter: rating }),
      xAxis: valueAxis(theme, { min: 0, max: 5, interval: 1 }),
      yAxis: labelAxis(
        theme,
        categories.map(({ name }) => name),
        {
          inverse: true,
          axisLabel: {
            color: theme.text,
            fontSize: 13,
            lineHeight: 18,
            width: 112,
            overflow: 'truncate',
            formatter: (name: string, index: number) =>
              `${name}\n${reviews(categories[index].count)}`,
          },
        },
      ),
      series: [
        {
          type: 'bar',
          name: 'คะแนนเฉลี่ย',
          barWidth: 22,
          data: categories.map((category) => ({
            value: category.averageRating,
            itemStyle: {
              color: categoryColor(category, theme),
              borderRadius: [0, 4, 4, 0],
            },
          })),
          label: {
            show: true,
            position: 'right',
            color: theme.text,
            fontSize: 13,
            formatter: ({ value }: { value: number }) => value.toFixed(2),
          },
        },
      ],
    },
    columns: ['หมวดหนังสือ', 'คะแนนเฉลี่ย', 'จำนวนรีวิว'],
    rows: categories.map(({ name, averageRating, count }) => [
      name,
      averageRating.toFixed(2),
      count,
    ]),
  };
}

/** Every card in page order. Call only when there is at least one review. */
export function statisticsPanels(
  data: ReviewStatistics,
  theme: ChartTheme,
  year: string,
): StatisticsPanel[] {
  return [
    countPanel(data, theme),
    trendPanel(data, theme),
    ratingPanel(data, theme),
    activityPanel(data, theme),
    calendarPanel(data, theme, year),
    sharePanel(data, theme),
    categoryRatingPanel(data, theme),
  ];
}
