import * as React from 'react';

interface Wave {
  key: number;
  x: number;
  y: number;
  size: number;
}

/** Ink ripples for the button it sits in. Styled by `.guestbell-ripple` in the button stylesheet. */
export function Ripple() {
  const [waves, setWaves] = React.useState<Wave[]>([]);
  const hostRef = React.useRef<HTMLSpanElement>(null);
  const nextKey = React.useRef(0);

  React.useEffect(() => {
    const parent = hostRef.current?.parentElement;
    if (!parent) return;
    const onPointerDown = (e: PointerEvent) => {
      const rect = parent.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 2;
      const key = nextKey.current++;
      setWaves((current) => [...current, { key, x: e.clientX - rect.left, y: e.clientY - rect.top, size }]);
    };
    parent.addEventListener('pointerdown', onPointerDown);
    return () => parent.removeEventListener('pointerdown', onPointerDown);
  }, []);

  const remove = (key: number) => setWaves((current) => current.filter((wave) => wave.key !== key));

  return (
    <span ref={hostRef} className="guestbell-ripple" aria-hidden="true">
      {waves.map((wave) => (
        <span
          key={wave.key}
          className="guestbell-ripple__wave"
          style={{
            left: wave.x - wave.size / 2,
            top: wave.y - wave.size / 2,
            width: wave.size,
            height: wave.size,
          }}
          onAnimationEnd={() => remove(wave.key)}
        />
      ))}
    </span>
  );
}
