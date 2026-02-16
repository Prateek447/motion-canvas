import {
  makeScene2D,
  Code,
  Circle,
  Txt,
  Line,
  Layout,
  lines,
  LezerHighlighter,
} from '@motion-canvas/2d';
import { all, createRef, waitFor, waitUntil } from '@motion-canvas/core';
import { parser } from '@lezer/java';
import { HighlightStyle } from '@codemirror/language';
import { tags as t } from '@lezer/highlight';

interface TreeNode {
  val: number;
  left: TreeNode | null;
  right: TreeNode | null;
}

// Same theme as useEffect scene, with #0096FF for blue
const javaCodeStyle = HighlightStyle.define([
  { tag: t.keyword, color: '#c678dd' },
  { tag: [t.function(t.variableName), t.definition(t.variableName)], color: '#0096FF' },
  { tag: [t.variableName], color: '#e06c75' },
  { tag: [t.string], color: '#98c379' },
  { tag: [t.number], color: '#d19a66' },
  { tag: [t.comment], color: '#5c6370', fontStyle: 'italic' },
  { tag: [t.brace, t.paren], color: '#abb2bf' },
  { tag: [t.operator], color: '#0096FF' },
  { tag: [t.typeName, t.className], color: '#e5c07b' },
  { tag: [t.propertyName], color: '#0096FF' },
  { tag: [t.tagName], color: '#e06c75' },
  { tag: [t.squareBracket], color: '#abb2bf' },
]);

const javaHighlighter = new LezerHighlighter(parser, javaCodeStyle);

// Tree on right side (positions relative to tree group center). Scaled up ~1.25× for visibility.
const NODE_POSITIONS: Record<number, { x: number; y: number }> = {
  1: { x: -150, y: -375 },
  2: { x: -100, y: -500 },
  3: { x: -50, y: -375 },
  4: { x: 0, y: -625 },
  5: { x: 50, y: -375 },
  6: { x: 100, y: -500 },
  7: { x: 150, y: -375 },
};

// Layout: 1920×1080 — code left half, tree right half (side by side). View center (0,0) = canvas center.
const LEFT_HALF_X = -480;   // center of left 960px
const RIGHT_HALF_X = 400;   // center of right half, shifted left a bit
const CODE_WIDTH = 880;
const CODE_FONT_SIZE = 22;

const NODE_RADIUS = 25;
const DEFAULT_FILL = '#2d3748';
const HIGHLIGHT_FILL = '#0096FF';

const INORDER_CODE = `void inorder(TreeNode root) {
  List<Integer> result = new ArrayList<>();
  Stack<TreeNode> stack = new Stack<>();
  TreeNode node = root;
  while (node != null || !stack.isEmpty()) {
    while (node != null) {
      stack.push(node);
      node = node.left;
    }
    node = stack.pop();
    result.add(node.val);
    node = node.right;
  }
}`;

// Keyframes driven by time events (kf0, kf1, …). Drag the event pills on the timeline to sync with audio/tree/inorder.mp3.
interface Keyframe {
  t: number;
  line: number;
  node: number | null;
  result?: number[];
}

const AUDIO_KEYFRAMES: Keyframe[] = [
  { t: 1, line: 0, node: null },
  { t: 7, line: 1, node: null },
  { t: 11, line: 3, node: 4 },
  { t: 13, line: 1, node: null },
  { t: 17, line: 2, node: 4 },
  { t: 20, line: 4, node: 4 },
  { t: 24, line: 4, node: 4 },
  { t: 27, line: 5, node: 4 },
  { t: 29, line: 6, node: 4 },
  { t: 31, line: 7, node: 2 },
  { t: 33, line: 7, node: 1 },
  { t: 36, line: 9, node: null },
  { t: 39, line: 10, node: 1, result: [1] },
  { t: 41, line: 10, node: 1, result: [1] },
  { t: 43, line: 10, node: 1, result: [1] },
  { t: 45, line: 11, node: null },
  { t: 47, line: 9, node: null },
  { t: 49, line: 10, node: 2, result: [1, 2] },
  { t: 51, line: 11, node: null },
  { t: 53, line: 10, node: 3, result: [1, 2, 3] },
  { t: 55, line: 11, node: null },
  { t: 57, line: 10, node: 4, result: [1, 2, 3, 4] },
  { t: 58, line: 4, node: null },
  { t: 61, line: 10, node: 5, result: [1, 2, 3, 4, 5] },
  { t: 62, line: 12, node: null },
  { t: 64, line: 10, node: 6, result: [1, 2, 3, 4, 5, 6] },
  { t: 66, line: 10, node: 7, result: [1, 2, 3, 4, 5, 6, 7] },
];

export default makeScene2D(function* (view) {
  const n1: TreeNode = { val: 1, left: null, right: null };
  const n3: TreeNode = { val: 3, left: null, right: null };
  const n2: TreeNode = { val: 2, left: n1, right: n3 };
  const n5: TreeNode = { val: 5, left: null, right: null };
  const n7: TreeNode = { val: 7, left: null, right: null };
  const n6: TreeNode = { val: 6, left: n5, right: n7 };
  const root: TreeNode = { val: 4, left: n2, right: n6 };

  const codeRef = createRef<Code>();
  const resultContainerRef = createRef<Layout>();
  const endSectionRef = createRef<Layout>();
  const resultNumRefs = [1, 2, 3, 4, 5, 6, 7].map(() => createRef<Txt>());
  const treeGroupRef = createRef<Layout>();
  const nodeRefs: Record<number, ReturnType<typeof createRef<Circle>>> = {
    1: createRef<Circle>(), 2: createRef<Circle>(), 3: createRef<Circle>(),
    4: createRef<Circle>(), 5: createRef<Circle>(), 6: createRef<Circle>(),
    7: createRef<Circle>(),
  };

  const edges: [number, number][] = [
    [4, 2], [4, 6], [2, 1], [2, 3], [6, 5], [6, 7],
  ];

  // Left half: code only
  view.add(
    <Layout direction="column" x={LEFT_HALF_X} y={0} alignItems="center" justifyContent="center" layout>
      <Code
        ref={codeRef}
        highlighter={javaHighlighter}
        code={INORDER_CODE}
        fontSize={CODE_FONT_SIZE}
        width={CODE_WIDTH}
      />
    </Layout>,
  );

  // Right center: result array (below tree), larger size, slightly left of tree center
  const RESULT_FONT_SIZE = 28;
  const RESULT_Y = 220;
  const RESULT_X = 0;
  view.add(
    <Layout
      ref={resultContainerRef}
      direction="row"
      gap={10}
      x={RESULT_X}
      y={RESULT_Y}
      alignItems="center"
      layout
    >
      <Txt text="result: [" fontSize={RESULT_FONT_SIZE} fill="#abb2bf" />
      {resultNumRefs.map((ref, i) => (
        <Layout key={`result-${i}`} direction="row" gap={6} layout>
          {i > 0 ? <Txt text="," fontSize={RESULT_FONT_SIZE} fill="#abb2bf" /> : null}
          <Txt
            ref={ref}
            text=""
            fontSize={RESULT_FONT_SIZE}
            fill="#d19a66"
            fontWeight={600}
            opacity={0}
          />
        </Layout>
      ))}
      <Txt text="]" fontSize={RESULT_FONT_SIZE} fill="#abb2bf" />
    </Layout>,
  );

  // End section: centered on screen, "Subscribe" in red (shown when endSection plays)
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

  // Right half: tree at x = RIGHT_HALF_X, y offset so tree is vertically centered (node y range -625..-375 → center ~-500)
  view.add(
    <Layout ref={treeGroupRef} layout={false} x={RIGHT_HALF_X} y={500}>
      {edges.map(([pVal, cVal]) => {
        const p = NODE_POSITIONS[pVal];
        const c = NODE_POSITIONS[cVal];
        return (
          <Line
            key={`edge-${pVal}-${cVal}`}
            points={[[p.x, p.y], [c.x, c.y]]}
stroke="#4a5568"
              lineWidth={2.5}
          />
        );
      })}
      {([1, 2, 3, 4, 5, 6, 7] as const).flatMap((val) => {
        const pos = NODE_POSITIONS[val];
        return [
          <Circle
            key={`circle-${val}`}
            ref={nodeRefs[val]}
            x={pos.x}
            y={pos.y}
            size={NODE_RADIUS * 2}
            fill={DEFAULT_FILL}
          />,
          <Txt
            key={`label-${val}`}
            text={String(val)}
            x={pos.x}
            y={pos.y}
            fontSize={20}
            fill="#e2e8f0"
            fontWeight={700}
          />,
        ];
      })}
    </Layout>,
  );

  let lastHighlightedNode: number | null = null;
  const visitedNodes = new Set<number>();

  for (let i = 0; i < AUDIO_KEYFRAMES.length; i++) {
    yield* waitUntil(`kf${i}`);
    const kf = AUDIO_KEYFRAMES[i];

    yield* codeRef().selection(lines(kf.line), 0.2);

    if (kf.node !== null) {
      const nodeCircle = (nodeRefs[kf.node])();
      yield* nodeCircle.fill(HIGHLIGHT_FILL, 0.2);
      if (lastHighlightedNode !== null && lastHighlightedNode !== kf.node && !visitedNodes.has(lastHighlightedNode)) {
        const prevCircle = (nodeRefs[lastHighlightedNode])();
        yield* prevCircle.fill(DEFAULT_FILL, 0.15);
      }
      lastHighlightedNode = kf.node;
    } else {
      if (lastHighlightedNode !== null && !visitedNodes.has(lastHighlightedNode)) {
        const prevCircle = (nodeRefs[lastHighlightedNode])();
        yield* prevCircle.fill(DEFAULT_FILL, 0.15);
      }
      lastHighlightedNode = null;
    }

    if (kf.result !== undefined) {
      if (kf.node !== null) visitedNodes.add(kf.node);
      const res = kf.result;
      for (let i = 0; i < res.length; i++) {
        const numRef = resultNumRefs[i]();
        numRef.text(String(res[i]));
        yield* numRef.opacity(1, 0.12);
        if (i === res.length - 1) {
          yield* numRef.scale(1.3, 0.1);
          yield* numRef.scale(1, 0.12);
        }
      }
      if (res.length === 7) {
        for (let i = 0; i < 7; i++) {
          const numRef = resultNumRefs[i]();
          yield* numRef.scale(1.2, 0.06);
          yield* numRef.scale(1, 0.08);
        }
      }
    }
  }

  yield* codeRef().selection([], 0.2);

  // When end section plays: tree exits, code and result fade out, centered end message with red "Subscribe"
  yield* waitUntil('endSection');
  yield* all(
    treeGroupRef().y(-1200, 1.2),
    resultContainerRef().opacity(0, 0.5),
    codeRef().opacity(0, 0.5),
  );
  yield* endSectionRef().opacity(1, 0.4);
  yield* waitFor(4);
});
