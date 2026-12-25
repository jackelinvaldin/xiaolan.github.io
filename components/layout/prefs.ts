export type Theme = "day" | "night";

const THEME_KEY = "zq-theme";
const FX_KEY = "zq-fx";

/** 在首帧绘制前执行，避免昼夜闪烁。内容固定，不含任何用户输入。 */
export const prefsBootScript = `(function(){var d=document.documentElement,t,f;try{t=localStorage.getItem("${THEME_KEY}");f=localStorage.getItem("${FX_KEY}")}catch(e){}if(t!=="day"&&t!=="night")t=matchMedia("(prefers-color-scheme: dark)").matches?"night":"day";d.dataset.theme=t;d.dataset.fx=f==="off"?"off":"on"})()`;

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
  document.startViewTransition(apply);
}

export function toggleFx() {
  const root = document.documentElement;
  const next = root.dataset.fx === "off" ? "on" : "off";
  root.dataset.fx = next;
  store(FX_KEY, next);
}
