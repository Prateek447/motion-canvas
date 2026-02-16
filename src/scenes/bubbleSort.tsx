import {
  makeScene2D,
  Code,
  Txt,
  Layout,
  Rect,
  lines,
  LezerHighlighter,
} from '@motion-canvas/2d';
import { all, createRef, waitFor, waitUntil } from '@motion-canvas/core';
import { parser } from '@lezer/java';
import { HighlightStyle } from '@codemirror/language';
import { tags as t } from '@lezer/highlight';

// Premium code theme: saturated colors, blue accent #0096FF; no faded grays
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

// Layout: 1920×1080 — code left, bar chart right
const LEFT_HALF_X = -480;
const RIGHT_HALF_X = 400;
const CODE_WIDTH = 880;
const CODE_FONT_SIZE = 22;

// Card chart (squares/cubes)
const CARD_SIZE = 72;
const CARD_GAP = 20;
const DEFAULT_FILL = '#2d3748';
const HIGHLIGHT_FILL = '#0096FF';
const SWAP_Z_INDEX = 10;

const BUBBLE_SORT_CODE = `void bubbleSort(int[] arr) {
  int n = arr.length;
  for (int i = 0; i < n - 1; i++) {
    for (int j = 0; j < n - i - 1; j++) {
      if (arr[j] > arr[j + 1]) {
        int temp = arr[j];
        arr[j] = arr[j + 1];
        arr[j + 1] = temp;
      }
    }
  }
}`;

interface Keyframe {
  t: number;
  line: number;
  compareLeft?: number;
  compareRight?: number;
  swap?: boolean;
}

// Full bubble sort on [5, 2, 8, 1, 9] until sorted -> [1, 2, 5, 8, 9]
const AUDIO_KEYFRAMES: Keyframe[] = [
  // Intro + setup
  { t: 1, line: 0 },
  { t: 4, line: 1 },
  { t: 7, line: 2 },
  // Pass 1 (i=0): [5,2,8,1,9] -> [2,5,1,8,9]
  { t: 10, line: 4, compareLeft: 0, compareRight: 1, swap: true },
  { t: 14, line: 4 },
  { t: 17, line: 5 },
  { t: 20, line: 6 },
  { t: 23, line: 7 },
  { t: 26, line: 4, compareLeft: 1, compareRight: 2, swap: false },
  { t: 29, line: 4, compareLeft: 2, compareRight: 3, swap: true },
  { t: 33, line: 4 },
  { t: 36, line: 5 },
  { t: 39, line: 6 },
  { t: 42, line: 7 },
  { t: 45, line: 4, compareLeft: 3, compareRight: 4, swap: false },
  // Pass 2 (i=1): [2,5,1,8,9] -> [2,1,5,8,9]
  { t: 48, line: 2 },
  { t: 51, line: 4, compareLeft: 0, compareRight: 1, swap: false },
  { t: 54, line: 4, compareLeft: 1, compareRight: 2, swap: true },
  { t: 58, line: 4 },
  { t: 61, line: 5 },
  { t: 64, line: 6 },
  { t: 67, line: 7 },
  { t: 70, line: 4, compareLeft: 2, compareRight: 3, swap: false },
  // Pass 3 (i=2): [2,1,5,8,9] -> [1,2,5,8,9]
  { t: 73, line: 2 },
  { t: 76, line: 4, compareLeft: 0, compareRight: 1, swap: true },
  { t: 80, line: 4 },
  { t: 83, line: 5 },
  { t: 86, line: 6 },
  { t: 89, line: 7 },
  { t: 92, line: 4, compareLeft: 1, compareRight: 2, swap: false },
  // Pass 4 (i=3): [1,2,5,8,9] - one compare, no swap, done
  { t: 95, line: 2 },
  { t: 98, line: 4, compareLeft: 0, compareRight: 1, swap: false },
  { t: 101, line: 8 },
];

const INITIAL_ARRAY = [5, 2, 8, 1, 9];

export default makeScene2D(function* (view) {
  const codeRef = createRef<Code>();
  const chartRef = createRef<Layout>();
  const endSectionRef = createRef<Layout>();
  const cardRefs = INITIAL_ARRAY.map(() => createRef<Rect>());
  const cardContainerRefs = INITIAL_ARRAY.map(() => createRef<Layout>());
  const labelRefs = INITIAL_ARRAY.map(() => createRef<Txt>());

  // Mutable array state (updated when we swap)
  const arr = [...INITIAL_ARRAY];
  const n = arr.length;
  const totalWidth = n * CARD_SIZE + (n - 1) * CARD_GAP;
  const firstCardX = -totalWidth / 2 + CARD_SIZE / 2;
  const cardX = (i: number) => firstCardX + i * (CARD_SIZE + CARD_GAP);

  // Left half: code
  view.add(
    <Layout direction="column" x={LEFT_HALF_X} y={0} alignItems="center" justifyContent="center" layout>
      <Code
        ref={codeRef}
        highlighter={javaHighlighter}
        code={BUBBLE_SORT_CODE}
        fontSize={CODE_FONT_SIZE}
        width={CODE_WIDTH}
      />
    </Layout>,
  );

  // End section: centered, "Subscribe" in red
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

  // Right half: row of square cards (cubes)
  view.add(
    <Layout ref={chartRef} layout={false} x={RIGHT_HALF_X} y={0}>
      {arr.map((value, i) => (
        <Layout key={`card-${i}`} ref={cardContainerRefs[i]} x={cardX(i)} y={0} layout={false}>
          <Rect
            ref={cardRefs[i]}
            width={CARD_SIZE}
            height={CARD_SIZE}
            fill={DEFAULT_FILL}
            radius={6}
          />
          <Txt
            ref={labelRefs[i]}
            text={String(value)}
            fontSize={24}
            fill="#e2e8f0"
            fontWeight={600}
          />
        </Layout>
      ))}
    </Layout>,
  );

  // refAtSlot[i] = which container ref is currently at slot position i (updates when cards physically swap)
  let refAtSlot = arr.map((_, i) => i);
  let lastLeft: number | null = null;
  let lastRight: number | null = null;

  for (let idx = 0; idx < AUDIO_KEYFRAMES.length; idx++) {
    yield* waitUntil(`kf${idx}`);
    const kf = AUDIO_KEYFRAMES[idx];

    yield* codeRef().selection(lines(kf.line), 0.2);

    // Unhighlight previous pair (use refAtSlot so we highlight the cards currently at those slots)
    if (lastLeft !== null && lastRight !== null) {
      yield* all(
        cardRefs[refAtSlot[lastLeft]]().fill(DEFAULT_FILL, 0.15),
        cardRefs[refAtSlot[lastRight]]().fill(DEFAULT_FILL, 0.15),
      );
    }

    if (kf.compareLeft !== undefined && kf.compareRight !== undefined) {
      lastLeft = kf.compareLeft;
      lastRight = kf.compareRight;
      yield* all(
        cardRefs[refAtSlot[kf.compareLeft]]().fill(HIGHLIGHT_FILL, 0.2),
        cardRefs[refAtSlot[kf.compareRight]]().fill(HIGHLIGHT_FILL, 0.2),
      );

      if (kf.swap) {
        const j = kf.compareLeft;
        const tmp = arr[j];
        arr[j] = arr[j + 1];
        arr[j + 1] = tmp;
        // Refs currently at slots j and j+1 (not j and j+1 themselves — they're slot indices)
        const refAtJ = refAtSlot[j];
        const refAtJ1 = refAtSlot[j + 1];
        cardContainerRefs[refAtJ]().zIndex(SWAP_Z_INDEX);
        cardContainerRefs[refAtJ1]().zIndex(SWAP_Z_INDEX);
        yield* all(
          cardContainerRefs[refAtJ]().x(cardX(j + 1), 0.3),
          cardContainerRefs[refAtJ1]().x(cardX(j), 0.3),
        );
        refAtSlot[j] = refAtJ1;
        refAtSlot[j + 1] = refAtJ;
        labelRefs[refAtJ]().text(String(arr[j + 1]));
        labelRefs[refAtJ1]().text(String(arr[j]));
        cardContainerRefs[refAtJ]().zIndex(0);
        cardContainerRefs[refAtJ1]().zIndex(0);
      }
    } else {
      lastLeft = null;
      lastRight = null;
    }
  }

  yield* codeRef().selection([], 0.2);
  if (lastLeft !== null && lastRight !== null) {
    yield* all(
      cardRefs[refAtSlot[lastLeft]]().fill(DEFAULT_FILL, 0.15),
      cardRefs[refAtSlot[lastRight]]().fill(DEFAULT_FILL, 0.15),
    );
  }

  // End section
  yield* waitUntil('endSection');
  yield* all(
    chartRef().opacity(0, 0.5),
    codeRef().opacity(0, 0.5),
  );
  yield* endSectionRef().opacity(1, 0.4);
  yield* waitFor(4);
});
