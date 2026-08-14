import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { PokemonStat } from '../../models/pokemon.model';

interface RadarPoint {
  x: number;
  y: number;
  labelX: number;
  labelY: number;
  label: string;
  value: number;
}

const SIZE = 220;
const CENTER = SIZE / 2;
const RADIUS = 85;
const MAX_STAT = 180; // comfortably above most base stats for readable scaling

const STAT_LABELS: Record<string, string> = {
  hp: 'HP',
  attack: 'ATK',
  defense: 'DEF',
  'special-attack': 'SpA',
  'special-defense': 'SpD',
  speed: 'SPE',
};

const STAT_ORDER = ['hp', 'attack', 'defense', 'special-attack', 'special-defense', 'speed'];

/**
 * Self-contained animated SVG radar chart for a Pokémon's six base stats.
 * Built without an external charting library to avoid dependency-version
 * risk; CSS transitions on the polygon `points` attribute + SMIL-free
 * transform give the "animate on selection change" requirement for free
 * because Angular re-renders the same <polygon> element on @if/@for reuse.
 */
@Component({
  selector: 'app-stat-radar-chart',
  standalone: true,
  templateUrl: './stat-radar-chart.component.html',
  styleUrl: './stat-radar-chart.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatRadarChartComponent {
  readonly stats = input.required<PokemonStat[]>();

  readonly viewBox = `0 0 ${SIZE} ${SIZE}`;
  readonly gridLevels = [0.25, 0.5, 0.75, 1];

  readonly points = computed<RadarPoint[]>(() => {
    const ordered = STAT_ORDER.map(
      (name) => this.stats().find((s) => s.name === name) ?? { name, baseStat: 0 },
    );
    const count = ordered.length;

    return ordered.map((stat, i) => {
      const angle = (Math.PI * 2 * i) / count - Math.PI / 2;
      const ratio = Math.min(stat.baseStat / MAX_STAT, 1);
      const x = CENTER + Math.cos(angle) * RADIUS * ratio;
      const y = CENTER + Math.sin(angle) * RADIUS * ratio;
      const labelX = CENTER + Math.cos(angle) * (RADIUS + 22);
      const labelY = CENTER + Math.sin(angle) * (RADIUS + 22);
      return {
        x,
        y,
        labelX,
        labelY,
        label: STAT_LABELS[stat.name as string] ?? stat.name,
        value: stat.baseStat,
      };
    });
  });

  readonly polygonPoints = computed(() => this.points().map((p) => `${p.x},${p.y}`).join(' '));

  gridPolygon(level: number): string {
    return STAT_ORDER.map((_, i) => {
      const angle = (Math.PI * 2 * i) / STAT_ORDER.length - Math.PI / 2;
      const x = CENTER + Math.cos(angle) * RADIUS * level;
      const y = CENTER + Math.sin(angle) * RADIUS * level;
      return `${x},${y}`;
    }).join(' ');
  }
}
