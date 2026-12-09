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

export default function ExamCalculator({ onClose, lightMode = false }) {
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
      className={`fixed bottom-4 right-4 z-50 w-72 rounded-2xl border p-3.5 shadow-2xl ${
        lightMode
          ? 'border-slate-300 bg-white text-slate-900'
          : 'border-slate-700 bg-slate-900 text-slate-100'
      }`}
    >
      <div className="mb-2.5 flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold">
          <Calculator className="h-3.5 w-3.5 text-indigo-500" />
          Exam Calculator
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close calculator"
          className={`rounded-lg p-1 transition ${
            lightMode ? 'hover:bg-slate-100' : 'hover:bg-slate-800'
          }`}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div
        className={`mb-2.5 rounded-xl border px-3 py-2 text-right font-mono ${
          lightMode
            ? 'border-slate-200 bg-slate-100 text-slate-900'
            : 'border-slate-800 bg-slate-950 text-white'
        }`}
      >
        {errorMsg ? (
          <p className="text-sm font-semibold text-rose-500">{errorMsg}</p>
        ) : (
          <p className="truncate text-lg font-bold">{display}</p>
        )}
      </div>

      <div className="mb-2 grid grid-cols-4 gap-1.5">
        <button
          type="button"
          onClick={() => handleKey('x²')}
          className={`col-span-2 rounded-lg py-1.5 text-xs font-semibold transition ${
            lightMode
              ? 'bg-slate-100 text-slate-800 hover:bg-slate-200'
              : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
        >
          x²
        </button>
        <button
          type="button"
          onClick={() => handleKey('(')}
          className={`rounded-lg py-1.5 text-xs font-semibold transition ${
            lightMode
              ? 'bg-slate-100 text-slate-800 hover:bg-slate-200'
              : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
        >
          (
        </button>
        <button
          type="button"
          onClick={() => handleKey(')')}
          className={`rounded-lg py-1.5 text-xs font-semibold transition ${
            lightMode
              ? 'bg-slate-100 text-slate-800 hover:bg-slate-200'
              : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
          }`}
        >
          )
        </button>
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        {BUTTON_ROWS.flat().map((btn) => {
          const isEq = btn === '=';
          const isClear = btn === 'C';
          const isOp = ['+', '-', '×', '÷', '%', '√', '⌫'].includes(btn);

          let btnStyle = lightMode
            ? 'bg-slate-100 text-slate-900 hover:bg-slate-200'
            : 'bg-slate-800/90 text-slate-100 hover:bg-slate-700';

          if (isEq) {
            btnStyle = 'bg-indigo-600 text-white hover:bg-indigo-500';
          } else if (isClear) {
            btnStyle = 'bg-rose-600/20 text-rose-400 hover:bg-rose-600/30';
          } else if (isOp) {
            btnStyle = lightMode
              ? 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
              : 'bg-indigo-950/60 text-indigo-300 hover:bg-indigo-900/60';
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
