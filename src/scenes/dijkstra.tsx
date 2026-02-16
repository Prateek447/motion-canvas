import {
  makeScene2D,
  Code,
  Txt,
  Layout,
  Circle,
  Line,
  Rect,
  lines,
  LezerHighlighter,
} from '@motion-canvas/2d';
import { all, createRef, waitFor, waitUntil } from '@motion-canvas/core';
import { parser } from '@lezer/java';
import { HighlightStyle } from '@codemirror/language';
import { tags as t } from '@lezer/highlight';

// Premium code theme (same as bubble sort)
const javaCodeStyle = HighlightStyle.define([
  { tag: t.keyword, color: '#b392f0' },
  { tag: [t.function(t.variableName), t.definition(t.variableName)], color: '#0096FF' },
  { tag: [t.variableName], color: '#f07178' },
  { tag: [t.string], color: '#9ccc65' },
  { tag: [t.number], color: '#ffb74d' },
  { tag: [t.comment], color: '#6a737d', fontStyle: 'italic' },
  { tag: [t.brace, t.paren], color: '#b0bec5' },
  { tag: [t.operator], color: '#0096FF' },
  { tag: [t.typeName, t.className], color: '#ffcb6b' },
  { tag: [t.propertyName], color: '#0096FF' },
  { tag: [t.tagName], color: '#f07178' },
  { tag: [t.squareBracket], color: '#b0bec5' },
]);

const javaHighlighter = new LezerHighlighter(parser, javaCodeStyle);

// 1 row, 3 columns: Graph (left) | Distance table | Code (right)
const COLUMN_WIDTH = 640;
const GRAPH_SECTION_X = -720;   // graph shifted left
const TABLE_SECTION_X = 0;      // center column (middle)
const CODE_SECTION_X = 720;     // code shifted right
const CODE_WIDTH = 400;
const CODE_FONT_SIZE = 18;
const SEPARATOR_X_LEFT = -360;  // between graph and table
const SEPARATOR_X_RIGHT = 360;  // between table and code

const NODE_NAMES = ['A', 'B', 'C', 'D', 'E', 'F', 'G'] as const;
const UNVISITED_FILL = '#2d3748';
const EXPLORED_FILL = '#0096FF';
const EDGE_STROKE = '#4a5568';
const EDGE_HIGHLIGHT = '#0096FF';
const DIST_NUMBER_FILL = '#ffb74d';
const INFINITY_FILL = '#b392f0';
const NODE_RADIUS = 38;
const NODE_DIST_FONT_SIZE = 22; // distance / infinity under each node (was 16)
const DIM_OPACITY = 0.45;
const EDGE_DIM_OPACITY = 0.35;
const TABLE_SECTION_Y = 0; // center column vertical center
const TABLE_FONT_SIZE = 22;
const TABLE_HEADER_FONT = 24;
const TABLE_COL1_WIDTH = 48;   // Town
const TABLE_COL2_WIDTH = 120; // Shortest time (one line, with left/right space)
const TABLE_COL3_WIDTH = 92;  // Status
const TABLE_COL_GAP = 32;
const TABLE_STATUS_LEFT_SPACE = 16; // extra space left of Status column
const TABLE_ROW_GAP = 20;
const TABLE_OFFSET_X = -28; // move table slightly left
const STEP_LABEL_Y = -265;
const STEP_LABEL_FONT = 18;

// Graph from image: A left (source), B right (dest), E center; A—C(3), A—E(2), A—F(5), B—D(1), B—E(2), B—G(2), C—D(4), C—E(1), E—F(3), F—G(5)
const NODE_POSITIONS: Record<string, { x: number; y: number }> = {
  A: { x: -240, y: 0 },
  B: { x: 260, y: 0 },
  E: { x: 0, y: -20 },
  C: { x: -140, y: -180 },
  D: { x: 120, y: -200 },
  F: { x: -120, y: 140 },
  G: { x: 200, y: 160 },
};

const EDGES: { from: string; to: string; weight: number }[] = [
  { from: 'A', to: 'C', weight: 3 },
  { from: 'A', to: 'E', weight: 2 },
  { from: 'A', to: 'F', weight: 5 },
  { from: 'B', to: 'D', weight: 1 },
  { from: 'B', to: 'E', weight: 2 },
  { from: 'B', to: 'G', weight: 2 },
  { from: 'C', to: 'D', weight: 4 },
  { from: 'C', to: 'E', weight: 1 },
  { from: 'E', to: 'F', weight: 3 },
  { from: 'F', to: 'G', weight: 5 },
];

// Pseudocode: init, dist[v]=INF on own line, minUnexploredByDist expanded (keyframes 0–15)
const DIJKSTRA_CODE = `dist[source] = 0;
for (int v = 0; v < n; v++)
  dist[v] = INF;
while (!explored.contains(dest)) {
  int u = -1, minD = INF;
  for (int v = 0; v < n; v++)
    if (!explored.contains(v) && dist[v] < minD) {
      minD = dist[v];
      u = v;
    }
  explored.add(u);
  for (int v : adj.get(u)) {
    int alt = dist[u] + weight(u, v);
    if (alt < dist[v]) {
      dist[v] = alt;
      prev[v] = u;
    }
  }
}`;

interface Keyframe {
  t: number;
  line: number;
  exploredNode?: string | null;
  distances?: Record<string, number | null>;
  highlightEdge?: [string, string];
  currentStep?: string;
}

const INF: Record<string, number | null> = { A: null, B: null, C: null, D: null, E: null, F: null, G: null };
function dist(overrides: Record<string, number | null>): Record<string, number | null> {
  return { ...INF, ...overrides };
}

// Keyframes for new graph: shortest A→B is A—E—B with cost 4
const AUDIO_KEYFRAMES: Keyframe[] = [
  { t: 1, line: 0, distances: dist({ A: 0, B: null, C: null, D: null, E: null, F: null, G: null }) },
  { t: 22, line: 0 },
  { t: 33, line: 0 },
  { t: 52, line: 2 },
  { t: 97, line: 2, distances: dist({ A: 0, B: null, C: null, D: null, E: null, F: null, G: null }) },
  { t: 117, line: 3 },
  { t: 137, line: 6 },
  { t: 157, line: 10, highlightEdge: ['A', 'C'], distances: dist({ A: 0, C: 3, E: 2, F: 5 }), currentStep: 'Updating from A' },
  { t: 177, line: 11 },
  { t: 197, line: 13, highlightEdge: ['A', 'E'], currentStep: 'Updating from A' },
  { t: 209, line: 13, highlightEdge: ['A', 'F'], currentStep: 'Updating from A' },
  { t: 229, line: 10, exploredNode: 'A' },
  { t: 249, line: 6, exploredNode: 'E', distances: dist({ A: 0, C: 3, E: 2, F: 5, B: 4 }), highlightEdge: ['E', 'B'], currentStep: 'Updating from E' },
  { t: 269, line: 11, highlightEdge: ['E', 'B'], currentStep: 'Updating from E' },
  { t: 289, line: 13, currentStep: 'Updating from E' },
  { t: 309, line: 10, exploredNode: 'E' },
  { t: 329, line: 6, exploredNode: 'B', currentStep: 'Done: 4 min A to B' },
  { t: 349, line: 10 },
  { t: 369, line: 6 },
  { t: 389, line: 10 },
  { t: 409, line: 6 },
  { t: 429, line: 10 },
  { t: 449, line: 6 },
  { t: 461, line: 18 },
];

export default makeScene2D(function* (view) {
  const codeRef = createRef<Code>();
  const codePanelRef = createRef<Layout>();
  const graphRef = createRef<Layout>();
  const tableRef = createRef<Layout>();
  const stepLabelRef = createRef<Txt>();
  const endSectionRef = createRef<Layout>();
  const nodeRefs: Record<string, ReturnType<typeof createRef<Circle>>> = {};
  const nodeContainerRefs: Record<string, ReturnType<typeof createRef<Layout>>> = {};
  const distRefs: Record<string, ReturnType<typeof createRef<Txt>>> = {};
  const tableDistRefs: Record<string, ReturnType<typeof createRef<Txt>>> = {};
  const tableStatusRefs: Record<string, ReturnType<typeof createRef<Txt>>> = {};
  const edgeRefs: Array<ReturnType<typeof createRef<Line>>> = [];
  NODE_NAMES.forEach((id) => {
    nodeRefs[id] = createRef<Circle>();
    nodeContainerRefs[id] = createRef<Layout>();
    distRefs[id] = createRef<Txt>();
    tableDistRefs[id] = createRef<Txt>();
    tableStatusRefs[id] = createRef<Txt>();
  });
  EDGES.forEach(() => edgeRefs.push(createRef<Line>()));

  // Column 3 (right): code panel (ref for scale pulse animation)
  view.add(
    <Layout ref={codePanelRef} direction="column" x={CODE_SECTION_X} y={0} alignItems="center" justifyContent="center" layout>
      <Code
        ref={codeRef}
        highlighter={javaHighlighter}
        code={DIJKSTRA_CODE}
        fontSize={CODE_FONT_SIZE}
        width={CODE_WIDTH}
      />
    </Layout>,
  );

  // End section
  const END_FONT_SIZE = 32;
  view.add(
    <Layout ref={endSectionRef} x={0} y={0} direction="column" gap={8} alignItems="center" opacity={0} layout>
      <Txt text="{" fontSize={END_FONT_SIZE} fill="#abb2bf" />
      <Layout direction="row" gap={4} alignItems="center" layout>
        <Txt text="Subscribe" fontSize={END_FONT_SIZE} fill="#e06c75" fontWeight={600} />
        <Txt text=" Us" fontSize={END_FONT_SIZE} fill="#abb2bf" />
      </Layout>
      <Txt text="Thanks for watching" fontSize={END_FONT_SIZE} fill="#abb2bf" />
      <Txt text="}" fontSize={END_FONT_SIZE} fill="#abb2bf" />
    </Layout>,
  );

  // Column 1 (left): step label above graph
  view.add(
    <Txt ref={stepLabelRef} x={GRAPH_SECTION_X} y={STEP_LABEL_Y} text="" fontSize={STEP_LABEL_FONT} fill="#0096FF" fontWeight={600} />,
  );

  // Column 1 (left): graph (scaled to fit within column, no overlap with table)
  const GRAPH_SCALE = 0.72;
  view.add(
    <Layout ref={graphRef} layout={false} x={GRAPH_SECTION_X} y={0} scale={GRAPH_SCALE}>
      {EDGES.map((e, i) => {
        const p1 = NODE_POSITIONS[e.from];
        const p2 = NODE_POSITIONS[e.to];
        const midX = (p1.x + p2.x) / 2;
        const midY = (p1.y + p2.y) / 2;
        return (
          <Layout key={`edge-${e.from}-${e.to}`}>
            <Line
              ref={edgeRefs[i]}
              points={[[p1.x, p1.y], [p2.x, p2.y]]}
              stroke={EDGE_STROKE}
              lineWidth={2}
            />
            <Rect x={midX} y={midY} width={36} height={26} fill="rgba(0,0,0,0.75)" radius={6} />
            <Txt text={String(e.weight)} x={midX} y={midY} fontSize={20} fill="#ffb74d" fontWeight={700} />
          </Layout>
        );
      })}
      {NODE_NAMES.map((id) => {
        const pos = NODE_POSITIONS[id];
        return (
          <Layout key={`node-${id}`} ref={nodeContainerRefs[id]} x={pos.x} y={pos.y} layout={false}>
            <Circle
              ref={nodeRefs[id]}
              size={NODE_RADIUS * 2}
              fill={id === 'A' ? EXPLORED_FILL : UNVISITED_FILL}
            />
            <Txt text={id} y={0} fontSize={18} fill="#e2e8f0" fontWeight={700} />
            <Txt ref={distRefs[id]} text={id === 'A' ? '0' : '∞'} y={NODE_RADIUS + 16} fontSize={NODE_DIST_FONT_SIZE} fill={id === 'A' ? DIST_NUMBER_FILL : INFINITY_FILL} />
          </Layout>
        );
      })}
    </Layout>,
  );

  // Column 2 (center): distance table (clear headings, distinct rows)
  const tableContentWidth = TABLE_COL1_WIDTH + TABLE_COL_GAP + TABLE_COL2_WIDTH + TABLE_COL_GAP + TABLE_STATUS_LEFT_SPACE + TABLE_COL3_WIDTH;
  view.add(
    <Layout ref={tableRef} x={TABLE_SECTION_X + TABLE_OFFSET_X} y={TABLE_SECTION_Y} layout={false}>
      <Rect width={tableContentWidth + 32} height={300} fill="rgba(0,0,0,0.55)" radius={10} />
      <Layout direction="column" gap={TABLE_ROW_GAP} alignItems="start" layout x={0} y={0}>
        <Layout direction="row" gap={0} alignItems="center" layout>
          <Txt text="Town" fontSize={TABLE_HEADER_FONT} fill="#e2e8f0" fontWeight={700} width={TABLE_COL1_WIDTH} textAlign="center" />
          <Layout width={TABLE_COL_GAP} layout />
          <Txt text="Shortest time" fontSize={TABLE_HEADER_FONT} fill="#e2e8f0" fontWeight={700} width={TABLE_COL2_WIDTH} textAlign="center" />
          <Layout width={TABLE_COL_GAP + TABLE_STATUS_LEFT_SPACE} layout />
          <Txt text="Status" fontSize={TABLE_HEADER_FONT} fill="#e2e8f0" fontWeight={700} width={TABLE_COL3_WIDTH} textAlign="left" />
        </Layout>
        <Rect width={tableContentWidth} height={2} fill="#4a5568" opacity={0.6} />
        {NODE_NAMES.map((id) => (
          <Layout key={`row-${id}`} direction="row" gap={0} alignItems="center" layout>
            <Txt text={id} fontSize={TABLE_FONT_SIZE} fill="#e2e8f0" fontWeight={600} width={TABLE_COL1_WIDTH} textAlign="center" />
            <Layout width={TABLE_COL_GAP} layout />
            <Txt ref={tableDistRefs[id]} text={id === 'A' ? '0' : '∞'} fontSize={TABLE_FONT_SIZE} fill={id === 'A' ? DIST_NUMBER_FILL : INFINITY_FILL} fontWeight={600} width={TABLE_COL2_WIDTH} textAlign="center" />
            <Layout width={TABLE_COL_GAP + TABLE_STATUS_LEFT_SPACE} layout />
            <Txt ref={tableStatusRefs[id]} text={id === 'A' ? 'Visited' : 'Unvisited'} fontSize={TABLE_FONT_SIZE - 2} fill={id === 'A' ? '#0096FF' : '#718096'} fontWeight={500} width={TABLE_COL3_WIDTH} textAlign="left" />
          </Layout>
        ))}
      </Layout>
    </Layout>,
  );

  // Vertical separators between columns
  view.add(
    <Line
      points={[[SEPARATOR_X_LEFT, -540], [SEPARATOR_X_LEFT, 540]]}
      stroke="#4a5568"
      lineWidth={1}
      opacity={0.5}
    />,
  );
  view.add(
    <Line
      points={[[SEPARATOR_X_RIGHT, -540], [SEPARATOR_X_RIGHT, 540]]}
      stroke="#4a5568"
      lineWidth={1}
      opacity={0.5}
    />,
  );

  const explored = new Set<string>(['A']);
  let lastHighlightEdge: [string, string] | null = null;
  let prevCodeLine = -1;

  for (let idx = 0; idx < AUDIO_KEYFRAMES.length; idx++) {
    yield* waitUntil(`kf${idx}`);
    const kf = AUDIO_KEYFRAMES[idx];

    // Engaging code animation: when line changes, brief deselect then select with subtle panel scale pulse
    if (prevCodeLine !== kf.line) {
      yield* codeRef().selection([], 0.06);
      yield* all(
        codeRef().selection(lines(kf.line), 0.32),
        (function* () {
          yield* codePanelRef().scale(1.04, 0.1);
          yield* codePanelRef().scale(1, 0.16);
        })(),
      );
      prevCodeLine = kf.line;
    } else {
      yield* codeRef().selection(lines(kf.line), 0.2);
    }

    if (kf.distances) {
      for (const id of NODE_NAMES) {
        const d = kf.distances[id];
        const val = d === null ? '∞' : String(d);
        const fill = val === '∞' ? INFINITY_FILL : DIST_NUMBER_FILL;
        distRefs[id]().text(val);
        distRefs[id]().fill(fill);
        tableDistRefs[id]().text(val);
        tableDistRefs[id]().fill(fill);
      }
    }

    if (kf.exploredNode) {
      explored.add(kf.exploredNode);
      for (const id of NODE_NAMES) {
        yield* nodeRefs[id]().fill(explored.has(id) ? EXPLORED_FILL : UNVISITED_FILL, 0.2);
        tableStatusRefs[id]().text(explored.has(id) ? 'Visited' : 'Unvisited');
        tableStatusRefs[id]().fill(explored.has(id) ? '#0096FF' : '#718096');
      }
    }

    // Visited path: edges with both endpoints explored stay blue
    const edgeStroke = (i: number) =>
      explored.has(EDGES[i].from) && explored.has(EDGES[i].to) ? EDGE_HIGHLIGHT : EDGE_STROKE;

    // Single-focus: dim non-active nodes and edges when highlighting one edge
    if (kf.highlightEdge) {
      const [from, to] = kf.highlightEdge;
      for (const id of NODE_NAMES) {
        yield* nodeContainerRefs[id]().opacity(id === from || id === to ? 1 : DIM_OPACITY, 0.2);
      }
      const hi = EDGES.findIndex((e) => (e.from === from && e.to === to) || (e.from === to && e.to === from));
      for (let i = 0; i < EDGES.length; i++) {
        yield* edgeRefs[i]().stroke(i === hi ? EDGE_HIGHLIGHT : edgeStroke(i), 0.2);
        yield* edgeRefs[i]().opacity(i === hi ? 1 : EDGE_DIM_OPACITY, 0.2);
      }
      lastHighlightEdge = kf.highlightEdge;
    } else {
      for (const id of NODE_NAMES) {
        yield* nodeContainerRefs[id]().opacity(1, 0.15);
      }
      for (let i = 0; i < EDGES.length; i++) {
        yield* edgeRefs[i]().opacity(1, 0.15);
        yield* edgeRefs[i]().stroke(edgeStroke(i), 0.2);
      }
      lastHighlightEdge = null;
    }

    if (kf.currentStep !== undefined) {
      stepLabelRef().text(kf.currentStep);
    }
  }

  yield* codeRef().selection([], 0.2);
  stepLabelRef().text('');
  // Reset edge strokes to visited-path rule (explored = blue) when clearing highlight
  for (let i = 0; i < EDGES.length; i++) {
    const e = EDGES[i];
    yield* edgeRefs[i]().stroke(explored.has(e.from) && explored.has(e.to) ? EDGE_HIGHLIGHT : EDGE_STROKE, 0.15);
  }

  yield* waitUntil('endSection');
  yield* all(
    graphRef().opacity(0, 0.5),
    tableRef().opacity(0, 0.5),
    stepLabelRef().opacity(0, 0.5),
    codeRef().opacity(0, 0.5),
  );
  yield* endSectionRef().opacity(1, 0.4);
  yield* waitFor(2);
});
