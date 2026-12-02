"use client";

import type { PortfolioBroker } from "@/modules/portfolio/types";

/** Nilai sentinel opsi "Broker baru…" di dropdown. */
export const NEW_BROKER = "__new__";

const inputClasses =
  "mt-1 w-full rounded-lg border border-(--border) bg-(--surface-strong) p-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-(--ring)";
const labelClasses = "block text-xs font-medium text-muted";

type Props = {
  id: string;
  label: string;
  brokers: PortfolioBroker[];
  /** ID broker terpilih, atau NEW_BROKER bila memilih opsi broker baru. */
  value: string;
  /** Opsi "Broker baru…" hanya untuk mode Buy (Edit tidak boleh buat broker). */
  includeNewOption: boolean;
  newBrokerName: string;
  onBrokerChange: (value: string) => void;
  onNewNameChange: (value: string) => void;
};

/** Dropdown broker milik user + input teks broker baru (maks 50 karakter). */
export function BrokerSelectField({
  id,
  label,
  brokers,
  value,
  includeNewOption,
  newBrokerName,
  onBrokerChange,
  onNewNameChange,
}: Props) {
  const isNew = value === NEW_BROKER;
  return (
    <div>
      <label htmlFor={id} className={labelClasses}>
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onBrokerChange(e.target.value)}
        className={inputClasses}
      >
        {brokers.map((broker) => (
          <option key={broker.id} value={broker.id}>
            {broker.name}
          </option>
        ))}
        {includeNewOption && <option value={NEW_BROKER}>Broker baru…</option>}
      </select>

      {isNew && (
        <div className="mt-2">
          <input
            id={`${id}-new`}
            type="text"
            maxLength={50}
            required
            value={newBrokerName}
            onChange={(e) => onNewNameChange(e.target.value)}
            placeholder="Nama broker baru"
            className={inputClasses}
          />
          <p className="mt-1 text-right text-[10px] text-muted">
            {newBrokerName.length}/50
          </p>
        </div>
      )}
    </div>
  );
}
