/** 浏览器自带的朗读能力。文字不会上传，不加载任何语音文件。 */
export type SpeechState = "idle" | "reading" | "failed";
type Block = { el: Element; text: string };

let state: SpeechState = "idle";
let session = 0;
const listeners = new Set<() => void>();

export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;

function setState(next: SpeechState) {
  if (state === next) return;
  state = next;
  listeners.forEach((notify) => notify());
}

export const speechStore = {
  subscribe(notify: () => void) {
    listeners.add(notify);
    return () => void listeners.delete(notify);
  },
  get: () => state,
  server: (): SpeechState => "idle"
};

function mark(el: Element | null) {
  document.querySelectorAll(".is-reading").forEach((item) => item.classList.remove("is-reading"));
  if (!el) return;
  el.classList.add("is-reading");
  const box = el.getBoundingClientRect();
  if (box.top < 110 || box.bottom > innerHeight - 60) el.scrollIntoView({ block: "center" });
}

export function stopSpeech() {
  session += 1;
  if (canSpeak()) speechSynthesis.cancel();
  if (typeof document !== "undefined") mark(null);
  setState("idle");
}

// 太长的句子会被部分浏览器中途掐断，按标点拆开再读
const split = (text: string) => text.match(/[^。！？!?；;\n]{1,90}[。！？!?；;\n]*/g) ?? [text];

export function readBlocks(blocks: Block[]) {
  stopSpeech();
  if (!canSpeak() || !blocks.length) return setState("failed");
  const id = session;
  const queue = blocks.flatMap(({ el, text }) => split(text).map((part) => ({ el, text: part.trim() }))).filter((item) => item.text);
  let started = false;
  const fail = () => {
    if (session !== id) return;
    stopSpeech();
    setState("failed");
  };
  setState("reading");
  // 有些设备没有装语音包，调用后既不出声也不报错
  window.setTimeout(() => !started && fail(), 5000);

  const next = (index: number) => {
    if (session !== id) return;
    if (index >= queue.length) return stopSpeech();
    const line = new SpeechSynthesisUtterance(queue[index].text);
    line.lang = "zh-CN";
    line.onstart = () => {
      started = true;
      if (session === id) mark(queue[index].el);
    };
    line.onend = () => next(index + 1);
    line.onerror = fail;
    speechSynthesis.speak(line);
  };
  next(0);
}

/** 收集一块区域里正在显示的正文。 */
export function collectBlocks(root: Element | null): Block[] {
  if (!root) return [];
  return [...root.querySelectorAll("h1, h2, h3, p, li, [data-sentence]")]
    .filter((el) => !el.closest("[aria-hidden=true], dialog, nav") && !el.querySelector("p, li, [data-sentence]") && el.checkVisibility())
    .map((el) => ({ el, text: (el.getAttribute("aria-label") ?? (el as HTMLElement).innerText).trim() }))
    .filter((item) => item.text)
    .slice(0, 80);
}

export function speakWord(word: string) {
  if (!canSpeak()) return;
  stopSpeech();
  const line = new SpeechSynthesisUtterance(word);
  line.lang = "en-US";
  line.rate = 0.9;
  speechSynthesis.speak(line);
}
