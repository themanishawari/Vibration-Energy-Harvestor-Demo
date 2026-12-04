import { BOM_ITEMS, HARVESTER_TRADEOFFS } from '../data/bomData';

export default function BomPanel({ isActive }) {
  return (
    <section className={`panel ${isActive ? 'on panel-spacer' : ''}`}>
      <h1>Bill of materials and trade-offs</h1>
      <p className="lead">
        Prototype BOM with indicative prices in INR (street prices vary; confirm before ordering),
        and why each choice was made.
      </p>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Part</th>
              <th>Qty</th>
              <th>Role</th>
              <th>Indicative ₹</th>
            </tr>
          </thead>
          <tbody>
            {BOM_ITEMS.map(([part, qty, role, price]) => (
              <tr key={part}>
                <td>{part}</td>
                <td className="m">{qty}</td>
                <td className="note">{role}</td>
                <td className="m">{price}</td>
              </tr>
            ))}
            <tr>
              <td colSpan={3}>
                <b>Indicative total</b> (excluding bench instruments)
              </td>
              <td className="m">
                <b>≈ 4,500–8,000</b>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>Harvester options compared</h2>
      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Option</th>
              <th>Cost</th>
              <th>Size</th>
              <th>Efficiency / output</th>
              <th>Complexity</th>
              <th>Verdict</th>
            </tr>
          </thead>
          <tbody>
            {HARVESTER_TRADEOFFS.map(([option, cost, size, eff, comp, verdict]) => (
              <tr key={option}>
                <td>
                  <b>{option}</b>
                </td>
                <td>{cost}</td>
                <td>{size}</td>
                <td>{eff}</td>
                <td>{comp}</td>
                <td>{verdict}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
