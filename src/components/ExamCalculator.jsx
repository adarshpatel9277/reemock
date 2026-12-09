'use client';

import { useState } from 'react';
import { Calculator, Delete, X } from 'lucide-react';
import { evaluateArithmetic } from '@/lib/calculator';

const BUTTON_ROWS = [
  ['C', '⌫', '%', '÷'],
  ['7', '8', '9', '×'],
  ['4', '5', '6', '-'],
  ['1', '2', '3', '+'],
  ['√', '0', '.', '='],
];

export default function ExamCalculator({ onClose, paperWarm = false }) {
  const [display, setDisplay] = useState('0');
  const [errorMsg, setErrorMsg] = useState('');

  function handleKey(key) {
    setErrorMsg('');

    if (key === 'C') {
      setDisplay('0');
      return;
    }

    if (key === '⌫') {
      setDisplay((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)));
      return;
    }

    if (key === '=') {
      try {
        const res = evaluateArithmetic(display);
        setDisplay(String(res));
      } catch {
        setErrorMsg('Error');
      }
      return;
    }

    if (key === '√') {
      try {
        const val = evaluateArithmetic(display);
        if (val < 0) {
          setErrorMsg('Invalid √');
          return;
        }
        setDisplay(String(Number(Math.sqrt(val).toPrecision(12))));
      } catch {
        setErrorMsg('Error');
      }
      return;
    }

    if (key === 'x²') {
      try {
        const val = evaluateArithmetic(display);
        setDisplay(String(Number((val * val).toPrecision(12))));
      } catch {
        setErrorMsg('Error');
      }
      return;
    }

    setDisplay((prev) => {
      const isOperator = ['+', '-', '×', '÷', '%'].includes(key);
      if (prev === '0' && !isOperator && key !== '.') {
        return key;
      }
      return prev + key;
    });
  }

  return (
    <div
      className={`fixed bottom-4 right-4 z-50 w-72 rounded-2xl border p-3.5 shadow-xl ${
        paperWarm
          ? 'border-[#E6DEC8] bg-[#FAF7F0] text-[#0E1324]'
          : 'border-slate-200 bg-white text-[#0E1324]'
      }`}
    >
      <div className="mb-2.5 flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0E1324]">
          <Calculator className="h-3.5 w-3.5 text-[#FF6B00]" />
          Exam Calculator
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close calculator"
          className="rounded-lg p-1 text-slate-500 transition hover:bg-slate-100 hover:text-[#0E1324]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div
        className={`mb-2.5 rounded-xl border px-3 py-2 text-right font-mono ${
          paperWarm
            ? 'border-[#E6DEC8] bg-[#F5F0E6] text-[#0E1324]'
            : 'border-slate-200 bg-slate-50 text-[#0E1324]'
        }`}
      >
        {errorMsg ? (
          <p className="text-sm font-semibold text-rose-600">{errorMsg}</p>
        ) : (
          <p className="truncate text-lg font-bold">{display}</p>
        )}
      </div>

      <div className="mb-2 grid grid-cols-4 gap-1.5">
        <button
          type="button"
          onClick={() => handleKey('x²')}
          className="col-span-2 rounded-lg border border-slate-200 bg-slate-50 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
        >
          x²
        </button>
        <button
          type="button"
          onClick={() => handleKey('(')}
          className="rounded-lg border border-slate-200 bg-slate-50 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
        >
          (
        </button>
        <button
          type="button"
          onClick={() => handleKey(')')}
          className="rounded-lg border border-slate-200 bg-slate-50 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
        >
          )
        </button>
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        {BUTTON_ROWS.flat().map((btn) => {
          const isEq = btn === '=';
          const isClear = btn === 'C';
          const isOp = ['+', '-', '×', '÷', '%', '√', '⌫'].includes(btn);

          let btnStyle =
            'border border-slate-200 bg-slate-50 text-[#0E1324] hover:bg-slate-100';

          if (isEq) {
            btnStyle =
              'bg-[#FF6B00] text-white shadow-sm hover:bg-[#EA580C]';
          } else if (isClear) {
            btnStyle =
              'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100';
          } else if (isOp) {
            btnStyle =
              'border border-blue-200 bg-[#F3F8FF] text-[#0E1324] hover:bg-blue-100';
          }

          return (
            <button
              key={btn}
              type="button"
              onClick={() => handleKey(btn)}
              className={`flex h-9 items-center justify-center rounded-lg text-sm font-semibold transition ${btnStyle}`}
            >
              {btn === '⌫' ? <Delete className="h-4 w-4" /> : btn}
            </button>
          );
        })}
      </div>
    </div>
  );
}
