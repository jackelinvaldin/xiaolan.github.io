export type Theme = "day" | "night";

const THEME_KEY = "zq-theme";
const FX_KEY = "zq-fx";
const READ_KEY = "zq-read";

/** 在首帧绘制前执行，避免昼夜闪烁。内容固定，不含任何用户输入。 */
export const prefsBootScript = `(function(){var d=document.documentElement,t,f,s,r;try{t=localStorage.getItem("${THEME_KEY}");f=localStorage.getItem("${FX_KEY}");s=localStorage.getItem("zq-sound");r=localStorage.getItem("${READ_KEY}")}catch(e){}if(t!=="day"&&t!=="night")t=matchMedia("(prefers-color-scheme: dark)").matches?"night":"day";d.dataset.theme=t;d.dataset.fx=f==="off"?"off":"on";d.dataset.sound=s==="off"?"off":"on";d.dataset.read=r==="l"||r==="xl"?r:"m"})()`;

function store(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* 隐私模式下不保存，仅本次生效 */
  }
}

/** 切换昼夜；传入点击坐标时，新天空从该点展开。 */
export function toggleTheme(origin?: { x: number; y: number }) {
  const root = document.documentElement;
  const next: Theme = root.dataset.theme === "night" ? "day" : "night";
  const apply = () => {
    root.dataset.theme = next;
  };
  store(THEME_KEY, next);

  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches || root.dataset.fx === "off";
  if (calm || !document.startViewTransition) {
    apply();
    return;
  }
  root.style.setProperty("--vx", `${origin?.x ?? innerWidth / 2}px`);
  root.style.setProperty("--vy", `${origin?.y ?? 0}px`);
  // 标记这次是昼夜切换，和页面转场用不同的动画
  const id = String(Date.now());
  root.dataset.vt = id;
  const clear = () => {
    if (root.dataset.vt === id) delete root.dataset.vt;
  };
  document.startViewTransition(apply).finished.then(clear, clear);
}

export type ReadSize = "m" | "l" | "xl";

/** 正文字号，只放大段落文字，导航和按钮保持不变。 */
export function setReadSize(size: ReadSize) {
  document.documentElement.dataset.read = size;
  store(READ_KEY, size);
}

export function toggleFx() {
  const root = document.documentElement;
  const next = root.dataset.fx === "off" ? "on" : "off";
  root.dataset.fx = next;
  store(FX_KEY, next);
}
