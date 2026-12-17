import { useState, useMemo, useEffect, useRef } from 'react'
import dagre from '@dagrejs/dagre'
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  useNodesState,
} from '@xyflow/react'
import {
  Maximize,
  Minimize,
  RefreshCw,
  ScanSearch,
  X,
  TriangleAlert,
  LocateFixed,
  RotateCcw,
} from 'lucide-react'
import { TypeIcon, Badge, SearchBox } from './UI'
import { matches } from '../utils/format'
const colors = {
  Selected: '#9684ff',
  Direct: '#ff9162',
  Indirect: '#44b9ff',
  Unaffected: '#718096',
  Circular: '#ed6487',
  Connected: '#52caa9',
}
const width = 204,
  height = 66
function Node({ data: { node, status, cycle, vertical } }) {
  return (
    <div
      className={'map-node ' + status}
      style={{ '--tone': colors[status] }}
      title={node.name + ' · ' + node.type + ' · ' + node.criticality}
    >
      <Handle
        id="return-in"
        className="loop-port"
        type="target"
        position={vertical ? Position.Left : Position.Top}
      />
      <Handle
        id="return-out"
        className="loop-port"
        type="source"
        position={vertical ? Position.Left : Position.Top}
      />
      <Handle id="in" type="target" position={vertical ? Position.Top : Position.Left} />
      <TypeIcon type={node.type} />
      <div className="min-w-0">
        <strong className="block truncate">{node.name}</strong>
        <small>{node.type}</small>
      </div>
      {cycle && <RefreshCw className="cycle-marker" size={18} />}
      <Handle id="out" type="source" position={vertical ? Position.Bottom : Position.Right} />
    </div>
  )
}
const nodeTypes = { component: Node }
function layout(g, vertical) {
  const dag = new dagre.graphlib.Graph().setDefaultEdgeLabel(() => ({}))
  dag.setGraph({
    rankdir: vertical ? 'TB' : 'LR',
    nodesep: 30,
    ranksep: 92,
    marginx: 22,
    marginy: 22,
  })
  for (const c of g.components) dag.setNode(c._id, { width, height })
  for (const e of g.dependencies) dag.setEdge(e.source, e.target)
  dagre.layout(dag)
  return g.components.map((node) => {
    const { x, y } = dag.node(node._id)
    return {
      id: node._id,
      type: 'component',
      position: { x: x - width / 2, y: y - height / 2 },
      data: { node, vertical },
      ariaLabel: node.name,
    }
  })
}
export function Cycles({ graph }) {
  const groups = graph.cycles || graph.result?.cycles
  if (!groups?.length) return null
  const map = new Map(graph.components.map((c) => [c._id, c.name]))
  return (
    <section className="panel pad stack warning">
      <h2>
        <TriangleAlert />
        {groups.length} circular {groups.length === 1 ? 'group' : 'groups'}
      </h2>
      <p>
        Loops can complicate initialization and testing. Move shared logic into a separate module or
        introduce an interface to break a link.
      </p>
      {groups.map((g, i) => (
        <div key={i}>
          <strong>
            Group {i + 1} · {g.members.map((id) => map.get(id)).join(', ')}
          </strong>
          <p>Example loop &nbsp; {g.path.map((id) => map.get(id)).join(' → ')}</p>
        </div>
      ))}
    </section>
  )
}
export function MapView({ graph: g, selected, select, analyze }) {
  const [vertical, setVertical] = useState(false),
    [full, setFull] = useState(false),
    [q, setQ] = useState('')
  const flow = useRef(null)
  const initial = useMemo(() => layout(g, vertical), [g, vertical])
  const [nodes, setNodes, onChange] = useNodesState(initial)
  const reset = () => {
    setNodes(initial)
    setTimeout(() => flow.current?.fitView({ padding: 0.12, duration: 300 }), 80)
  }
  useEffect(() => {
    setNodes(initial)
    const timer = setTimeout(() => flow.current?.fitView({ padding: 0.12, duration: 250 }), 100)
    return () => clearTimeout(timer)
  }, [initial, full, setNodes])
  useEffect(() => {
    const close = (e) => {
      if (e.key === 'Escape') setFull(false)
    }
    document.addEventListener('keydown', close)
    return () => document.removeEventListener('keydown', close)
  }, [])
  const byId = new Map(g.components.map((c) => [c._id, c]))
  const detail = byId.get(selected)
  const cycleIds = new Set((g.cycles || g.result?.cycles || []).flatMap((c) => c.members))
  const connected = g.dependencies.filter((e) => e.source === selected || e.target === selected)
  const near = new Set(connected.flatMap((e) => [e.source, e.target]))
  const affected = new Map(g.result?.affected.map((a) => [a.id, a.distance]))
  function status(id) {
    if (g.result) {
      if (id === g.result.selected) return 'Selected'
      return affected.has(id) ? (affected.get(id) === 1 ? 'Direct' : 'Indirect') : 'Unaffected'
    }
    if (id === selected) return 'Selected'
    return near.has(id) ? 'Connected' : cycleIds.has(id) ? 'Circular' : selected ? 'Unaffected' : ''
  }
  const display = nodes.map((n) => ({
    ...n,
    data: { ...n.data, status: status(n.id), cycle: cycleIds.has(n.id) },
  }))
  const positions = new Map(nodes.map((n) => [n.id, n.position]))
  const edges = g.dependencies.map((e) => {
    // Route feedback links through a second pair of ports so reciprocal
    // calls do not disappear underneath the forward edge.
    const axis = vertical ? 'y' : 'x'
    const back = positions.get(e.source)?.[axis] >= positions.get(e.target)?.[axis]

    const focus = selected === e.source || selected === e.target
    const color = focus
      ? '#998bff'
      : back && cycleIds.has(e.source) && cycleIds.has(e.target)
        ? '#ed6487'
        : affected.has(e.source) &&
            g.result &&
            (affected.has(e.target) || e.target === g.result.selected)
          ? '#47aeea'
          : '#7485ab'
    return {
      id: e._id,
      source: e.source,
      target: e.target,
      sourceHandle: back ? 'return-out' : 'out',
      targetHandle: back ? 'return-in' : 'in',
      type: back ? 'smoothstep' : 'default',
      pathOptions: back ? { offset: 32, borderRadius: 14 } : undefined,
      style: {
        stroke: color,
        strokeWidth: focus ? 2.5 : 1.65,
        opacity: selected && !focus ? 0.38 : 1,
      },
      markerEnd: { type: MarkerType.ArrowClosed, width: 19, height: 19, color },
      ariaLabel: byId.get(e.source).name + ' to ' + byId.get(e.target).name + ' via ' + e.type,
    }
  })
  function locate(id) {
    const n = flow.current?.getNode(id)
    if (n)
      flow.current.setCenter(n.position.x + width / 2, n.position.y + height / 2, {
        zoom: 1,
        duration: 350,
      })
    select(id)
    setQ('')
  }
  const results = g.components.filter((c) => matches(q, c.name, c.type))
  return (
    <section className={'panel map ' + (full ? 'full' : '')}>
      <div className="row tools">
        <div
          className="locate"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && results.length) locate(results[0]._id)
            if (e.key === 'Escape') setQ('')
          }}
        >
          <SearchBox value={q} onChange={setQ} label="Find component" />
          {q && (
            <div className="matches">
              {results.length ? (
                results.map((c) => (
                  <button key={c._id} onClick={() => locate(c._id)}>
                    <LocateFixed />
                    {c.name}
                  </button>
                ))
              ) : (
                <p>No matches</p>
              )}
            </div>
          )}
        </div>
        <div className="actions">
          <button onClick={() => setVertical(!vertical)}>
            <RotateCcw />
            {vertical ? 'Horizontal' : 'Vertical'}
          </button>
          <button className="icon" onClick={reset} title="Reset layout" aria-label="Reset layout">
            <RefreshCw />
          </button>
          <button
            className="icon"
            title="Toggle fullscreen"
            aria-label="Toggle fullscreen"
            onClick={() => setFull(!full)}
          >
            {full ? <Minimize /> : <Maximize />}
          </button>
          {analyze && (
            <button
              className="primary"
              onClick={() => {
                setFull(false)
                analyze()
              }}
            >
              <ScanSearch />
              Analyze impact
            </button>
          )}
        </div>
      </div>
      <div className="canvas">
        <ReactFlow
          key={String(vertical)}
          nodes={display}
          edges={edges}
          onNodesChange={onChange}
          nodeTypes={nodeTypes}
          onInit={(instance) => {
            flow.current = instance
          }}
          onNodeClick={(_, n) => select(n.id)}
          onPaneClick={() => {
            select(null)
            setQ('')
          }}
          nodesConnectable={false}
          deleteKeyCode={null}
          minZoom={0.02}
          maxZoom={2.2}
          fitView
          fitViewOptions={{ padding: 0.12, maxZoom: 1.2 }}
          colorMode="system"
        >
          <Controls showInteractive={false} />
          <MiniMap
            pannable
            zoomable
            nodeColor={(node) => colors[node.data.status] || '#7976ed'}
            maskColor="rgba(110,124,163,.2)"
          />
          <Background color="var(--dot)" gap={20} size={1.3} />
        </ReactFlow>
        {detail && (
          <div className="inspector panel pad stack">
            <div className="row">
              <TypeIcon type={detail.type} />
              <button aria-label="Close details" className="icon" onClick={() => select(null)}>
                <X />
              </button>
            </div>
            <div>
              <h3>{detail.name}</h3>
              <small>
                {detail.type} · {detail.technology || 'Technology unspecified'}
              </small>
            </div>
            <div>
              Criticality &nbsp;
              <Badge level={detail.criticality} />
            </div>
            {detail.description && <p>{detail.description}</p>}
            {detail.filePath && <code>{detail.filePath}</code>}
            <strong>{connected.length} connected links</strong>
            {connected.map((e) => {
              const out = e.source === selected,
                id = out ? e.target : e.source
              return (
                <button key={e._id} className="related" onClick={() => locate(id)}>
                  <span>
                    {out ? 'Depends on' : 'Used by'} {byId.get(id).name}
                  </span>
                  <small>{e.type}</small>
                </button>
              )
            })}
          </div>
        )}
      </div>
      <div className="row legend">
        <span>A → B means A depends on B</span>
        <div className="actions">
          {(g.result
            ? ['Selected', 'Direct', 'Indirect', 'Unaffected', 'Circular']
            : ['Selected', 'Connected', 'Circular']
          ).map((k) => (
            <span key={k}>
              <i style={{ background: colors[k] }} />
              {k}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
