import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  inject,
} from '@angular/core';
import { ECharts, EChartsCoreOption, init, use } from 'echarts/core';
import { BarChart, HeatmapChart, LineChart, PieChart } from 'echarts/charts';
import {
  CalendarComponent,
  GridComponent,
  LegendComponent,
  TitleComponent,
  TooltipComponent,
  VisualMapComponent,
} from 'echarts/components';
import { SVGRenderer } from 'echarts/renderers';

// Only the parts used on this page are bundled.
use([
  BarChart,
  LineChart,
  PieChart,
  HeatmapChart,
  GridComponent,
  CalendarComponent,
  TooltipComponent,
  LegendComponent,
  TitleComponent,
  VisualMapComponent,
  SVGRenderer,
]);

/** Draws one ECharts option and follows the size of its container. */
@Component({
  selector: 'rb-chart',
  standalone: true,
  template: '',
  styles: ':host { display: block; width: 100%; }',
  host: { role: 'img', '[attr.aria-label]': 'label', '[style.height.px]': 'height' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChartComponent implements OnChanges, OnDestroy {
  @Input({ required: true }) option!: EChartsCoreOption;
  @Input({ required: true }) label = '';
  @Input() height = 300;
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly zone = inject(NgZone);
  private chart?: ECharts;
  private observer?: ResizeObserver;

  ngOnChanges(): void {
    this.zone.runOutsideAngular(() => {
      const host = this.element.nativeElement;
      host.style.height = `${this.height}px`;
      if (!this.chart) {
        this.chart = init(host, null, { renderer: 'svg' });
        this.observer = new ResizeObserver(() => this.chart?.resize());
        this.observer.observe(host);
      }
      const animation = !matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.chart.setOption({ ...this.option, animation }, { notMerge: true });
      this.chart.resize();
    });
  }
  ngOnDestroy(): void {
    this.observer?.disconnect();
    this.chart?.dispose();
  }
}
