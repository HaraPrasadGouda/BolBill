import { PlusIcon } from "./Icons.jsx";

export default function ParkTabs({ bills, activeId, onSelect, onNew }) {
  return (
    <div className="park-tabs" role="tablist" aria-label="Parked customer bills">
      {bills.map((bill) => {
        const count = bill.items.length;
        const active = bill.id === activeId;

        return (
          <button
            key={bill.id}
            type="button"
            role="tab"
            aria-selected={active}
            className={`park-tab${active ? " active" : ""}`}
            onClick={() => onSelect(bill.id)}
          >
            <span>{bill.label}</span>
            <small>{count === 0 ? "empty" : `${count} item${count === 1 ? "" : "s"}`}</small>
          </button>
        );
      })}

      <button type="button" className="park-tab park-tab-new" onClick={onNew}>
        <PlusIcon size={15} />
        New
      </button>
    </div>
  );
}
