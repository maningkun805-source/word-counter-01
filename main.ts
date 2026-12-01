// Fastest Top-10 Word Counter — Node.js 22, main.ts at repo root.
// Reads the case text from /input/<id>.in (the only file in /input),
// writes the answer to /output/<id>.out.
// Word = maximal run of ASCII letters a-z/A-Z; case-insensitive, printed lowercase.
// Output: up to 10 lines "word count", count desc, then word byte-order asc.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";

const inputDir = "/input";
const outputDir = "/output";
const files = readdirSync(inputDir);
const inFile = inputDir + "/" + files[0];
const buf = readFileSync(inFile);

// Fast byte scan: collect letter runs, lowercase on the fly, count in a Map.
const counts = new Map<string, number>();
let wordStart = -1;
const n = buf.length;
for (let i = 0; i <= n; i++) {
  const c = i < n ? buf[i] : 0; // sentinel non-letter at end
  const isLetter = (c >= 65 && c <= 90) || (c >= 97 && c <= 122);
  if (isLetter) {
    if (wordStart < 0) wordStart = i;
  } else if (wordStart >= 0) {
    // bytes [wordStart, i) are letters; lowercase them in place into a string
    let w = "";
    for (let j = wordStart; j < i; j++) {
      let b = buf[j];
      if (b >= 65 && b <= 90) b += 32;
      w += String.fromCharCode(b);
    }
    counts.set(w, (counts.get(w) ?? 0) + 1);
    wordStart = -1;
  }
}

// Top 10 by (count desc, word asc) via a size-10 min-heap keyed by
// "smallest of the top 10" = lowest count, and on tie the largest word.
type Entry = [string, number]; // [word, count]
// heap[0] is the worst of the current top 10 (min by count, max by word on tie)
const heap: Entry[] = [];
function worse(a: Entry, b: Entry): boolean {
  // true if a ranks below b (a is "smaller" in top-10 order)
  if (a[1] !== b[1]) return a[1] < b[1];
  return a[0] > b[0];
}
function heapPush(e: Entry): void {
  heap.push(e);
  let i = heap.length - 1;
  while (i > 0) {
    const p = (i - 1) >> 1;
    if (!worse(heap[i], heap[p])) break;
    [heap[i], heap[p]] = [heap[p], heap[i]];
    i = p;
  }
}
function heapReplaceRoot(e: Entry): void {
  heap[0] = e;
  let i = 0;
  for (;;) {
    const l = i * 2 + 1, r = l + 1;
    let m = i;
    if (l < heap.length && worse(heap[l], heap[m])) m = l;
    if (r < heap.length && worse(heap[r], heap[m])) m = r;
    if (m === i) break;
    [heap[i], heap[m]] = [heap[m], heap[i]];
    i = m;
  }
}
for (const e of counts) {
  const entry: Entry = [e[0], e[1]];
  if (heap.length < 10) {
    heapPush(entry);
  } else if (worse(heap[0], entry)) {
    heapReplaceRoot(entry);
  }
}
// Sort the final 10 for output: count desc, word asc.
heap.sort((a, b) => (b[1] - a[1]) || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
let out = "";
for (const [w, c] of heap) out += w + " " + c + "\n";
mkdirSync(outputDir, { recursive: true });
const outFile = outputDir + "/" + files[0].replace(/\.in$/, ".out");
writeFileSync(outFile, out);
