import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, WheelEvent as ReactWheelEvent } from 'react';
import { Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import { listUniqueEdges } from '../../algorithms/graphs/graph';
import { Button } from '../../components/controls/Button';
import type { GraphData, GraphTraceState } from '../../types/structures';
import styles from './GraphCanvas.module.css';

export type GraphEditMode = 'move' | 'addNode' | 'addEdge' | 'remove';

interface GraphCanvasProps {
  graph: GraphData;
  traceState: GraphTraceState | null;
  mode: GraphEditMode;
  onMoveNode: (id: number, x: number, y: number) => void;
  onAddNode: (x: number, y: number) => void;
  onAddEdge: (u: number, v: number) => void;
  onRemoveNode: (id: number) => void;
  onRemoveEdge: (u: number, v: number) => void;
}

const NODE_R = 22;
const BASE_W = 800;
const BASE_H = 480;

function clampZoom(z: number) {
  return Math.max(0.6, Math.min(2.4, Number(z.toFixed(2))));
}

function clientToSvg(svg: SVGSVGElement, clientX: number, clientY: number) {
  const ctm = svg.getScreenCTM();
  if (!ctm) return { x: 400, y: 240 };
  const pt = svg.createSVGPoint();
  pt.x = clientX;
  pt.y = clientY;
  const transformed = pt.matrixTransform(ctm.inverse());
  return {
    x: Math.max(NODE_R + 8, Math.min(800 - NODE_R - 8, transformed.x)),
    y: Math.max(NODE_R + 8, Math.min(480 - NODE_R - 8, transformed.y)),
  };
}

export function GraphCanvas({
  graph,
  traceState,
  mode,
  onMoveNode,
  onAddNode,
  onAddEdge,
  onRemoveNode,
  onRemoveEdge,
}: GraphCanvasProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const draggingIdRef = useRef<number | null>(null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const panAnchorRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const pinchRef = useRef<{ dist: number; zoom: number } | null>(null);
  const [edgeSource, setEdgeSource] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);

  const handleResetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const vbW = BASE_W / zoom;
  const vbH = BASE_H / zoom;
  const vbX = (BASE_W - vbW) / 2 - pan.x;
  const vbY = (BASE_H - vbH) / 2 - pan.y;

  const scaleFactor = () => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { sx: 1, sy: 1 };
    return { sx: vbW / rect.width, sy: vbH / rect.height };
  };

  useEffect(() => {
    setEdgeSource(null);
  }, [mode]);

  useEffect(() => {
    if (edgeSource === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEdgeSource(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [edgeSource]);

  const edges = listUniqueEdges(graph);
  const nodeMap = new Map(graph.nodes.map((n) => [n.id, n]));
  const visitedSet = new Set(traceState?.visited ?? []);
  const frontierSet = new Set(traceState?.frontier ?? []);
  const activeEdge = traceState?.activeEdge;

  const isEdgeActive = (u: number, v: number) =>
    Boolean(
      activeEdge &&
        ((activeEdge[0] === u && activeEdge[1] === v) ||
          (activeEdge[0] === v && activeEdge[1] === u)),
    );

  const handleSvgPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (mode === 'addNode') {
      if ((e.target as Element).getAttribute('data-node-id')) return;
      if (!svgRef.current) return;
      const pt = clientToSvg(svgRef.current, e.clientX, e.clientY);
      onAddNode(pt.x, pt.y);
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 1 && mode === 'move') {
      panAnchorRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
      setIsPanning(true);
    } else if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchRef.current = { dist: Math.max(dist, 1), zoom };
      panAnchorRef.current = null;
    }
  };

  const handleSvgPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 2 && pinchRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      setZoom(clampZoom((pinchRef.current.zoom * dist) / pinchRef.current.dist));
    } else if (pointersRef.current.size === 1 && panAnchorRef.current) {
      const { sx, sy } = scaleFactor();
      const dx = (e.clientX - panAnchorRef.current.x) * sx;
      const dy = (e.clientY - panAnchorRef.current.y) * sy;
      setPan({ x: panAnchorRef.current.panX + dx, y: panAnchorRef.current.panY + dy });
    }
  };

  const handleSvgPointerUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (pointersRef.current.size < 2) pinchRef.current = null;
    if (pointersRef.current.size === 0) {
      panAnchorRef.current = null;
      setIsPanning(false);
    } else if (pointersRef.current.size === 1 && mode === 'move') {
      const [only] = Array.from(pointersRef.current.values());
      panAnchorRef.current = { x: only.x, y: only.y, panX: pan.x, panY: pan.y };
    }
  };

  const handleWheel = (e: ReactWheelEvent<SVGSVGElement>) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    setZoom((z) => clampZoom(z + (e.deltaY < 0 ? 0.2 : -0.2)));
  };

  const handleNodePointerDown = (e: ReactPointerEvent<SVGGElement>, id: number) => {
    e.stopPropagation();
    if (mode === 'move') {
      draggingIdRef.current = id;
      e.currentTarget.setPointerCapture(e.pointerId);
    } else if (mode === 'addEdge') {
      if (edgeSource === null) {
        setEdgeSource(id);
      } else {
        onAddEdge(edgeSource, id);
        setEdgeSource(null);
      }
    } else if (mode === 'remove') {
      onRemoveNode(id);
    }
  };

  const handleNodePointerMove = (e: ReactPointerEvent<SVGGElement>, id: number) => {
    if (mode !== 'move' || draggingIdRef.current !== id || !svgRef.current) return;
    const pt = clientToSvg(svgRef.current, e.clientX, e.clientY);
    onMoveNode(id, pt.x, pt.y);
  };

  const handleNodePointerUp = (e: ReactPointerEvent<SVGGElement>) => {
    if (draggingIdRef.current !== null) {
      draggingIdRef.current = null;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.zoomBar} role="group" aria-label="Graph zoom controls">
        <Button
          compact
          iconOnly
          variant="ghost"
          aria-label="Zoom out"
          onClick={() => setZoom((z) => clampZoom(z - 0.2))}
        >
          <ZoomOut size={14} aria-hidden="true" />
        </Button>
        <span className={styles.zoomLabel}>{Math.round(zoom * 100)}%</span>
        <Button
          compact
          iconOnly
          variant="ghost"
          aria-label="Zoom in"
          onClick={() => setZoom((z) => clampZoom(z + 0.2))}
        >
          <ZoomIn size={14} aria-hidden="true" />
        </Button>
        <Button
          compact
          iconOnly
          variant="ghost"
          aria-label="Reset graph view"
          onClick={handleResetView}
        >
          <Maximize2 size={13} aria-hidden="true" />
        </Button>
      </div>
      <svg
        ref={svgRef}
        viewBox={`${vbX.toFixed(1)} ${vbY.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}`}
        className={[
          styles.svg,
          mode === 'addNode' ? styles.modeAdd : '',
          mode === 'move' ? styles.modeMove : '',
          isPanning ? styles.modePanning : '',
        ]
          .filter(Boolean)
          .join(' ')}
        onPointerDown={handleSvgPointerDown}
        onPointerMove={handleSvgPointerMove}
        onPointerUp={handleSvgPointerUp}
        onPointerCancel={handleSvgPointerUp}
        onWheel={handleWheel}
        role="img"
        aria-label={`Interactive graph with ${graph.nodes.length} nodes and ${edges.length} edges`}
      >
        {edges.map(([u, v]) => {
          const nu = nodeMap.get(u);
          const nv = nodeMap.get(v);
          if (!nu || !nv) return null;
          const active = isEdgeActive(u, v);

          return (
            <g key={`e-${u}-${v}`}>
              <line
                x1={nu.x}
                y1={nu.y}
                x2={nv.x}
                y2={nv.y}
                className={active ? `${styles.edge} ${styles.edgeActive}` : styles.edge}
              />
              {mode === 'remove' ? (
                <line
                  x1={nu.x}
                  y1={nu.y}
                  x2={nv.x}
                  y2={nv.y}
                  className={styles.edgeHit}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onRemoveEdge(u, v);
                  }}
                >
                  <title>Remove edge ({u}, {v})</title>
                </line>
              ) : null}
            </g>
          );
        })}

        {graph.nodes.map((node) => {
          const isCurrent = traceState?.current === node.id;
          const isChecking = traceState?.checking === node.id;
          const isFrontier = frontierSet.has(node.id);
          const isVisited = visitedSet.has(node.id);
          const isSelected = edgeSource === node.id;

          const circleCls = isCurrent
            ? `${styles.nodeCircle} ${styles.nodeCurrent}`
            : isSelected
              ? `${styles.nodeCircle} ${styles.nodeSelected}`
              : isChecking
                ? `${styles.nodeCircle} ${styles.nodeChecking}`
                : isFrontier
                  ? `${styles.nodeCircle} ${styles.nodeFrontier}`
                  : isVisited
                    ? `${styles.nodeCircle} ${styles.nodeVisited}`
                    : styles.nodeCircle;

          return (
            <g
              key={node.id}
              data-node-id={node.id}
              className={styles.nodeGroup}
              transform={`translate(${node.x}, ${node.y})`}
              onPointerDown={(e) => handleNodePointerDown(e, node.id)}
              onPointerMove={(e) => handleNodePointerMove(e, node.id)}
              onPointerUp={handleNodePointerUp}
            >
              <circle cx={0} cy={0} r={NODE_R} className={circleCls} />
              <text
                x={0}
                y={0}
                className={
                  isCurrent ? `${styles.nodeLabel} ${styles.nodeLabelCurrent}` : styles.nodeLabel
                }
              >
                {node.id}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
