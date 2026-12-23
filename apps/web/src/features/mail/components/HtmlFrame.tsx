import { useEffect, useRef, useState } from "react";

const START_HEIGHT_PX = 200;

// No allow-scripts, so nothing in the message can run. allow-same-origin only lets us measure it.
const SANDBOX = "allow-same-origin allow-popups allow-popups-to-escape-sandbox";

export function HtmlFrame({ document }: { document: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [loads, setLoads] = useState(0);
  const [height, setHeight] = useState(START_HEIGHT_PX);

  useEffect(() => {
    const root = frame.current?.contentDocument?.documentElement;
    if (!root) {
      return;
    }
    // Images come in late and change the height.
    const observer = new ResizeObserver(() => {
      setHeight(root.offsetHeight);
    });
    observer.observe(root);
    return () => {
      observer.disconnect();
    };
  }, [loads]);

  return (
    <iframe
      ref={frame}
      title="Message"
      sandbox={SANDBOX}
      srcDoc={document}
      style={{ height }}
      onLoad={() => {
        setLoads((count) => count + 1);
      }}
      className="w-full rounded-lg bg-white [color-scheme:light]"
    />
  );
}
