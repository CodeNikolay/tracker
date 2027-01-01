/*
 * Draws the charts as SVG. Every chart uses one accent colour; charts with several parts
 * use shades of it. Colours are names of CSS variables without the dashes, see css/themes.css.
 */

const SHADES = {
  main: ['main-light', 'main', 'main-dark'],
  second: ['second-lightest', 'second', 'second-dark', 'second-light', 'second-darkest'],
  meals: ['second-lightest', 'second-light', 'second', 'second-dark'],
};

const noEntries = () => `<p class="empty">${t('No entries in this period yet.')}</p>`;

const cssColour = (name) => `var(--${name})`;

/* ---------- Bars in a list ---------- */

/** `rows` is a list of { label, value, text, tooltip }. A full bar equals `maximum`. */
function barList(rows, colour, maximum = 100) {
  if (!rows.length) return noEntries();
  const items = rows.map(
    (row) => `
      <div data-tooltip="${escapeHtml(row.tooltip)}">
        <span>${escapeHtml(row.label)}</span>
        <div class="bar"><i style="width: ${Math.min(100, (row.value / maximum) * 100)}%"></i></div>
        <span>${escapeHtml(row.text)}</span>
      </div>`,
  );
  return `<div class="bar-list" style="--bar-colour: ${cssColour(colour)}">${items.join('')}</div>`;
}

function chartLegend(names, colours) {
  const items = names.map(
    (name, index) =>
      `<span><i style="background: ${cssColour(colours[index])}"></i>${escapeHtml(name)}</span>`,
  );
  return `<div class="legend">${items.join('')}</div>`;
}

/* ---------- Donut ---------- */

const DONUT = { centre: 88, outerRadius: 84, innerRadius: 56 };

function donutPoint(radius, angle) {
  const x = DONUT.centre + radius * Math.sin(angle);
  const y = DONUT.centre - radius * Math.cos(angle);
  return `${x.toFixed(2)} ${y.toFixed(2)}`;
}

function donutSegmentPath(start, end) {
  const { outerRadius, innerRadius } = DONUT;
  const isFullCircle = end - start > Math.PI * 2 - 0.01;
  if (isFullCircle) return 'M88 4a84 84 0 1 1-.01 0zM88 32a56 56 0 1 0 .01 0z';

  const gap = Math.min(0.016, (end - start) / 4);
  const from = start + gap;
  const to = end - gap;
  const isLargeArc = to - from > Math.PI ? 1 : 0;
  return [
    `M${donutPoint(outerRadius, from)}`,
    `A${outerRadius} ${outerRadius} 0 ${isLargeArc} 1 ${donutPoint(outerRadius, to)}`,
    `L${donutPoint(innerRadius, to)}`,
    `A${innerRadius} ${innerRadius} 0 ${isLargeArc} 0 ${donutPoint(innerRadius, from)}Z`,
  ].join('');
}

/** `parts` is a list of { label, value, text }. */
function donut({ parts, colours, centreValue, centreUnit, emptyText }) {
  const total = sum(parts.map((part) => part.value));
  if (!total) return emptyText ? `<p class="empty">${emptyText}</p>` : noEntries();

  const percent = (part) => `${formatNumber((part.value / total) * 100)}%`;
  let angle = 0;
  const segments = parts.map((part, index) => {
    const start = angle;
    angle += (part.value / total) * Math.PI * 2;
    if (!part.value) return '';
    return `
      <path d="${donutSegmentPath(start, angle)}" fill="${cssColour(colours[index])}"
        fill-rule="evenodd"
        data-tooltip="${escapeHtml(`${part.label}\n${part.text} · ${percent(part)}`)}" />`;
  });
  const legendItems = parts.map(
    (part, index) => `
      <li>
        <i style="background: ${cssColour(colours[index])}"></i>
        <span>${escapeHtml(part.label)}</span>
        <span class="muted">${escapeHtml(part.text)}</span>
        <span>${percent(part)}</span>
      </li>`,
  );
  const description = parts.map((part) => `${part.label} ${percent(part)}`).join(', ');

  return `
    <div class="donut">
      <svg viewBox="0 0 176 176" role="img" aria-label="${escapeHtml(description)}">
        ${segments.join('')}
        <text class="value" x="88" y="93">${escapeHtml(centreValue)}</text>
        <text x="88" y="111">${escapeHtml(centreUnit)}</text>
      </svg>
      <ul>${legendItems.join('')}</ul>
    </div>`;
}

/* ---------- Line and bar plots ---------- */

const PLOT_HEIGHT = 210;
const PLOT_MARGIN = { top: 20, bottom: 26 };
const CHARACTER_WIDTH = 8;
const HOUR_LABEL_STEPS = [1, 2, 3, 6, 12, 24];

/** Round axis values that cover the range from `low` to `high`. */
function axisTicks(low, high) {
  const roughStep = (high - low) / 4 || 1;
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const step = [1, 2, 2.5, 5, 10]
    .map((factor) => factor * magnitude)
    .find((candidate) => candidate >= roughStep * 0.999);
  const ticks = [];
  let value = Math.floor(low / step) * step;
  while (true) {
    ticks.push(Number(value.toFixed(6)));
    if (value >= high - 1e-9) return ticks;
    value += step;
  }
}

/** Sizes and scales shared by all parts of a plot. */
function plotScale(element, plot) {
  const values = plot.points.map((point) => point.value).filter((value) => value != null);
  const high = Math.max(...values, plot.goal || 0);
  const low = plot.startsAtLowest ? Math.min(...values) : 0;
  const ticks = plot.isPercent
    ? [0, 25, 50, 75, 100]
    : axisTicks(low, high === low ? low + 1 : high);

  const longestTick = Math.max(3, ...ticks.map((tick) => formatNumber(tick, 2).length));
  const width = element.clientWidth;
  const left = 14 + CHARACTER_WIDTH * longestTick;
  const right = width - (plot.isLine ? 44 : 8);
  const bottom = PLOT_HEIGHT - PLOT_MARGIN.bottom;
  const step = (right - left) / plot.points.length;
  const [lowest, highest] = [ticks[0], ticks.at(-1)];
  const unitHeight = (bottom - PLOT_MARGIN.top) / (highest - lowest);

  return {
    ticks,
    width,
    left,
    right,
    bottom,
    step,
    unitHeight,
    x: (index) => left + step * (index + 0.5),
    y: (value) => bottom - (value - lowest) * unitHeight,
  };
}

function plotAxes(plot, scale) {
  const { left, right, step } = scale;
  const gridLines = scale.ticks.map((tick) => {
    const y = scale.y(tick);
    return `
      <line x1="${left}" x2="${right}" y1="${y}" y2="${y}" stroke="var(--line)" />
      <text x="${left - 8}" y="${y + 4}" text-anchor="end">${formatNumber(tick, 2)}</text>`;
  });

  const lastIndex = plot.points.length - 1;
  const roomyStep = Math.max(1, Math.ceil(54 / step));
  const labelEvery = plot.isDayOfHours
    ? HOUR_LABEL_STEPS.find((steps) => steps >= roomyStep)
    : roomyStep;
  const labels = plot.points.map((point, index) => {
    const isShown = plot.isDayOfHours
      ? index % labelEvery === 0
      : (lastIndex - index) % labelEvery === 0 && scale.x(index) > left + 12;
    if (!isShown) return '';
    const alignsToEnd = index === lastIndex && step < 40 && !plot.isLine;
    return `
      <text x="${scale.x(index)}" y="${PLOT_HEIGHT - 6}"
        text-anchor="${alignsToEnd ? 'end' : 'middle'}">${escapeHtml(point.label)}</text>`;
  });
  return gridLines.join('') + labels.join('');
}

function plotLine(plot, scale) {
  const colour = cssColour(plot.colour);
  let path = '';
  let isDrawing = false;
  let lastIndex = 0;
  plot.points.forEach((point, index) => {
    if (point.value == null) {
      if (!plot.connectsGaps) isDrawing = false;
      return;
    }
    path += `${isDrawing ? 'L' : 'M'}${scale.x(index)} ${scale.y(point.value)}`;
    isDrawing = true;
    lastIndex = index;
  });

  const lastValue = plot.points[lastIndex].value;
  const [x, y] = [scale.x(lastIndex), scale.y(lastValue)];
  return `
    <path d="${path}" fill="none" stroke="${colour}" stroke-width="2"
      stroke-linejoin="round" stroke-linecap="round" />
    <circle cx="${x}" cy="${y}" r="5" fill="${colour}" stroke="var(--card)" stroke-width="2" />
    <text class="value" x="${x + 9}" y="${y + 4}">${formatNumber(lastValue, plot.decimals)}</text>`;
}

/** Marks the day under the pointer in a line plot. Bars are highlighted themselves. */
const plotHighlight = (scale) => `
  <rect class="highlight" y="${PLOT_MARGIN.top}" height="${scale.bottom - PLOT_MARGIN.top}"
    width="${Math.max(scale.step, 2)}" fill="var(--text)" opacity="0" />`;

/** A bar with rounded upper corners. */
function barPath(x, width, top, bottom, radius) {
  const flatWidth = width - 2 * radius;
  return (
    `M${x} ${bottom}V${top + radius}q0 ${-radius} ${radius} ${-radius}` +
    `h${flatWidth}q${radius} 0 ${radius} ${radius}V${bottom}z`
  );
}

function plotBars(plot, scale) {
  const width = clamp(scale.step - 2, 1, 24);
  const lastFilledIndex = plot.points.findLastIndex((point) => point.value);
  const bars = plot.points.map((point, index) => {
    if (!point.value) return '';
    const x = scale.x(index) - width / 2;
    const column = (content) => `<g class="column" data-index="${index}">${content}</g>`;
    if (point.parts) return column(stackedBar(point.parts, plot.partColours, x, width, scale));
    const top = scale.y(point.value);
    const radius = Math.min(4, width / 2, scale.bottom - top);
    const opacity = index === lastFilledIndex && !plot.isDayOfHours ? 1 : 0.72;
    const path = barPath(x, width, top, scale.bottom, radius);
    return column(`<path d="${path}" fill="${cssColour(plot.colour)}" opacity="${opacity}" />`);
  });
  return bars.join('');
}

function stackedBar(parts, colours, x, width, scale) {
  const topPart = parts.findLastIndex((value) => value > 0);
  let bottom = scale.bottom;
  const segments = parts.map((value, index) => {
    if (!value) return '';
    const height = value * scale.unitHeight;
    const isTop = index === topPart;
    const gap = isTop || height < 4 ? 0 : 1.5;
    const radius = isTop ? Math.min(4, width / 2, height) : 0;
    const path = barPath(x, width, bottom - height + gap, bottom, radius);
    bottom -= height;
    return `<path d="${path}" fill="${cssColour(colours[index])}" />`;
  });
  return segments.join('');
}

/** The goal is only a dashed line. Its number is shown when the pointer is on it. */
function plotGoal(plot, scale) {
  const y = scale.y(plot.goal);
  return `
    <line class="goal" x1="${scale.left}" x2="${scale.right}" y1="${y}" y2="${y}" stroke-width="1.5"
      stroke-dasharray="6 4"
      stroke="color-mix(in srgb, ${cssColour(plot.colour)} 60%, var(--text))" />`;
}

function plotTooltip(plot, point) {
  const unit = plot.unit === '%' ? '%' : ` ${plot.unit}`;
  const lines = [point.title || point.label];
  if (point.value == null) lines.push(t('no entry'));
  else lines.push(`${formatNumber(point.value, plot.decimals)}${unit}`);
  if (point.parts && point.value) {
    plot.partNames.forEach((name, index) => {
      if (point.parts[index]) lines.push(`${name}: ${formatNumber(point.parts[index])}${unit}`);
    });
  }
  return lines.join('\n');
}

/**
 * Draws a plot into `element`.
 *
 * plot: { name, points, unit, colour, goal, decimals, isLine, isPercent, startsAtLowest,
 *         connectsGaps, partNames, partColours, isDayOfHours }
 * `isDayOfHours` has one point for each hour instead of each day, so the last one is nothing special.
 * point: { label, title, value, parts }
 */
function drawPlot(element, options) {
  if (!element.clientWidth) return;
  const plot = { colour: 'main', decimals: 0, ...options };
  if (!plot.points.some((point) => point.value != null)) {
    element.innerHTML = noEntries();
    return;
  }

  const scale = plotScale(element, plot);
  const label = t('{name}. Use the arrow keys to read single values.', { name: plot.name });
  element.innerHTML = `
    <svg height="${PLOT_HEIGHT}" viewBox="0 0 ${scale.width} ${PLOT_HEIGHT}"
      preserveAspectRatio="none" tabindex="0" role="img"
      aria-label="${escapeHtml(label)}">
      ${plotAxes(plot, scale)}
      ${plot.isLine ? plotHighlight(scale) + plotLine(plot, scale) : plotBars(plot, scale)}
      ${plot.goal ? plotGoal(plot, scale) : ''}
    </svg>`;
  addPlotInteraction(element.firstElementChild, plot, scale);
}

const GOAL_REACH = 7; // pixels above and below the line of the goal

function addPlotInteraction(svg, plot, scale) {
  const highlight = svg.querySelector('.highlight');
  const columns = [...svg.querySelectorAll('.column')];
  const goalLine = svg.querySelector('.goal');
  let currentIndex = plot.points.length;

  /** The other columns become pale, like the other parts of a donut. */
  function highlightPoint(index) {
    const current = columns.find((column) => Number(column.dataset.index) === index);
    svg.classList.toggle('has-active-column', Boolean(current));
    columns.forEach((column) => column.classList.toggle('active', column === current));
    highlight?.setAttribute('x', scale.x(index) - scale.step / 2);
    highlight?.setAttribute('opacity', index < 0 ? 0 : 0.09);
  }

  function showPoint(index) {
    currentIndex = clamp(index, 0, plot.points.length - 1);
    const point = plot.points[currentIndex];
    const box = svg.getBoundingClientRect();
    const y = point.value == null ? PLOT_MARGIN.top + 40 : scale.y(point.value);
    goalLine?.classList.remove('active');
    highlightPoint(currentIndex);
    showTooltip(plotTooltip(plot, point), box.left + scale.x(currentIndex), box.top + y);
  }

  function showGoal(x) {
    const box = svg.getBoundingClientRect();
    const unit = plot.unit === '%' ? '%' : ` ${plot.unit}`;
    const text = `${t('Goal')}: ${formatNumber(plot.goal, plot.decimals)}${unit}`;
    highlightPoint(-1);
    goalLine.classList.add('active');
    showTooltip(text, box.left + x, box.top + scale.y(plot.goal));
  }

  function showAtPointer(event) {
    const box = svg.getBoundingClientRect();
    const x = event.clientX - box.left;
    const isOnGoal =
      goalLine && Math.abs(event.clientY - box.top - scale.y(plot.goal)) <= GOAL_REACH;
    if (isOnGoal) showGoal(x);
    else showPoint(Math.floor((x - scale.left) / scale.step));
  }

  function hidePoint() {
    highlightPoint(-1);
    goalLine?.classList.remove('active');
    hideTooltip();
  }

  svg.onpointermove = showAtPointer;
  svg.onpointerdown = showAtPointer;
  svg.onpointerleave = hidePoint;
  svg.onblur = hidePoint;
  svg.onkeydown = (event) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    showPoint(currentIndex + step);
  };
}
