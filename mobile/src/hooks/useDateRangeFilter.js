import { useState } from 'react';
import { formatDateInput, localDateKey, parseDateKey } from '../utils/deposit';

const initialDateRange = () => {
  const today = new Date();
  const to = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const from = new Date(to);
  from.setDate(from.getDate() - 2);
  return { from: localDateKey(from), to: localDateKey(to) };
};

export const useDateRangeFilter = onRangeChange => {
  const [initialRange] = useState(initialDateRange);
  const [fromDate, setFromDate] = useState(initialRange.from);
  const [toDate, setToDate] = useState(initialRange.to);
  const [appliedFrom, setAppliedFrom] = useState(initialRange.from);
  const [appliedTo, setAppliedTo] = useState(initialRange.to);

  const parsedFrom = parseDateKey(fromDate);
  const parsedTo = parseDateKey(toDate);
  const filterError = !parsedFrom
    ? 'history.invalidFromDate'
    : !parsedTo
      ? 'history.invalidToDate'
      : parsedFrom > parsedTo
        ? 'history.invalidDateRange'
        : null;
  const canApply = !filterError;
  const applyRange = () => {
    if (!canApply) return;
    if (fromDate !== appliedFrom || toDate !== appliedTo) onRangeChange?.();
    setAppliedFrom(fromDate);
    setAppliedTo(toDate);
  };
  const resetRange = () => {
    const range = initialDateRange();
    if (range.from !== appliedFrom || range.to !== appliedTo) onRangeChange?.();
    setFromDate(range.from);
    setToDate(range.to);
    setAppliedFrom(range.from);
    setAppliedTo(range.to);
  };
  const until = parseDateKey(appliedTo);
  until.setDate(until.getDate() + 1);

  return {
    fromDate,
    toDate,
    appliedFrom,
    appliedTo,
    fromTimestamp: parseDateKey(appliedFrom).getTime() / 1000,
    untilTimestamp: until.getTime() / 1000,
    onFromDateChange: value => setFromDate(formatDateInput(value)),
    onToDateChange: value => setToDate(formatDateInput(value)),
    filterError,
    canApply,
    applyRange,
    resetRange,
  };
};
