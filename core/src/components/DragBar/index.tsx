import React, { useEffect, useMemo, useRef } from 'react';
import { type IProps } from '../../Types';
import './index.less';

export interface IDragBarProps extends IProps {
  height: number;
  maxHeight: number;
  minHeight: number;
  onChange: (value: number) => void;
}

function getClientY(event: Event) {
  const touch = (event as TouchEvent).changedTouches?.[0];
  return (touch || (event as MouseEvent)).clientY;
}

const DragBar: React.FC<IDragBarProps> = (props) => {
  const { prefixCls } = props || {};
  const $dom = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ height: number; dragY: number }>();
  // The listeners are only added once, so they read the current props from here.
  const propsRef = useRef(props);

  useEffect(() => {
    propsRef.current = props;
  });

  function handleMouseMove(event: Event) {
    if (dragRef.current) {
      const { minHeight, maxHeight, onChange } = propsRef.current;
      const newHeight = dragRef.current.height + getClientY(event) - dragRef.current.dragY;
      if (newHeight >= minHeight && newHeight <= maxHeight) {
        onChange && onChange(newHeight);
      }
    }
  }
  function handleMouseUp() {
    dragRef.current = undefined;
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);
    $dom.current?.removeEventListener('touchmove', handleMouseMove);
    $dom.current?.removeEventListener('touchend', handleMouseUp);
  }
  function handleMouseDown(event: Event) {
    event.preventDefault();
    dragRef.current = {
      height: propsRef.current.height,
      dragY: getClientY(event),
    };
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    $dom.current?.addEventListener('touchmove', handleMouseMove, { passive: false });
    $dom.current?.addEventListener('touchend', handleMouseUp, { passive: false });
  }

  useEffect(() => {
    if (document) {
      $dom.current?.addEventListener('touchstart', handleMouseDown, { passive: false });
      $dom.current?.addEventListener('mousedown', handleMouseDown);
    }
    return () => {
      if (document) {
        $dom.current?.removeEventListener('touchstart', handleMouseDown);
        $dom.current?.removeEventListener('mousedown', handleMouseDown);
        handleMouseUp();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const svg = useMemo(
    () => (
      <svg viewBox="0 0 512 512" height="100%">
        <path
          fill="currentColor"
          d="M304 256c0 26.5-21.5 48-48 48s-48-21.5-48-48 21.5-48 48-48 48 21.5 48 48zm120-48c-26.5 0-48 21.5-48 48s21.5 48 48 48 48-21.5 48-48-21.5-48-48-48zm-336 0c-26.5 0-48 21.5-48 48s21.5 48 48 48 48-21.5 48-48-21.5-48-48-48z"
        />
      </svg>
    ),
    [],
  );
  return (
    <div className={`${prefixCls}-bar`} ref={$dom}>
      {svg}
    </div>
  );
};

export default DragBar;
