'use client';

export default function ProtectedGraphic({
  children,
  className = '',
  interactive = false,
}) {
  return (
    <div
      draggable={false}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      style={{
        WebkitUserDrag: 'none',
        WebkitTouchCallout: 'none',
        userSelect: 'none',
      }}
      className={`relative select-none ${className}`}
    >
      {children}
      {!interactive && (
        <div
          className="pointer-events-auto absolute inset-0 z-10"
          aria-hidden="true"
        />
      )}
    </div>
  );
}
