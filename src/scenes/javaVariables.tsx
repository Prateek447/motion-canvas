import {
  makeScene2D,
  Code,
  Layout,
  lines,
  word,
  replace,
  LezerHighlighter,
} from '@motion-canvas/2d';
import { createRef, waitFor, waitUntil } from '@motion-canvas/core';
import { parser } from '@lezer/java';
import { HighlightStyle } from '@codemirror/language';
import { tags as t } from '@lezer/highlight';

// Premium code theme (same as bubbleSort / dijkstra)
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

const CODE_WIDTH = 720;
const CODE_FONT_SIZE = 24;

// Phase 1: variables only (no class, no method) — no trailing newline to avoid blank line
const INITIAL_CODE = `int count = 0;`;

// Phase 1 line 0: "int count = 0;" -> word(0,0,3)=int, word(0,4,5)=count, word(0,12,1)=0
// After append, line 1: "double price = 9.99;"

// Phase 2: full class — one complete code block per type to avoid overlapping diff animation
const COMPLETE_CODE_INT = `public class Main {
  public static void main(String[] args) {
    int x = 1;
  }
}`;

const COMPLETE_CODE_DOUBLE = `public class Main {
  public static void main(String[] args) {
    double x = 1.5;
  }
}`;

const COMPLETE_CODE_CHAR = `public class Main {
  public static void main(String[] args) {
    char x = 'A';
  }
}`;

const COMPLETE_CODE_STRING = `public class Main {
  public static void main(String[] args) {
    String x = "hi";
  }
}`;

const COMPLETE_CODE_BOOLEAN = `public class Main {
  public static void main(String[] args) {
    boolean x = true;
  }
}`;

const END_CODE = `{
  Subscribe Us
  Thanks for watching
}`;

const END_CODE_LINE_COUNT = 4;

export default makeScene2D(function* (view) {
  const codeRef = createRef<Code>();
  const codePanelRef = createRef<Layout>();

  view.add(
    <Layout ref={codePanelRef} direction="column" x={0} y={0} alignItems="center" justifyContent="center" layout>
      <Code
        ref={codeRef}
        highlighter={javaHighlighter}
        code={INITIAL_CODE}
        fontSize={CODE_FONT_SIZE}
        width={CODE_WIDTH}
        drawHooks={{
          token(ctx, text, position, color) {
            ctx.fillStyle = color;
            ctx.globalAlpha = 1;
            ctx.fillText(text, position.x, position.y);
          },
        }}
      />
    </Layout>,
  );

  // --- Phase 1: Variables only (no class, no method)

  // kf0–kf1: First variable already shown (int count = 0;)
  yield* waitUntil('kf0');
  yield* codeRef().selection(lines(0), 0.2);

  yield* waitUntil('kf1');
  yield* codeRef().selection(lines(0), 0.2);

  // kf2–kf5: Explain type, name, value (line + word selection)
  yield* waitUntil('kf2');
  yield* codeRef().selection(lines(0), 0.25);

  yield* waitUntil('kf3');
  yield* codeRef().selection([lines(0), word(0, 0, 3)], 0.25);

  yield* waitUntil('kf4');
  yield* codeRef().selection([lines(0), word(0, 4, 5)], 0.25);

  yield* waitUntil('kf5');
  yield* codeRef().selection([lines(0), word(0, 12, 1)], 0.25);

  // kf6–kf7: Append second variable; highlight it
  yield* waitUntil('kf6');
  yield* codeRef().code.append('double price = 9.99;\n', 0.5);

  yield* waitUntil('kf7');
  yield* codeRef().selection(lines(1), 0.25);

  // kf8: Reassignment — replace 0 with 1
  yield* waitUntil('kf8');
  yield* codeRef().selection(lines(0), 0.15);
  yield* codeRef().code.replace(word(0, 12, 1), '1', 0.5);

  // kf9: Rename / type change (int count -> long total)
  yield* waitUntil('kf9');
  yield* codeRef().code.replace(word(0, 0, 9), 'long total', 0.5);
  yield* codeRef().selection(lines(0), 0.2);

  // kf10: Remove the second variable line
  yield* waitUntil('kf10');
  yield* codeRef().selection(lines(0), 0.15);
  yield* codeRef().code.remove(lines(1), 0.5);
  yield* codeRef().selection(lines(0), 0.2);

  // --- Phase 2: Complete code with all variable types (full replace each time to avoid overlap)

  // kf11: Full code replace — class + main + int x = 1;
  yield* waitUntil('kf11');
  yield* codeRef().code(COMPLETE_CODE_INT, 0.8);
  yield* codeRef().selection(lines(2), 0.2);

  // kf12: Highlight int line
  yield* waitUntil('kf12');
  yield* codeRef().selection(lines(2), 0.25);

  // kf13–kf16: Replace entire code with each type so animation is clean (no overlapping diff)
  yield* waitUntil('kf13');
  yield* codeRef().code(COMPLETE_CODE_DOUBLE, 0.5);
  yield* codeRef().selection(lines(2), 0.2);

  yield* waitUntil('kf14');
  yield* codeRef().code(COMPLETE_CODE_CHAR, 0.5);
  yield* codeRef().selection(lines(2), 0.2);

  yield* waitUntil('kf15');
  yield* codeRef().code(COMPLETE_CODE_STRING, 0.5);
  yield* codeRef().selection(lines(2), 0.2);

  yield* waitUntil('kf16');
  yield* codeRef().code(COMPLETE_CODE_BOOLEAN, 0.5);
  yield* codeRef().selection(lines(2), 0.2);

  // --- End section
  yield* waitUntil('endSection');
  yield* codeRef().code(END_CODE, 1.2);
  yield* codeRef().selection(lines(0, END_CODE_LINE_COUNT - 1), 0);
  codeRef().opacity(1);
  yield* waitFor(3);
});
