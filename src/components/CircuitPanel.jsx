import { useState } from 'react';
import { CIRCUIT_BLOCKS } from '../data/circuitBlocks';

export default function CircuitPanel({ isActive }) {
  const [selectedId, setSelectedId] = useState(null);
  const selectedBlock = CIRCUIT_BLOCKS.find((b) => b.id === selectedId) || null;

  return (
    <section className={`panel ${isActive ? 'on' : ''}`}>
      <h1>Circuit: harvest, rectify, store, regulate</h1>
      <p className="lead">
        One power path from the electromagnetic harvester to a 3.3 V rail, and a separate piezo path
        that only wakes the tracker. Click a block.
      </p>

      <div className="card" style={{ overflowX: 'auto' }}>
        <svg viewBox="0 0 900 330" style={{ width: '100%', minWidth: 760 }}>
          <defs>
            <marker id="ar" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
              <path d="M0,0 L8,4 L0,8 Z" fill="#7a7468" />
            </marker>
          </defs>

          {[0, 1, 2, 3, 4].map((i) => (
            <path
              key={i}
              d={`M${15 + i * 150 + 120},52 L${15 + (i + 1) * 150},52`}
              stroke="#7a7468"
              strokeWidth="2"
              fill="none"
              markerEnd="url(#ar)"
            />
          ))}

          <path d="M135,218 L165,218" stroke="#7a7468" strokeWidth="2" fill="none" markerEnd="url(#ar)" />
          <path d="M285,218 L315,218" stroke="#7a7468" strokeWidth="2" fill="none" markerEnd="url(#ar)" />
          <path
            d="M375,190 V140 H825 V80"
            stroke="#2a5f8f"
            strokeWidth="2"
            strokeDasharray="5,4"
            fill="none"
            markerEnd="url(#ar)"
          />
          <text x="600" y="134" fill="#2a5f8f" fontSize="13" fontFamily="Source Sans 3, sans-serif">
            wake IRQ
          </text>
          <path d="M825,80 L825,190" stroke="#7a7468" strokeWidth="2" strokeDasharray="3,4" fill="none" />

          <text x="15" y="14" fill="#b4501e" fontSize="13" fontFamily="Source Sans 3, sans-serif">
            POWER PATH
          </text>
          <text x="15" y="178" fill="#2a5f8f" fontSize="13" fontFamily="Source Sans 3, sans-serif">
            WAKE PATH + TEST INSTRUMENTS
          </text>
          <text x="465" y="300" fill="#7a7468" fontSize="13" fontFamily="Source Sans 3, sans-serif">
            INA219s sit at the charger input and the rail during bench tests only
          </text>

          {CIRCUIT_BLOCKS.map((b) => (
            <g
              key={b.id}
              className={`cmp ${selectedId === b.id ? 'sel' : ''}`}
              onClick={() => setSelectedId(b.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedId(b.id);
                }
              }}
            >
              <rect
                x={b.x}
                y={b.y}
                width="120"
                height="56"
                rx="8"
                fill="#fbf9f4"
                stroke={b.color}
                strokeWidth="1.5"
              />
              <text
                x={b.x + 60}
                y={b.y + 22}
                textAnchor="middle"
                fill={b.color}
                fontSize="12.5"
                fontWeight="600"
              >
                {b.label}
              </text>
              <text
                x={b.x + 60}
                y={b.y + 40}
                textAnchor="middle"
                fill="#6b655b"
                fontSize="10"
              >
                {b.sublabel}
              </text>
            </g>
          ))}
        </svg>
      </div>

      <div className="card" style={{ marginTop: 12 }}>
        {selectedBlock ? (
          <>
            <h3>{selectedBlock.title}</h3>
            <p>{selectedBlock.detail}</p>
          </>
        ) : (
          <>
            <h3>Select a block</h3>
            <p className="note">
              Each block lists its job, the numbers we rely on and what is still to be verified on
              the bench.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
