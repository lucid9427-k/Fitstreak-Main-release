import React, { useEffect, useRef, useState } from 'react';

export function Sheet({ children, title, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <section>
        <div className="panel-head">
          <h2>{title}</h2>
          <button className="secondary" aria-label="Close" onClick={onClose}>
            ×
          </button>
        </div>
        {children}
      </section>
    </dialog>
  );
}

export function GoalForm({ goal, onSave, onCancel }) {
  const [value, setValue] = useState(String(goal));
  const [error, setError] = useState(false);
  function save(event) {
    event.preventDefault();
    if (!/^\d+$/.test(value) || +value < 1 || +value > 3000) {
      setError(true);
      return;
    }
    setError(false);
    onSave(+value);
  }
  return (
    <form className="goal-form" onSubmit={save} noValidate>
      <label>
        Active minutes per week
        <input
          type="number"
          inputMode="numeric"
          min="1"
          max="3000"
          step="1"
          value={value}
          onChange={(e) => {
            setError(false);
            setValue(e.target.value);
          }}
        />
      </label>
      {error && (
        <small className="error" role="alert">
          Choose a whole number from 1 to 3,000.
        </small>
      )}
      <div className="form-actions">
        {onCancel && (
          <button type="button" className="quiet" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button className="primary">Save weekly goal</button>
      </div>
    </form>
  );
}

export function Notice({ message, onClose, action, label }) {
  return (
    <div className="banner" role="status">
      <span>{message}</span>
      {action && (
        <button className="secondary" onClick={action}>
          {label}
        </button>
      )}
      <button className="quiet" aria-label="Dismiss" onClick={onClose}>
        ×
      </button>
    </div>
  );
}
